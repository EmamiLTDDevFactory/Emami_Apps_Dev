"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import FrontPageColumn from "@/components/FrontPageColumn";
import Masthead from "@/components/Masthead";
import { getStoredName } from "@/lib/auth";
import { API_BASE_URL } from "@/lib/apiBase";
import { fallbackSummaries, mergeSummary, saveCachedRun } from "@/lib/runCache";
import type { TileId, TileSummary } from "@/lib/types";

export default function DashboardPage() {
  const router = useRouter();
  const [name, setName] = useState<string | null>(null);
  const [summaries, setSummaries] = useState<TileSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const stored = getStoredName();
    if (!stored) {
      router.replace("/");
      return;
    }
    setName(stored);
  }, [router]);

  async function loadSummaries() {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/tiles`);
      if (!res.ok) throw new Error("bad response");
      const data = await res.json();
      setSummaries(data.map(mergeSummary));
    } catch {
      // Backend unreachable — still show the four tiles instead of an empty page.
      setSummaries(fallbackSummaries());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (name) loadSummaries();
  }, [name]);

  async function handleRun(tileId: TileId) {
    setError(null);
    setRunning((prev) => ({ ...prev, [tileId]: true }));
    try {
      const res = await fetch(`${API_BASE_URL}/api/tiles/${tileId}/run`, { method: "POST" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Run failed");
      }
      saveCachedRun(await res.json());
      await loadSummaries();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Run failed");
    } finally {
      setRunning((prev) => ({ ...prev, [tileId]: false }));
    }
  }

  if (!name) return null;

  return (
    <div className="min-h-screen">
      <Masthead name={name} />

      <main className="mx-auto max-w-5xl px-6 py-8">
        {error && <p className="mb-6 text-sm italic text-stamp-high">{error}</p>}

        {loading ? (
          <p className="text-ink-muted">Loading...</p>
        ) : (
          <div className="grid grid-cols-1 divide-y divide-rule front:grid-cols-4 front:divide-x front:divide-y-0">
            {summaries.map((summary) => (
              <FrontPageColumn
                key={summary.id}
                summary={summary}
                running={!!running[summary.id]}
                onRun={(e) => {
                  e.preventDefault();
                  handleRun(summary.id);
                }}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
