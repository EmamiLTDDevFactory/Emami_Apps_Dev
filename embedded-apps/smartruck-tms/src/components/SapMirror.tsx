'use client';
import React, { useCallback, useEffect, useState } from 'react';
import { liveApi, type MirrorStatus } from '../lib/liveApi';
import { Card } from './ui';

const NAMES: Record<string, string> = { ZTMS_INDENT: 'Indents', ZTMS_INDENT_IT: 'Indent items (per transporter)', ZTMS_INDENT_UN: 'Driver / vehicle lines', ZTMS_ORDER: 'Orders', ZTMS_SHIPMENT: 'Shipments / trips', ZTMS_FRT_INV: 'Freight invoices', ZTMS_TXN: 'Vouchers and notes' };

/** Admin view of the SAP mirror: every Logistic Hub transaction is also saved in the ZTMS_* tables in SAP; this shows what SAP has acknowledged and what is waiting or failed. */
export default function SapMirror({ toast }: { toast: (m: string, kind?: 'ok' | 'err') => void }) {
  const [st, setSt] = useState<MirrorStatus | null>(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const load = useCallback(() => { liveApi.mirrorStatus().then((x) => { setSt(x); setErr(''); }).catch((e: Error) => setErr(e.message)); }, []);
  useEffect(() => { load(); const i = setInterval(load, 10000); return () => clearInterval(i); }, [load]);
  const resend = async (all: boolean) => { setBusy(true); try { const r = await liveApi.mirrorResend(all); toast(`${r.rows} rows queued to send again`); load(); } catch (e) { toast((e as Error).message, 'err'); } finally { setBusy(false); } };
  const ok = (t: string) => st?.acknowledged.find((a) => a.tbl === t && a.state === 'ok')?.n ?? 0, bad = (t: string) => st?.acknowledged.find((a) => a.tbl === t && a.state === 'failed')?.n ?? 0;
  return (
    <Card title="SAP mirror" right={<span className={`text-xs font-bold ${st?.sapConnected ? 'text-green' : 'text-amber'}`}>{st ? (st.sapConnected ? 'SAP connected' : 'SAP not connected - nothing is sent') : ''}</span>}>
      <p className="mb-3 text-xs text-inkSoft">Every transaction made in Logistic Hub is also saved in SAP tables (ZTMS_INDENT, ZTMS_INDENT_IT, ...). Changes are sent a moment after they happen and again every minute; a row SAP could not take is retried with a growing delay.</p>
      {err && <div className="mb-2 text-xs font-bold text-red">{err}</div>}
      {st && <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-inkSoft"><th className="py-1">SAP table</th><th>Records in Logistic Hub</th><th>Saved in SAP</th><th>Failed</th></tr></thead><tbody>
        {Object.keys(NAMES).map((t) => <tr key={t} className="border-t border-border/60"><td className="py-1"><b>{t}</b> <span className="hint">{NAMES[t]}</span></td><td>{st.tables[t] ?? 0}</td><td>{ok(t)}</td><td className={bad(t) ? 'font-bold text-red' : ''}>{bad(t)}</td></tr>)}
      </tbody></table></div>}
      {st?.last && <div className="mt-2 text-xs text-inkSoft">Last cycle {new Date(st.last.at).toLocaleTimeString()}: sent {st.last.sent}, failed {st.last.failed}, waiting {Math.max(0, st.last.pending - st.last.sent - st.last.failed)}{st.last.error ? ` · ${st.last.error}` : ''}</div>}
      {st && st.failed.length > 0 && <div className="mt-2 rounded-xl bg-redBg p-2 text-xs"><b className="text-red">Not accepted by SAP yet:</b>{st.failed.slice(0, 5).map((f) => <div key={f.tbl + f.ekey}>{f.tbl} {f.ekey}: {f.error} <span className="hint">(try {f.attempts})</span></div>)}</div>}
      <div className="mt-3 flex gap-2"><button className="btn-ghost" disabled={busy} onClick={() => void resend(true)}>Send everything again</button><button className="btn-ghost" disabled={busy || !st?.failed.length} onClick={() => void resend(false)}>Retry failed now</button></div>
    </Card>
  );
}
