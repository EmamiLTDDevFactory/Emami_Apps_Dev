import type { Severity } from "@/lib/types";

// Stamp colors — deliberately distinct from any tile/category color so a
// severity stamp never blurs into the category it appears alongside (e.g. a
// Medium item inside the amber-toned Market & Input Costs tile).
const STAMP_COLOR: Record<Severity, string> = {
  High: "#C0432E",
  Medium: "#A6791F",
  Low: "#4A7A5D",
};

export default function SeverityBadge({ severity }: { severity: Severity }) {
  const color = STAMP_COLOR[severity];
  return (
    <span
      style={{ borderColor: color, color }}
      className="small-caps shrink-0 -rotate-2 rounded-sm border-[1.5px] px-2.5 py-1 text-xs font-semibold"
    >
      {severity}
    </span>
  );
}
