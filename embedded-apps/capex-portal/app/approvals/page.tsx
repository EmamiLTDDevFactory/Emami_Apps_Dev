'use client';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useList } from '@/lib/useData';
import { inLakhs, type SlaState } from '@/lib/format';
import type { ApprovalInbox } from '@/lib/entities';
import { useSession } from '@/lib/session';
import { ErrorBox, Kpi, PageHeader, useToast } from '@/components/ui';
import { act, readLive } from '@/components/approvals/actions';
import ConfirmModal from '@/components/approvals/ConfirmModal';
import InboxTable from '@/components/approvals/InboxTable';
import {
  NO_ROW_FILTERS, distinctOptions, docIdOf, filterRows, isGenericBackendError, isStale, planBulk, splitByType, summarize,
  type BulkPlan, type LiveState, type RowFilters,
} from '@/components/approvals/logic';

type LiveRow = LiveState & { Cpeid?: string; Budgetid?: string };
type Kind = 'CPE' | 'BUD';
interface Pending { kind: Kind; plan: BulkPlan; value: number }

const SLA_FROM_QUERY: Record<string, SlaState> = { BREACH: 'breached', breached: 'breached', RISK: 'atRisk', atRisk: 'atRisk', OK: 'onTrack', onTrack: 'onTrack' };

/** My Approvals (Fiori: ApprovalInbox). SAP already limits ApprovalInboxSet to what this person may act on. */
function Inbox() {
  const s = useSession();
  const toast = useToast();
  const params = useSearchParams();
  const inbox = useList<ApprovalInbox>('ApprovalInboxSet');
  // soft "Already Actioned" hint (log #114) - same live lists Fiori cached; the real guard is the per-document re-read at action time
  const cpeLive = useList<LiveRow>('CPESet', { $select: 'Cpeid,Status,CurrLevel' });
  const budLive = useList<LiveRow>('BudgetSet', { $select: 'Budgetid,Status,CurrLevel' });

  // Each table owns a complete, independent filter row (Search/SLA/Priority/Plant/Currently
  // With/Capex Type) - no bar shared across both any more (log: "add filter what is required in
  // each table aligned properly and remove the above the shared one"). The initial ?sla= query
  // param (from a dashboard link) seeds BOTH tables the same way the old shared filter did.
  const initialSla = SLA_FROM_QUERY[params.get('sla') || ''] ?? '';
  const [cpeFilters, setCpeFilters] = useState<RowFilters>({ ...NO_ROW_FILTERS, sla: initialSla });
  const [budFilters, setBudFilters] = useState<RowFilters>({ ...NO_ROW_FILTERS, sla: initialSla });
  const [selCpe, setSelCpe] = useState<Set<string>>(new Set());
  const [selBud, setSelBud] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const guard = useRef(false);

  const warn = s.cfgNum('SLA_WARN_DAYS', 3), breach = s.cfgNum('SLA_BREACH_DAYS', 5);
  const who = useMemo(() => ({ role: s.role, isAdmin: s.isAdmin }), [s.role, s.isAdmin]);

  const all = inbox.rows;
  const summary = useMemo(() => summarize(all, warn, breach), [all, warn, breach]);
  // cpeBase/budBase: the doc-type split, unfiltered - each table's own filter row below is applied
  // independently from here, so a CPE Plant/Search/SLA pick never touches the Budget table.
  const { cpe: cpeBase, budget: budBase } = useMemo(() => splitByType(all), [all]);

  const cpeRows = useMemo(() => filterRows(cpeBase, cpeFilters, warn, breach), [cpeBase, cpeFilters, warn, breach]);
  const budRows = useMemo(() => filterRows(budBase, budFilters, warn, breach), [budBase, budFilters, warn, breach]);

  // Each table's dropdown options only ever reflect values actually present in that table's own
  // rows (e.g. a plant with only Budget documents right now won't show up as a CPE Plant option).
  const cpeOptions = {
    werks: useMemo(() => distinctOptions(cpeBase, (r) => r.Werks, (r) => r.PlantName), [cpeBase]),
    currLevel: useMemo(() => distinctOptions(cpeBase, (r) => r.CurrLevel, (r) => r.CurrLevel), [cpeBase]),
    capextype: useMemo(() => distinctOptions(cpeBase, (r) => r.Capextype, (r) => r.Capextype), [cpeBase]),
  };
  const budOptions = {
    werks: useMemo(() => distinctOptions(budBase, (r) => r.Werks, (r) => r.PlantName), [budBase]),
    currLevel: useMemo(() => distinctOptions(budBase, (r) => r.CurrLevel, (r) => r.CurrLevel), [budBase]),
    capextype: useMemo(() => distinctOptions(budBase, (r) => r.Capextype, (r) => r.Capextype), [budBase]),
  };

  const staleSet = useMemo(() => {
    const out = new Set<string>();
    const mark = (rows: ApprovalInbox[], live: LiveRow[], key: 'Cpeid' | 'Budgetid') => {
      const m = new Map(live.map((l) => [l[key], l]));
      rows.forEach((r) => { const l = m.get(docIdOf(r)); if (l && isStale(l, who)) out.add(docIdOf(r)); }); // unknown rows are not guessed stale
    };
    if (!cpeLive.error && !cpeLive.loading) mark(all.filter((r) => r.Doctype !== 'BUD'), cpeLive.rows, 'Cpeid');
    if (!budLive.error && !budLive.loading) mark(all.filter((r) => r.Doctype === 'BUD'), budLive.rows, 'Budgetid');
    return out;
  }, [all, cpeLive.rows, cpeLive.error, cpeLive.loading, budLive.rows, budLive.error, budLive.loading, who]);

  // selections only ever keep rows still in the inbox (log #23: no stale rows after an action)
  useEffect(() => {
    const ids = new Set(all.map(docIdOf));
    const keep = (p: Set<string>) => { const n = new Set([...p].filter((i) => ids.has(i))); return n.size === p.size ? p : n; };
    setSelCpe(keep); setSelBud(keep);
  }, [all]);

  const reloadAll = useCallback(() => { inbox.reload(); cpeLive.reload(); budLive.reload(); }, [inbox, cpeLive, budLive]);

  const onSelect = (set: (s: Set<string>) => void) => (next: Set<string>, blocked: string[]) => {
    set(next);
    if (blocked.length) toast(`${blocked.join(', ')} ${blocked.length > 1 ? 'are' : 'is'} already actioned and can't be selected.`, 'warning');
  };

  const valueOf = (ids: string[]) => all.filter((r) => ids.includes(docIdOf(r))).reduce((n, r) => n + (Number(r.Amount) || 0), 0);

  /** Pre-check (log #110/#111): fresh per-document read of every selected id, drop what is no longer actionable, then confirm. */
  const startBulk = async (kind: Kind) => {
    const ids = [...(kind === 'CPE' ? selCpe : selBud)];
    if (!ids.length) { toast(`Select at least one ${kind === 'CPE' ? 'CPE' : 'Budget'} to approve.`, 'warning'); return; }
    if (guard.current) return;
    guard.current = true; setBusy(true);
    try {
      const live: Record<string, LiveState | null> = {};
      await Promise.all(ids.map(async (id) => { live[id] = await readLive(kind, id); }));
      const plan = planBulk(ids, live, who);
      if (!plan.valid.length) {
        (kind === 'CPE' ? setSelCpe : setSelBud)(new Set());
        reloadAll();
        toast(`None of the selected ${kind === 'CPE' ? 'CPEs' : 'Budgets'} are still awaiting your approval - the list has been refreshed.`, 'warning');
        return;
      }
      setPending({ kind, plan, value: valueOf(plan.valid) });
    } catch (e) { toast(e instanceof Error ? e.message : 'Could not check the selected documents.', 'error'); }
    finally { guard.current = false; setBusy(false); }
  };

  const confirmBulk = async () => {
    if (!pending || guard.current) return;
    const { kind, plan } = pending;
    guard.current = true; setBusy(true);
    const clear = () => (kind === 'CPE' ? setSelCpe : setSelBud)(new Set());
    try {
      if (kind === 'CPE') {
        // BulkApprove is one batch call; Success/Message from SAP is the real signal (not HTTP 2xx)
        const r = await act('BulkApprove', { CpeIds: plan.valid.join(',') });
        reloadAll(); clear();
        toast(String(r.Message || `${plan.valid.length} CPE${plan.valid.length > 1 ? 's' : ''} approved and routed to the next level.`), 'success');
      } else {
        // EDSK9B0F51 (2026-12-17 handoff §3): one batch call, same pattern as CPE's BulkApprove just
        // above - replaces the old runBudgetBulk one-at-a-time loop. Each id is handled independently
        // by SAP, so the result message itself carries the per-document outcome; shown as is rather
        // than re-derived here.
        const r = await act('BulkApproveDocument', { DocType: 'BUD', DocIds: plan.valid.join(','), Comment: 'Bulk approved.' });
        reloadAll(); clear();
        const skipped = plan.stale.length ? ` ${plan.stale.join(', ')} already moved on and ${plan.stale.length > 1 ? 'were' : 'was'} skipped.` : '';
        toast(String(r.Message || `${plan.valid.length} Budget${plan.valid.length > 1 ? 's' : ''} approved and routed to the next level.`) + skipped, 'success');
      }
    } catch (e) {
      reloadAll(); clear();
      toast(isGenericBackendError(e) ? 'One of these may have already been acted on by someone else - the list has been refreshed.' : `Bulk approval failed. ${e instanceof Error ? e.message : ''}`, isGenericBackendError(e) ? 'warning' : 'error');
    } finally { guard.current = false; setBusy(false); setPending(null); }
  };

  // A KPI tile's count is global (across both tables), so clicking it sets the sla bucket on both.
  const tile = (sla: SlaState) => { setCpeFilters((f) => ({ ...f, sla })); setBudFilters((f) => ({ ...f, sla })); };
  const noun = pending?.kind === 'CPE' ? 'CPE' : 'Budget';
  const n = pending?.plan.valid.length ?? 0;

  return (
    <>
      <PageHeader title="My Approvals" subtitle={`${s.fullName} · ${s.role}`}
        actions={<div className="text-right"><div className="text-[11px] text-sap-muted">Pending with me</div><div className="font-display text-xl font-extrabold">{summary.count}</div><div className="text-[12px] text-sap-muted">{inLakhs(summary.value)}</div></div>} />

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Kpi label="On Track" value={summary.onTrack} foot={`Within ${warn} days`} tone="success" onClick={() => tile('onTrack')} />
        <Kpi label="At Risk" value={summary.atRisk} foot={`${warn + 1}-${breach} days pending`} tone="warning" onClick={() => tile('atRisk')} />
        <Kpi label="SLA Breached" value={summary.breached} foot={`Over ${breach} days — escalated`} tone="error" onClick={() => tile('breached')} />
      </div>

      {inbox.error && <div className="mb-4"><ErrorBox message={inbox.error} onRetry={inbox.reload} /></div>}

      <InboxTable budget={false} title="CPE Approvals" idHeader="CPE Number" titleHeader="Title" amountHeader="Amount" emptyText="No CPEs are waiting for your approval."
        rows={cpeRows} loading={inbox.loading} stale={staleSet} selected={selCpe} onSelect={onSelect(setSelCpe)} myRole={s.role} warn={warn} breach={breach} busy={busy}
        onBulk={() => startBulk('CPE')} onRefresh={() => { reloadAll(); toast('Refreshed', 'info'); }}
        filters={cpeFilters} onFiltersChange={setCpeFilters} filterOptions={cpeOptions} />
      <InboxTable budget title="Budget Approvals" idHeader="Budget ID" titleHeader="Title" amountHeader="Amount" emptyText="No Budgets are waiting for your approval."
        rows={budRows} loading={inbox.loading} stale={staleSet} selected={selBud} onSelect={onSelect(setSelBud)} myRole={s.role} warn={warn} breach={breach} busy={busy}
        onBulk={() => startBulk('BUD')} onRefresh={() => { reloadAll(); toast('Refreshed', 'info'); }}
        filters={budFilters} onFiltersChange={setBudFilters} filterOptions={budOptions} />

      <ConfirmModal open={!!pending} title={`Bulk approve ${noun}s`} confirmLabel="Approve" busy={busy} onConfirm={confirmBulk} onClose={() => setPending(null)}>
        {pending && (
          <>
            {`Approve ${n} ${noun}${n > 1 ? 's' : ''} totalling ${inLakhs(pending.value)}?\n\n${pending.plan.valid.join(', ')}\n\nEach will move to the next DOA level automatically. Each is handled independently, so one failing never blocks the others.`}
            {pending.plan.stale.length > 0 && `\n\n${pending.plan.stale.join(', ')} already moved on and will be skipped.`}
          </>
        )}
      </ConfirmModal>
    </>
  );
}

export default function Page() { return <Suspense fallback={null}><Inbox /></Suspense>; }
