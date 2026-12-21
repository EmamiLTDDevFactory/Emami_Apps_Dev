/** Indian number formats: Rs 12.4 L, Rs 1.25 Cr; dates like 22 Dec. */
export function inr(n: number | null | undefined, exact = false): string {
  const v = Math.round(Number(n) || 0);
  if (!exact && Math.abs(v) >= 1e7) return `₹${(v / 1e7).toFixed(2)} Cr`;
  if (!exact && Math.abs(v) >= 1e5) return `₹${(v / 1e5).toFixed(1)} L`;
  return `₹${v.toLocaleString('en-IN')}`;
}
export const qty = (n: number | null | undefined) => (Number(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
export function day(d: string | null | undefined): string {
  if (!d) return '-';
  const t = new Date(d);
  if (Number.isNaN(t.getTime())) return d;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const x = new Date(t); x.setHours(0, 0, 0, 0);
  const diff = Math.round((x.getTime() - today.getTime()) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return t.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', ...(t.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {}) });
}
export const time = (d: string | null | undefined) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '-');
export function ago(d: string | null | undefined): string {
  if (!d) return '';
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
}
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`;
