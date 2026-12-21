'use client';
/** Progress + result of a bulk SAP job (or a check run): plain-language outcome per document, with the SAP message. */
import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, PauseCircle } from 'lucide-react';
import { api } from '@/lib/api';
import type { Batch, DocResult } from '@/lib/types';
import { Button, Sheet, cx } from './ui';

const NO: Record<string, (r: DocResult) => string | undefined> = {
  CREATE_SO: (r) => r.salesOrder && `Sales order ${r.salesOrder}`, CREATE_DELIVERY: (r) => r.delivery && `Delivery ${r.delivery}`,
  POST_GI: (r) => r.materialDoc && `Goods issue ${r.materialDoc}`, CREATE_BILLING: (r) => r.billingDoc && `Invoice ${r.billingDoc}`,
};

export function ResultList({ action, results, label }: { action: string; results: DocResult[]; label?: (ref: string) => string }) {
  return (
    <div className="space-y-2">
      {results.map((r) => {
        const held = 'held' in r && (r as DocResult & { held?: boolean }).held;
        const rules = (r as DocResult & { stockRules?: string[] }).stockRules;
        return (
          <div key={r.ref} className={cx('rounded-xl border p-3', r.ok ? 'border-good/30 bg-good/5' : held ? 'border-warn/40 bg-warn/5' : 'border-bad/30 bg-bad/5')}>
            <div className="flex items-start gap-2">
              {r.ok ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-good" /> : held ? <PauseCircle size={18} className="mt-0.5 shrink-0 text-warn" /> : <AlertTriangle size={18} className="mt-0.5 shrink-0 text-bad" />}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{label ? label(r.ref) : r.ref}</p>
                {r.ok && <p className="text-sm">{NO[action]?.(r) || 'OK'}</p>}
                {r.messages?.filter((m) => !r.ok || m.type !== 'S').slice(0, 3).map((m, i) => <p key={i} className={cx('text-xs', m.type === 'E' ? 'text-bad' : 'text-muted')}>{m.text}</p>)}
                {rules?.length ? <details className="mt-1 text-xs text-muted"><summary className="cursor-pointer font-semibold text-accent">Batches chosen</summary>{rules.map((t, i) => <p key={i}>{t}</p>)}</details> : null}
                {r.unknown && <p className="text-xs font-semibold text-warn">SAP did not answer in time - check in SAP before trying again (a retry will not create a second document).</p>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Follows a running batch until it finishes. */
export default function BatchSheet({ id, onClose, label }: { id: string; onClose: () => void; label?: (ref: string) => string }) {
  const [b, setB] = useState<Batch | null>(null);
  useEffect(() => {
    let live = true;
    let t: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const x = await api.batchById(id);
        if (!live) return;
        setB(x);
        if (x.status === 'RUNNING') t = setTimeout(tick, 1200);
      } catch { if (live) t = setTimeout(tick, 3000); }
    };
    void tick();
    return () => { live = false; clearTimeout(t); };
  }, [id]);
  const running = !b || b.status === 'RUNNING';
  const pct = b?.progress.total ? Math.round((b.progress.done / b.progress.total) * 100) : 0;
  return (
    <Sheet open onClose={onClose} title={b?.label || 'Sending to SAP'} subtitle={running ? 'You can close this - it keeps going in the background.' : b?.summary ? `${b.summary.ok} done, ${b.summary.failed} not done` : ''}
      footer={<Button kind="primary" className="w-full" onClick={onClose}>{running ? 'Keep working' : 'Done'}</Button>}>
      {running && (
        <div className="py-6 text-center">
          <Loader2 className="mx-auto animate-spin text-accent" size={32} />
          <p className="mt-3 text-sm font-semibold">{b ? `${b.progress.done} of ${b.progress.total}` : 'Starting'}</p>
          <div className="mx-auto mt-3 h-2 max-w-xs overflow-hidden rounded-full bg-sunken"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} /></div>
        </div>
      )}
      {b?.error && <p className="text-sm text-bad">{b.error}</p>}
      {!running && b?.results && <ResultList action={b.action} results={b.results} label={label} />}
    </Sheet>
  );
}
