import Link from "next/link";
import RunAnalysisButton from "./RunAnalysisButton";
import { formatTimestamp } from "@/lib/format";
import type { TileSummary } from "@/lib/types";

export default function FrontPageColumn({
  summary,
  running,
  onRun,
}: {
  summary: TileSummary;
  running: boolean;
  onRun: (e: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <div className="flex flex-col px-6 py-6 first:pl-0 last:pr-0 md:py-8">
      <Link href={`/tile/${summary.id}`} className="group block">
        <p className="small-caps text-base" style={{ color: summary.color }}>
          {summary.name}
        </p>
        <div className="mt-2 flex items-center gap-2 whitespace-nowrap group-hover:underline">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#DC2626"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="shrink-0"
          >
            <path d="M5 21V4c0-.55.45-1 1-1h11.5a.5.5 0 01.4.8l-2.9 3.87a1 1 0 000 1.2l2.9 3.87a.5.5 0 01-.4.8H6" />
          </svg>
          <span className="text-lg font-bold leading-tight text-red-600">
            {summary.count} flagged items
          </span>
        </div>
      </Link>

      <p className="mt-3 text-sm leading-relaxed text-ink-muted">{summary.monitors}</p>

      <div className="mt-auto pt-4">
        <p className="small-caps text-xs italic text-ink-muted">
          Last filed {formatTimestamp(summary.lastUpdated)}
        </p>
        <div className="mt-2">
          <RunAnalysisButton color={summary.color} running={running} onClick={onRun} />
        </div>
      </div>
    </div>
  );
}
