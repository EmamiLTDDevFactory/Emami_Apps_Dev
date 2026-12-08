"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import ItemCard from "@/components/ItemCard";
import Masthead from "@/components/Masthead";
import RunAnalysisButton from "@/components/RunAnalysisButton";
import { getStoredName } from "@/lib/auth";
import { formatTimestamp } from "@/lib/format";
import { API_BASE_URL } from "@/lib/apiBase";
import { fallbackSummaries, mergeSummary, newerRun, saveCachedRun } from "@/lib/runCache";
import type { ScoredItem, Severity, TileId, TileRun, TileSummary } from "@/lib/types";

type SeverityFilterValue = "All" | Severity;

const SEVERITY_FILTER_LEVELS: SeverityFilterValue[] = ["All", "High", "Medium", "Low"];

const SEVERITY_FILTER_COLOR: Record<SeverityFilterValue, string> = {
  All: "#5B5744",
  High: "#C0432E",
  Medium: "#A6791F",
  Low: "#4A7A5D",
};

export default function TileDetailClient() {
  const router = useRouter();
  const params = useParams<{ tileId: string }>();
  const tileId = params.tileId;

  const mastheadRef = useRef<HTMLElement>(null);
  const [mastheadHeight, setMastheadHeight] = useState(0);

  const [name, setName] = useState<string | null>(null);
  const [summary, setSummary] = useState<TileSummary | null>(null);
  const [run, setRun] = useState<TileRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<SeverityFilterValue>("All");

  useEffect(() => {
    const stored = getStoredName();
    if (!stored) {
      router.replace("/");
      return;
    }
    setName(stored);
  }, [router]);

  useEffect(() => {
    const el = mastheadRef.current;
    if (!el) return;
    const update = () => setMastheadHeight(el.offsetHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [name]);

  async function load() {
    setLoading(true);
    try {
      const [summariesRes, runRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/tiles`),
        fetch(`${API_BASE_URL}/api/tiles/${tileId}/latest`),
      ]);
      if (!summariesRes.ok || !runRes.ok) throw new Error("bad response");
      const summaries: TileSummary[] = await summariesRes.json();
      const found = summaries.find((s) => s.id === tileId);
      setSummary(found ? mergeSummary(found) : null);
      setRun(newerRun(await runRes.json(), tileId as TileId));
    } catch {
      // Backend unreachable — fall back to the frontend tile config + any locally cached run.
      setSummary(fallbackSummaries().find((s) => s.id === tileId) ?? null);
      setRun(newerRun(null, tileId as TileId));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (name) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tileId, name]);

  async function handleRun() {
    setError(null);
    setRunning(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/tiles/${tileId}/run`, { method: "POST" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Run failed");
      }
      saveCachedRun(await res.json());
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Run failed");
    } finally {
      setRunning(false);
    }
  }

  if (!name) return null;

  const items: ScoredItem[] = run?.items ?? [];
  const color = summary?.color ?? "#1E2761";

  const counts: Record<SeverityFilterValue, number> = {
    All: items.length,
    High: items.filter((i) => i.severity === "High").length,
    Medium: items.filter((i) => i.severity === "Medium").length,
    Low: items.filter((i) => i.severity === "Low").length,
  };

  const filteredItems =
    severityFilter === "All" ? items : items.filter((i) => i.severity === severityFilter);

  return (
    <div className="min-h-screen">
      <Masthead name={name} sticky compact headerRef={mastheadRef} />

      <div
        className="sticky z-10 mx-auto max-w-3xl bg-paper px-6 pb-3 pt-4"
        style={{ top: mastheadHeight }}
      >
        <Link href="/dashboard" className="text-sm text-ink-muted hover:underline">
          &larr; Back to front page
        </Link>

        <div className="mt-2 flex items-center justify-between">
          <h1 className="text-2xl font-bold tracking-wide" style={{ color }}>
            {summary?.name ?? "Section"}
          </h1>
          <RunAnalysisButton color={color} running={running} onClick={handleRun} />
        </div>

        <div className="mt-2 h-[3px]" style={{ backgroundColor: color }} />
        <div className="mt-[3px] h-px bg-ink" />

        <p className="small-caps mt-2 text-xs text-ink-muted">
          Last updated: {formatTimestamp(run?.generated_at ?? null)}
        </p>

        {items.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="small-caps text-xs text-ink-muted">Filter by severity:</span>
            {SEVERITY_FILTER_LEVELS.map((level) => {
              const active = severityFilter === level;
              const levelColor = SEVERITY_FILTER_COLOR[level];
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setSeverityFilter(level)}
                  style={{
                    borderColor: levelColor,
                    color: active ? "#F7F4EC" : levelColor,
                    backgroundColor: active ? levelColor : "transparent",
                  }}
                  className="small-caps rounded-sm border px-2.5 py-1 text-xs font-medium transition"
                >
                  {level} ({counts[level]})
                </button>
              );
            })}
          </div>
        )}
      </div>

      <main className="mx-auto max-w-3xl px-6 pb-10">
        {error && (
          <div className="mt-4 rounded-sm border border-stamp-high px-4 py-3 text-sm text-stamp-high">
            {error}
          </div>
        )}

        {loading ? (
          <p className="mt-6 text-ink-muted">Loading...</p>
        ) : items.length === 0 ? (
          <p className="mt-6 text-ink-muted">
            No items yet. Click &quot;Run analysis&quot; to check for new signals.
          </p>
        ) : filteredItems.length === 0 ? (
          <p className="mt-6 text-ink-muted">
            No {severityFilter} severity items in this tile.
          </p>
        ) : (
          <div className="mt-2">
            {filteredItems.map((item, i) => (
              <ItemCard key={item.id} item={item} index={i + 1} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
