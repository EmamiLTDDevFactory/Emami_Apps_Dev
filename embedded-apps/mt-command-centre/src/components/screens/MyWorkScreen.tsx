'use client';
/**
 * My work - one queue of everything waiting for this person (by role): memo approvals, credit releases, BOP runs to
 * approve or apply, STO next steps, transit-loss claims ... each a deep link to the exact document or screen. Below it
 * the AI insights (what to do next and what is at stake).
 */
import { ArrowRight, CheckCircle2, Inbox } from 'lucide-react';
import { api } from '@/lib/api';
import type { Me } from '@/lib/types';
import { Badge, Card, ErrorBox, ListSkeleton, useLoad, useNav } from '../ui';
import HomeScreen from './HomeScreen';

const TYPE: Record<string, string> = {
  MEMO_APPROVAL: 'Approve memo', MEMO_BILLING: 'Bill memo', CREDIT_RELEASE: 'Credit block', BOP_APPROVAL: 'Approve BOP run', BOP_APPLY: 'Apply BOP run',
  STO_STEP: 'Stock transfer', STO_TRANSIT_LOSS: 'Transit loss', TASK: 'Task',
};

export default function MyWorkScreen({ me }: { me: Me }) {
  const { go } = useNav();
  const { data, error, loading, reload } = useLoad(() => api.tasks(), []);
  return (
    <div className="space-y-6">
      <Card title={<span className="flex items-center gap-2"><Inbox size={16} className="text-accent" /> Waiting for you{data ? ` (${data.length})` : ''}</span>} sub="Based on your roles - oldest and late first">
        {error && <ErrorBox text={error} retry={reload} />}
        {loading && !data && <ListSkeleton rows={3} />}
        {data && data.length === 0 && <p className="flex items-center justify-center gap-2 py-6 text-sm text-good"><CheckCircle2 size={18} /> Nothing waiting for you.</p>}
        {data && data.length > 0 && (
          <ul className="divide-y divide-line">
            {data.map((t) => (
              <li key={t.id}>
                <button type="button" onClick={() => go(t.to, t.query)} className="flex w-full items-center gap-3 py-2.5 text-left hover:bg-sunken/60">
                  <Badge tone={t.late ? 'bad' : 'info'}>{TYPE[t.type] || t.type.replace(/_/g, ' ').toLowerCase()}</Badge>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold">{t.title}</span>
                    <span className="block truncate text-2xs text-muted">{t.detail}</span>
                  </span>
                  {t.late && <Badge tone="bad">Late</Badge>}
                  <ArrowRight size={14} className="shrink-0 text-faint" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <HomeScreen me={me} />
    </div>
  );
}
