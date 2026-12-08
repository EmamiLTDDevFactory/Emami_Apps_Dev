'use strict';

/*
   Claude for Samadhan's insights (lib/insights.js). Optional: without ANTHROPIC_API_KEY (the same key the rest of the
   backend uses) - or with SAMADHAN_AI_ENABLED=false - every insight falls back to the built-in rules, so Samadhan works
   the same, just without the AI wording.

   - Structured output: the answer is constrained to a JSON schema (output_config.format), so it is always parseable.
   - Server-side fallback ("default"): if the model declines a request, the API retries it on a fallback model in
     the same call; a decline from the whole chain comes back as stop_reason "refusal" and is reported, not shown.
   - Prompt caching: the stable system prompt (instructions + Category -> Function list) is cached between calls.
   - Privacy: email addresses and phone numbers are replaced before any text leaves Emami (redact below).
*/

// The SDK is loaded on first use, never at backend start: Samadhan's AI can not stop the shared backend (and every
// other app on it) from starting, whatever happens to this package.
let Anthropic = null;
function sdk() {
    if (!Anthropic) {
        const m = require('@anthropic-ai/sdk');
        Anthropic = m.Anthropic || m.default || m;
    }
    return Anthropic;
}
const MODEL = 'claude-opus-5-5';
// Cost-first model for high-volume, short tasks (intake second opinion, lib/aiIntake.js): $0.10 / $0.50 per million tokens.
const CHEAP_MODEL = 'claude-haiku-5-5';
const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY) && String(require('../constants').env('AI_ENABLED', 'true') || 'true').toLowerCase() !== 'false';

let client = null;
function getClient() {
    if (!client) client = new (sdk())({ apiKey: process.env.ANTHROPIC_API_KEY, maxRetries: 2, timeout: 90_000 });
    return client;
}

class AiUnavailable extends Error {}

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const PHONE_RE = /(?:\+?\d[\d\s().-]{7,}\d)/g;
/**
 * Replaces email addresses, phone numbers, identity / bank numbers and secrets, and trims, before text is sent to
 * the model. URL query strings are dropped (they can carry tokens); the host and path stay for context.
 */
const redact = (text, max = 2000) => String(text ?? '')
    .replace(/\b(https?:\/\/[^\s?#"'<>]+)[?#][^\s"'<>]*/gi, '$1')
    .replace(/\b(password|passwd|pwd|pass ?code|otp|pin|secret|api[ _-]?key|token)\b(\s*(?:is|:|=|-)\s*)\S+/gi, '$1$2[secret]')
    .replace(EMAIL_RE, '[email]')
    .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, '[PAN]')
    .replace(/\b[A-Z]{4}0[A-Z0-9]{6}\b/g, '[IFSC]')
    .replace(/\b\d{4} \d{4} \d{4}\b/g, '[ID number]')
    .replace(/\b(aadha+r|account|a\/c|acct)(\s*(?:no\.?|number|#)?\s*[:\-]?\s*)\d[\d ]{5,20}\d\b/gi, '$1$2[number]')
    .replace(PHONE_RE, '[phone]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);

/*
   Daily AI budget per bucket (a service desk key, 'mail' for mail routing, 'dashboard'): SAMADHAN_AI_DAILY_LIMIT calls a
   day each (default 300; 0 = no limit), counted per IST day in memory per backend copy, like the rate limits. Over the
   budget the caller gets AiUnavailable and shows the built-in suggestions, as when AI is off.
*/
const usage = new Map(); // "day|bucket" -> calls
function spend(bucket) {
    const limit = Number(require('../constants').env('AI_DAILY_LIMIT', '300'));
    if (!Number.isFinite(limit) || limit <= 0) return;
    const day = new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
    const key = `${day}|${bucket || 'general'}`;
    const n = usage.get(key) ?? 0;
    if (n >= limit) throw new AiUnavailable(`Today's AI allowance for this desk (${limit}) is used up.`);
    usage.set(key, n + 1);
    if (usage.size > 200) for (const k of usage.keys()) if (!k.startsWith(day)) usage.delete(k);
}

/**
 * One structured request. `system` is the stable prefix (cached); `user` carries the case data.
 * Returns the parsed JSON object that matches `schema`.
 */
async function structured({ system, user, schema, effort = 'medium', bucket = 'general', maxTokens = 16000, model = MODEL, withUsage = false }) {
    if (!aiEnabled()) throw new AiUnavailable('AI is not configured on the server.');
    spend(bucket);
    let Sdk;
    try {
        Sdk = sdk();
    } catch {
        throw new AiUnavailable('The AI library is not installed on the server.');
    }
    let response;
    try {
        response = model === CHEAP_MODEL
            // Low-cost path (intake second opinion): Haiku, thinking off, low effort, no server-side fallback (Haiku has none).
            ? await getClient().messages.create({
                model,
                max_tokens: maxTokens,
                thinking: { type: 'disabled' },
                cache_control: { type: 'ephemeral' },
                output_config: { effort, format: { type: 'json_schema', schema } },
                system,
                messages: [{ role: 'user', content: user }],
            })
            : await getClient().beta.messages.create({
                model,
                max_tokens: maxTokens,
                betas: ['server-side-fallback-2026-07-01'],
                fallbacks: 'default',
                cache_control: { type: 'ephemeral' },
                output_config: { effort, format: { type: 'json_schema', schema } },
                system,
                messages: [{ role: 'user', content: user }],
            });
    } catch (err) {
        if (err instanceof Sdk.AuthenticationError || err instanceof Sdk.PermissionDeniedError) {
            throw new AiUnavailable('The AI service rejected the server\'s API key.');
        }
        if (err instanceof Sdk.RateLimitError) throw new AiUnavailable('The AI service is busy. Try again in a minute.');
        if (err instanceof Sdk.APIConnectionError) throw new AiUnavailable('Could not reach the AI service.');
        if (err instanceof Sdk.APIError) throw new AiUnavailable(`The AI service returned an error (${err.status ?? 'unknown'}).`);
        throw err;
    }
    if (response.stop_reason === 'refusal') throw new AiUnavailable('The AI declined to analyse this content.');
    if (response.stop_reason === 'max_tokens') throw new AiUnavailable('The AI answer was cut short.');
    const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
    let parsed;
    try {
        parsed = JSON.parse(text);
    } catch {
        throw new AiUnavailable('The AI answer could not be read.');
    }
    if (!withUsage) return parsed;
    const u = response.usage ?? {};
    return {
        data: parsed,
        model: response.model ?? model,
        usage: { input: (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0), output: u.output_tokens ?? 0 },
    };
}

module.exports = { AiUnavailable, CHEAP_MODEL, MODEL, aiEnabled, redact, structured };
