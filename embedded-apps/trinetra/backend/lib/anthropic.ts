import { z } from "zod/v4";
import type { BrandMatch, BrandRegistryEntry, ExtractedEvent, Severity } from "./types";

// LLM layer backed by Groq's OpenAI-compatible API (file name kept for imports).
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

// groq/compound has built-in web search (steps 1-2); a strong open model does
// mapping + severity (steps 3-4). Both overridable via env.
const SEARCH_MODEL = process.env.GROQ_SEARCH_MODEL || "openai/gpt-oss-20b";
const REASONING_MODEL = process.env.GROQ_REASONING_MODEL || "openai/gpt-oss-20b";

async function groqChat(body: Record<string, unknown>): Promise<string> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("GROQ_API_KEY is not set on the server");
  let res!: Response;
  for (let attempt = 0; attempt < 6; attempt++) {
    res = await fetch(GROQ_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify(body),
    });
    if (res.status !== 429) break;
    const msg = await res.clone().text();
    const m = msg.match(/try again in (?:(\d+)m)?([\d.]+)s/i);
    const waitMs = m ? ((Number(m[1] || 0) * 60 + Number(m[2])) * 1000 + 500) : 15000;
    if (waitMs > 90000) break; // daily limit; don't hang
    await new Promise((r) => setTimeout(r, waitMs));
  }
  if (!res.ok) throw new Error(`Groq API ${res.status}: ${(await res.text()).slice(0, 500)}`);
  const data: any = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}

function stripCodeFence(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1] : trimmed;
}

function parseJsonArray<T>(text: string): T[] {
  const cleaned = stripCodeFence(text);
  for (const candidate of [cleaned, cleaned.slice(cleaned.indexOf("["), cleaned.lastIndexOf("]") + 1)]) {
    try {
      const parsed = JSON.parse(candidate);
      if (Array.isArray(parsed)) return parsed as T[];
    } catch {
      /* try next */
    }
  }
  return [];
}

interface NewsArticle { title: string; link: string; source: string; date: string }

// Scrape a listing page (WordPress-style: <a rel="bookmark">Title</a>) into articles.
async function fetchListingPage(url: string): Promise<NewsArticle[]> {
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!res.ok) throw new Error(`Source fetch ${res.status} for ${url}`);
  const html = await res.text();
  const host = new URL(url).hostname;
  const seen = new Set<string>();
  const out: NewsArticle[] = [];
  for (const m of html.matchAll(/<a [^>]*href="([^"]+)"[^>]*rel="bookmark"[^>]*>([^<]+)<\/a>/g)) {
    if (seen.has(m[1])) continue;
    seen.add(m[1]);
    out.push({ title: m[2].replace(/&amp;/g, "&").replace(/&#8211;|&#8217;/g, "-").trim(), link: m[1], source: host, date: "" });
  }
  return out.slice(0, 12);
}

async function fetchNews(query: string): Promise<NewsArticle[]> {
  if (/^https?:\/\//.test(query)) return fetchListingPage(query);
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query + " when:90d")}&hl=en-IN&gl=IN&ceid=IN:en`;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!res.ok) throw new Error(`News fetch ${res.status}`);
  const xml = await res.text();
  const tag = (block: string, t: string) =>
    (block.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)) ?? [])[1]
      ?.replace(/<!\[CDATA\[|\]\]>/g, "")
      .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .trim() ?? "";
  return (xml.match(/<item>[\s\S]*?<\/item>/g) ?? []).slice(0, 8).map((b) => ({
    title: tag(b, "title"),
    link: tag(b, "link"),
    source: tag(b, "source"),
    date: tag(b, "pubDate"),
  }));
}

// Step 1 (monitor) + Step 2 (extract genuinely new events). Headlines from ALL of the
// tile's queries/sources are pooled and deduped, then ONE model call extracts events.
export async function searchAndExtractEvents(
  tileContext: string,
  queries: string[]
): Promise<{ event: ExtractedEvent; query: string }[]> {
  const pool: (NewsArticle & { query: string })[] = [];
  const seenTitles = new Set<string>();
  for (const query of queries) {
    try {
      const got = await fetchNews(query);
      for (const a of got.slice(0, 7)) {
        const key = a.title.toLowerCase().slice(0, 60);
        if (!a.title || seenTitles.has(key)) continue;
        seenTitles.add(key);
        pool.push({ ...a, query });
      }
    } catch (err) {
      console.warn(`Source failed (${query}):`, err instanceof Error ? err.message : err);
    }
  }
  if (pool.length === 0) return [];
  const articles = pool.slice(0, 30);

  const systemPrompt = `You are monitoring ${tileContext} for an FMCG company (Emami: Navratna, BoroPlus, Kesh King, Zandu, Glow & Handsome, 7 Oils in One, Mentho Plus, Vasocare).

From the numbered news headlines, extract only items that are genuinely new, specific events (not generic background, not unrelated news). For each, output:
- article: the headline number it comes from
- source: the publisher or body
- event_type: e.g. "new regulation", "enforcement action", "product launch", "price change", "campaign", "commodity move", "currency move"
- summary: 1-2 sentences of what happened and why it could matter to an Indian personal care / FMCG company
- date: when it happened or was reported (ISO date if known, else the date text given, else null)

Respond with ONLY a JSON array, no markdown fences, no other text. If nothing is relevant, return [].`;

  const list = articles
    .map((a, i) => `${i + 1}. ${a.title} | ${a.source}${a.date ? " | " + a.date : ""}`)
    .join("\n");
  const text = await groqChat({
    model: SEARCH_MODEL,
    max_tokens: 3000,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: `News headlines (number. title | source | date):
${list}` },
    ],
  });
  return parseJsonArray<ExtractedEvent & { article?: number }>(text)
    .filter((e) => e && e.summary && articles[(e.article ?? 0) - 1])
    .map((e) => {
      const art = articles[(e.article ?? 0) - 1];
      return { event: { ...e, source_url: art.link } as ExtractedEvent, query: art.query };
    });
}

// JSON-mode call validated against a zod schema; null if output is unusable.
async function groqJson<T extends z.ZodType>(
  prompt: string,
  schema: T,
  maxTokens: number
): Promise<z.infer<T> | null> {
  const shape = JSON.stringify(z.toJSONSchema(schema));
  const text = await groqChat({
    model: REASONING_MODEL,
    max_tokens: maxTokens,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: `Respond with ONLY a JSON object matching this JSON Schema: ${shape}` },
      { role: "user", content: prompt },
    ],
  });
  try {
    const r = schema.safeParse(JSON.parse(stripCodeFence(text)));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}

const BrandMatchSchema = z.object({
  matches: z.array(
    z.object({
      brand_id: z.string(),
      matched_on: z.array(
        z.enum([
          "category",
          "sub_category",
          "active_claims",
          "known_competitors",
          "key_inputs",
          "imported_inputs",
          "notes",
        ])
      ),
      reasoning: z.string(),
    })
  ),
});

// Slimmed registry for the matching prompt (keeps token use low on the free tier).
function slimRegistry(registry: BrandRegistryEntry[]) {
  return registry.map((b) => ({
    brand_id: b.brand_id,
    brand_name: b.brand_name,
    category: b.category,
    sub_category: b.sub_category,
    key_inputs: b.key_inputs,
    imported_inputs: b.imported_inputs,
    active_claims: b.active_claims,
    applicable_regulators: b.applicable_regulators,
    known_competitors: b.known_competitors,
  }));
}

// Step 3 — map a detected event to affected brand(s) in the registry.
export async function mapEventToBrands(
  event: ExtractedEvent,
  registry: BrandRegistryEntry[]
): Promise<BrandMatch[]> {
  const prompt = `Here is Emami's brand registry:
${JSON.stringify(slimRegistry(registry))}

Here is a detected event:
${JSON.stringify(event)}

Task: identify which brand_id(s), if any, this event DIRECTLY affects.

Strict rules:
- Match only when the event has a concrete, specific link to a value in that brand's fields: its category/sub_category, a named active_claim, a named known_competitor (the competitor must be the actor in the event), a named key_input or imported_input, or an applicable_regulator rule that covers that product type.
- Do NOT match on generic or tangential similarity (e.g. a food-only rule for a non-food brand, a different country's market, a competitor not listed for that brand, an unrelated ingredient).
- Return at most 2 brands, the most directly affected first.
- In reasoning, quote the exact field value that creates the link (e.g. known_competitors: "Dabur") and say in one sentence why it matters.
- matched_on: the field name(s) that drove the match.

If nothing is clearly and directly affected, return {"matches": []}. An empty list is the correct answer for most events.`;

  const parsed = await groqJson(prompt, BrandMatchSchema, 4096);
  return (parsed?.matches ?? []).slice(0, 2);
}

const SeverityResultSchema = z.object({
  severity: z.enum(["High", "Medium", "Low"]),
  why: z.string(),
});

// Step 4 — score the severity of a mapped event for a specific brand.
export async function scoreSeverity(
  event: ExtractedEvent,
  brand: BrandRegistryEntry,
  matchReasoning: string,
  severityCriteria: string
): Promise<{ severity: Severity; why: string }> {
  const prompt = `You are scoring the severity of a business-relevant event for a specific Emami brand.

Event: ${JSON.stringify(event)}
Matched brand: ${JSON.stringify(brand)}
Match reasoning: ${matchReasoning}

Tile-specific severity criteria: ${severityCriteria}

Output a severity (High / Medium / Low) and a one-sentence justification explicitly
tied to the criteria above (not a vague judgment).`;

  const parsed = await groqJson(prompt, SeverityResultSchema, 1024);
  if (!parsed) {
    return { severity: "Low", why: "Unable to determine severity; defaulted to Low." };
  }
  return parsed;
}
