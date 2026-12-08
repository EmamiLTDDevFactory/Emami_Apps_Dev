"use client";

import { useState } from "react";
import SeverityBadge from "./SeverityBadge";
import type { ScoredItem } from "@/lib/types";

export default function ItemCard({ item, index }: { item: ScoredItem; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const canExpand = item.why.length > 90;

  return (
    <div className="flex gap-4 border-b border-rule py-5 first:pt-0 last:border-b-0">
      <span className="small-caps w-6 shrink-0 pt-1 text-sm text-ink-muted">
        {String(index).padStart(2, "0")}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="small-caps rounded-sm border border-brand-tag px-2 py-0.5 text-xs font-semibold text-brand-tag">
              {item.brand_name}
            </span>
            <span className="text-sm text-ink">{item.summary}</span>
          </div>
          <SeverityBadge severity={item.severity} />
        </div>

        <p className="mt-3 text-sm text-reasoning-ink">{item.match_reasoning}</p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {item.matched_on.map((field) => (
            <span
              key={field}
              className="small-caps rounded-sm border border-tag-ink px-2 py-0.5 text-[11px] text-tag-ink"
            >
              matched: {field}
            </span>
          ))}
        </div>

        <p className={`mt-3 text-xs italic text-ink-muted ${expanded ? "" : "line-clamp-1"}`}>
          {item.why}
        </p>
        {canExpand && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="small-caps mt-1 text-xs font-medium text-ink-muted underline hover:text-ink"
          >
            {expanded ? "Show less" : "Show more"}
          </button>
        )}

        <div className="mt-3 flex items-center justify-between pt-1 text-xs text-ink-muted">
          <span className="small-caps">{item.source}</span>
          {item.source_url ? (
            <a
              href={item.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-ink no-underline hover:underline"
            >
              View source
            </a>
          ) : (
            <span className="italic text-ink-muted/60">Source link unavailable</span>
          )}
        </div>
      </div>
    </div>
  );
}
