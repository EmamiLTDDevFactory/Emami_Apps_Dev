export function formatTimestamp(iso: string | null): string {
  if (!iso) return "Never run";
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
