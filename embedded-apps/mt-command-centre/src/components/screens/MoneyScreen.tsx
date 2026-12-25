'use client';
import { useMemo, useRef, useState } from 'react';
import { Named, named, useNames } from '../../lib/names';
import { Banknote, CheckCircle2, FileText, Plus, Receipt, Upload } from 'lucide-react';
import { api, newKey } from '@/lib/api';
import { day, inr, plural, time } from '@/lib/format';
import type { CashCase, Claim, Me } from '@/lib/types';
import { BasisSheet } from '../Basis';
import { Badge, Button, Card, Empty, ErrorBox, Field, ListSkeleton, SearchBox, Sheet, Tabs, ValuePicker, cx, inputCls, useAction, useLoad, useNav } from '../ui';
import BatchSheet from '../BatchSheet';

type Tab = 'invoice' | 'payments' | 'receivables' | 'claims';

export default function MoneyScreen({ me, section }: { me: Me; section: 'invoice' | 'payments' | 'receivables' | 'claims' }) {
  const tab = section as Tab;
  return (
    <div className="space-y-4">
      {tab === 'invoice' && <ToInvoice me={me} />}
      {tab === 'payments' && <Payments me={me} />}
      {tab === 'receivables' && <Receivables />}
      {tab === 'claims' && <Claims me={me} />}
    </div>
  );
}

const isFin = (me: Me) => me.roles.includes('finance') || me.roles.includes('admin');
const canInvoice = (me: Me) => isFin(me) || me.roles.includes('operator');

// ---------------------------------------------------------------- invoices

function ToInvoice({ me }: { me: Me }) {
  const plants = useNames('plant');
  const { data, error, loading, reload } = useLoad(() => Promise.all([api.deliveries(), api.invoices()]), []);
  const [sel, setSel] = useState<string[]>([]);
  const [batch, setBatch] = useState('');
  const { busy, run } = useAction();
  const billable = (data?.[0].billable || []).filter((b) => b.goodsIssued);
  const notReady = (data?.[0].billable || []).filter((b) => !b.goodsIssued);
  const recent = (data?.[1] || []).slice(-20).reverse();
  return (
    <div className="space-y-4">
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {data && !billable.length && <Empty icon={<FileText />} title="Nothing to invoice" text="Deliveries appear here once their goods issue is posted." />}
      {billable.length > 0 && canInvoice(me) && (
        <div className="flex text-sm"><span className="text-muted">{plural(billable.length, 'delivery', 'deliveries')} dispatched, not invoiced</span>
          <button type="button" className="ml-auto font-semibold text-accent" onClick={() => setSel(sel.length === billable.length ? [] : billable.map((b) => b.delivery))}>{sel.length === billable.length ? 'Clear' : 'Select all'}</button></div>
      )}
      {billable.map((b) => (
        <Card key={b.delivery} className="flex items-start gap-3">
          {canInvoice(me) && <input type="checkbox" aria-label={`Select delivery ${b.delivery}`} className="mt-1 h-5 w-5" checked={sel.includes(b.delivery)} onChange={() => setSel((s) => (s.includes(b.delivery) ? s.filter((x) => x !== b.delivery) : [...s, b.delivery]))} />}
          <div className="min-w-0 flex-1"><p className="font-semibold"><Named name={b.soldToName} code={b.soldTo} /></p><p className="text-xs text-muted">Delivery {b.delivery} · PO {b.customerPo || '-'} · plant {named(plants[b.plant], b.plant)} · {plural(b.items, 'item')}</p></div>
        </Card>
      ))}
      {notReady.length > 0 && <p className="text-xs text-muted">{plural(notReady.length, 'more delivery', 'more deliveries')} wait for goods issue (Outbound deliveries → Deliveries & goods issue).</p>}
      {recent.length > 0 && (
        <section>
          <h2 className="mb-2 font-bold">Latest invoices</h2>
          {recent.map((i) => (
            <div key={i.billingDoc} className="flex items-center gap-2 border-b border-line py-2 text-sm last:border-0">
              <span className="flex-1"><Named name={i.soldToName} code={i.soldTo} /><span className="block text-2xs text-faint">Invoice {i.billingDoc} · {day(i.billingDate)}{i.irn ? ' · e-invoice IRN ✓' : ''}</span></span>
              <span className="num font-semibold">{inr(i.netValue + i.tax)}</span>
            </div>
          ))}
        </section>
      )}
      {sel.length > 0 && (
        <div className="sticky bottom-20 z-10 flex items-center gap-2 rounded-2xl bg-plum p-3 text-white shadow-pop md:bottom-4">
          <p className="flex-1 text-sm font-semibold">{plural(sel.length, 'delivery', 'deliveries')}</p>
          <Button kind="good" posts busy={busy === 'inv'} onClick={() => void run('inv', () => api.batch('CREATE_BILLING', sel.map((d) => ({ ref: d, deliveries: [d] })), newKey())).then((r) => { if (r?.batch) { setBatch(r.batch.id); setSel([]); } })}>Create {plural(sel.length, 'invoice')}</Button>
        </div>
      )}
      {batch && <BatchSheet id={batch} onClose={() => { setBatch(''); void reload(); }} />}
    </div>
  );
}

// ---------------------------------------------------------------- payments

const BAND = { AUTO_ELIGIBLE: { label: 'Sure match', tone: 'good' as const }, REVIEW: { label: 'Check and approve', tone: 'warn' as const }, INVESTIGATE: { label: 'Needs investigation', tone: 'bad' as const } };
const CASE_STATUS: Record<string, string> = { NEW: 'New', PROPOSED: 'Waiting for approval', APPROVED: 'Approved - post in SAP', POSTED: 'Posted in SAP' };

async function readStatement(file: File) {
  const XLSX = await import('xlsx');
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: false });
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: false });
}

function Payments({ me }: { me: Me }) {
  const { route } = useNav();
  const { data, error, loading, reload, setData } = useLoad(() => api.cases(), []);
  const [open, setOpen] = useState<CashCase | null>(null);
  const filter = route.query.filter || 'todo';
  const fileRef = useRef<HTMLInputElement>(null);
  const { busy, run } = useAction();
  const list = useMemo(() => (data || []).filter((c) => (filter === 'auto' ? c.status === 'NEW' && c.match.band === 'AUTO_ELIGIBLE' : filter === 'proposed' ? c.status === 'PROPOSED'
    : filter === 'late' ? !['POSTED'].includes(c.status) && Date.parse(c.slaDueAt) < Date.now() : filter === 'done' ? c.status === 'POSTED' : c.status !== 'POSTED')), [data, filter]);
  const { go } = useNav();
  const upload = (f: File) => run('up', async () => { const rows = await readStatement(f); const r = await api.uploadReceipts(rows, newKey()); await reload(); return r; },
    (r) => `${plural(r.count, 'payment')} read: ${r.bands.AUTO_ELIGIBLE || 0} sure, ${r.bands.REVIEW || 0} to check, ${r.bands.INVESTIGATE || 0} to investigate.`);
  return (
    <div className="space-y-3">
      {isFin(me) && (
        <Card className="flex flex-wrap items-center gap-3">
          <Banknote className="text-accent" />
          <p className="flex-1 text-sm">Upload the bank statement (Excel / CSV). Each credit is matched to open invoices by reference, payer, amount, UTR and timing.</p>
          <Button kind="primary" icon={<Upload size={16} />} busy={busy === 'up'} onClick={() => fileRef.current?.click()}>Upload statement</Button>
          <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ''; }} />
        </Card>
      )}
      <div className="scroll-thin -mx-4 flex gap-2 overflow-x-auto px-4">
        {[['todo', 'To do'], ['auto', 'Sure matches'], ['proposed', 'Waiting for approval'], ['late', 'Over time'], ['done', 'Posted']].map(([k, l]) => (
          <button key={k} type="button" onClick={() => go('/cash-application', { filter: k })} className={cx('min-h-[36px] shrink-0 rounded-full px-3 text-sm font-medium', filter === k ? 'bg-accent text-white' : 'border border-line bg-panel')}>{l}</button>
        ))}
      </div>
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {data && !list.length && <Empty icon={<CheckCircle2 />} title="Nothing here" text="All payments in this view are handled." />}
      {list.map((c) => {
        const b = BAND[c.match.band as keyof typeof BAND];
        const late = Date.parse(c.slaDueAt) < Date.now() && c.status !== 'POSTED';
        return (
          <Card key={c.id} onClick={() => setOpen(c)}>
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{c.receipt.remitter || 'Unknown payer'}</p>
                <p className="text-xs text-muted">{day(c.receipt.valueDate)} · UTR {c.receipt.utr || '-'} · {c.match.caseLabel}</p>
              </div>
              <p className="num font-bold">{inr(c.amount, true)}</p>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {b && <Badge tone={b.tone}>{b.label} · {c.match.score}</Badge>}
              <Badge tone="muted">{CASE_STATUS[c.status] || c.status}</Badge>
              {c.match.hardBlock && <Badge tone="bad">Possible duplicate</Badge>}
              {late && <Badge tone="bad">Over time</Badge>}
            </div>
          </Card>
        );
      })}
      {open && <CaseSheet c={open} me={me} onClose={() => setOpen(null)} onChanged={(n) => { setData((d) => (d || []).map((x) => (x.id === n.id ? n : x))); setOpen(n); }} />}
    </div>
  );
}

function CaseSheet({ c, me, onClose, onChanged }: { c: CashCase; me: Me; onClose: () => void; onChanged: (c: CashCase) => void }) {
  const [ref, setRef] = useState('');
  const [note, setNote] = useState('');
  const { busy, run } = useAction();
  const act = (action: string, body: Record<string, unknown> = {}) => run(action, () => api.caseAction(c.id, { action, version: c.version, ...body }), 'Saved').then((r) => r && onChanged(r));
  const best = c.match.best;
  const parts = best?.parts || {};
  return (
    <Sheet open onClose={onClose} title={c.receipt.remitter || 'Payment'} subtitle={`${inr(c.amount, true)} · ${day(c.receipt.valueDate)} · ${c.match.caseLabel}`}
      footer={isFin(me) && (
        <div className="space-y-2">
          {['NEW', 'ASSIGNED'].includes(c.status) && !c.match.hardBlock && best && <Button kind="primary" className="w-full" busy={busy === 'propose'} onClick={() => void act('propose')}>Propose this match</Button>}
          {c.status === 'PROPOSED' && (
            <>
              <input className={inputCls} placeholder="Note (needed to send back)" value={note} onChange={(e) => setNote(e.target.value)} />
              <div className="flex gap-2">
                <Button kind="secondary" busy={busy === 'reject'} disabled={note.trim().length < 8} onClick={() => void act('reject', { note })}>Send back</Button>
                <Button kind="good" className="flex-1" busy={busy === 'approve'} onClick={() => void act('approve', { note })}>Approve</Button>
              </div>
            </>
          )}
          {c.status === 'APPROVED' && (
            <div className="flex gap-2">
              <input className={inputCls} placeholder="SAP clearing document (10 digits)" value={ref} onChange={(e) => setRef(e.target.value.replace(/\D/g, '').slice(0, 10))} />
              <Button kind="good" busy={busy === 'posted'} disabled={ref.length !== 10} onClick={() => void act('posted', { reference: ref })}>Posted</Button>
            </div>
          )}
        </div>
      )}>
      <div className="space-y-4">
        {c.match.flags.map((f) => <p key={f.code} className={cx('rounded-xl px-3 py-2 text-sm', f.severity === 'CRITICAL' || f.severity === 'HIGH' ? 'bg-bad/10 text-bad' : 'bg-warn/10 text-warn')}>{f.text}</p>)}
        {best ? (
          <Card>
            <p className="text-sm font-bold">Suggested match ({best.kind === 'ADVICE' ? 'from the remittance advice' : best.kind.toLowerCase()})</p>
            <p className="mt-1 text-sm">Invoices {best.invoices.join(', ')} · {inr(best.invoiceTotal, true)}</p>
            {best.difference !== 0 && <p className={cx('text-sm font-semibold', best.difference > 0 ? 'text-warn' : 'text-accent')}>{best.difference > 0 ? `Paid ${inr(best.difference, true)} less` : `Paid ${inr(-best.difference, true)} more`}</p>}
            <div className="mt-3 grid grid-cols-5 gap-1 text-center text-2xs">
              {[['invoiceRef', 'Invoice ref', 35], ['payer', 'Payer', 20], ['amount', 'Amount', 25], ['utrAdvice', 'UTR / advice', 15], ['timing', 'Timing', 5]].map(([k, l, max]) => (
                <div key={k as string} className="rounded-lg bg-sunken p-1.5"><p className="num text-sm font-bold">{parts[k as string] ?? 0}<span className="text-faint">/{max}</span></p><p className="text-muted">{l}</p></div>
              ))}
            </div>
          </Card>
        ) : <p className="text-sm text-muted">No invoice found for this payment. Check the payer with the bank or the sales team.</p>}
        <div className="text-xs text-muted">
          <p>Narration: {c.receipt.narrative || '-'}</p>
          <p className="mt-2 font-semibold text-ink">History</p>
          {c.history.map((h, i) => <p key={i}>{time(h.at)} · {h.by.split('@')[0]} · {h.what}</p>)}
        </div>
      </div>
    </Sheet>
  );
}

// ---------------------------------------------------------------- receivables

function Receivables() {
  const { route, go } = useNav();
  const { data, error, loading, reload } = useLoad(() => api.receivables(), []);
  const [q, setQ] = useState('');
  const overdueOnly = route.query.filter === 'overdue';
  const rows = (data?.customers || []).filter((c) => (!overdueOnly || c.overdue > 0) && (!q || `${c.customerName} ${c.customer}`.toUpperCase().includes(q.toUpperCase())));
  const total = rows.reduce((a, c) => a + c.open, 0);
  const over = rows.reduce((a, c) => a + c.overdue, 0);
  // the tiles open their basis (invoice by invoice); while a search narrows the list, the tiles are the sum shown below
  const [how, setHow] = useState<'receivable' | 'overdue' | null>(null);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Card className="p-3" onClick={q || overdueOnly ? undefined : () => setHow('receivable')}><p className="text-xs text-muted">Due from customers</p><p className="num text-xl font-bold">{inr(total)}</p>{!q && !overdueOnly && <p className="text-2xs font-semibold text-accent">How is this calculated?</p>}</Card>
        <Card className="p-3" onClick={q ? undefined : () => setHow('overdue')}><p className="text-xs text-muted">Overdue</p><p className="num text-xl font-bold text-bad">{inr(over)}</p>{!q && <p className="text-2xs font-semibold text-accent">How is this calculated?</p>}</Card>
      </div>
      <SearchBox value={q} onChange={setQ} placeholder="Search customer" />
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {rows.map((c) => (
        <Card key={c.customer}>
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1"><p className="truncate font-semibold"><Named name={c.customerName} code={c.customer} /></p><p className="text-xs text-muted">{plural(c.items, 'open invoice')} · oldest due {day(c.oldestDue)}</p></div>
            <div className="text-right"><p className="num font-bold">{inr(c.open)}</p>{c.overdue > 0 && <p className="num text-xs font-semibold text-bad">{inr(c.overdue)} overdue</p>}</div>
            <Button size="sm" onClick={() => go('/reports', { id: 'customer-ledger', customer: c.customer })} title="Statement of account in T format">Ledger</Button>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sunken"><div className="h-full rounded-full bg-bad" style={{ width: `${c.open ? Math.min(100, (c.overdue / c.open) * 100) : 0}%` }} /></div>
        </Card>
      ))}
      {how && <BasisSheet title={how === 'overdue' ? 'Overdue' : 'Due from customers'} deps={[how]} load={() => api.basisOverview(how)} onClose={() => setHow(null)} />}
    </div>
  );
}

// ---------------------------------------------------------------- claims

function Claims({ me }: { me: Me }) {
  const { data, error, loading, reload, setData } = useLoad(() => api.claims(), []);
  const [make, setMake] = useState(false);
  const [open, setOpen] = useState<Claim | null>(null);
  const claims = data?.claims || [];
  const openValue = claims.filter((c) => c.status === 'OPEN').reduce((a, c) => a + c.amount, 0);
  return (
    <div className="space-y-3">
      <Card className="flex flex-wrap items-center gap-3">
        <Receipt className="text-accent" />
        <p className="flex-1 text-sm">Retailer deductions and claims (scheme, rate difference, shortage, damage, listing fees). Open: <b>{inr(openValue)}</b></p>
        {isFin(me) && <Button kind="primary" icon={<Plus size={16} />} onClick={() => setMake(true)}>Record a claim</Button>}
      </Card>
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {data && !claims.length && <Empty icon={<Receipt />} title="No claims" />}
      {claims.map((c) => (
        <Card key={c.id} onClick={() => setOpen(c)}>
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1"><p className="font-semibold">{c.reasonLabel} · <Named name={c.customerName} code={c.customer} /></p><p className="text-xs text-muted">{c.id} · retailer ref {c.customerRef} · {c.evidence.filter((e) => e.provided).length}/{c.evidence.length} evidence</p></div>
            <p className="num font-bold">{inr(c.amount, true)}</p>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge tone={c.status === 'OPEN' ? 'warn' : c.status === 'ACCEPTED' ? 'good' : 'bad'}>{c.status === 'OPEN' ? 'Open' : c.status === 'ACCEPTED' ? `Accepted ${inr(c.acceptedAmount, true)}` : 'Rejected'}</Badge>
            {c.flags.includes('HIGH_VALUE') && <Badge tone="bad">High value</Badge>}
            {c.flags.includes('EXCEEDS_INVOICE') && <Badge tone="bad">More than the invoice</Badge>}
            {c.flags.includes('REF_NOT_OPEN') && <Badge tone="warn">Invoice not open</Badge>}
            {c.flags.includes('AUTO_FROM_GRN') && <Badge tone="info">From GRN{c.chaseBy ? ` · chase by ${day(c.chaseBy)}` : ''}</Badge>}
            {c.flags.includes('CONTESTABLE') && <Badge tone="good">Can be contested</Badge>}
          </div>
        </Card>
      ))}
      {make && data && <ClaimMake reasons={data.reasons} onClose={() => setMake(false)} onDone={() => { setMake(false); void reload(); }} />}
      {open && <ClaimSheet c={open} me={me} onClose={() => setOpen(null)} onChanged={(n) => { setData((d) => (d ? { ...d, claims: d.claims.map((x) => (x.id === n.id ? n : x)) } : d)); setOpen(n); }} />}
    </div>
  );
}

function ClaimMake({ reasons, onClose, onDone }: { reasons: Record<string, { label: string; evidence: string[] }>; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ reason: 'SCHEME', amount: '', customer: [] as string[], customerRef: '', customerPo: '', invoices: '', note: '' });
  const { busy, run } = useAction();
  return (
    <Sheet open onClose={onClose} title="Record a claim"
      footer={<Button kind="primary" className="w-full" busy={busy === 'c'} onClick={() => void run('c', () => api.createClaim({ reason: f.reason, amount: Number(f.amount), customer: f.customer[0], customerRef: f.customerRef, customerPo: f.customerPo, invoices: f.invoices.split(/[,\s]+/).filter(Boolean), note: f.note }, newKey()), 'Claim recorded').then((r) => r && onDone())}>Save claim</Button>}>
      <div className="space-y-3">
        <Field label="Reason"><select className={inputCls} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })}>{Object.entries(reasons).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></Field>
        <Field label="Customer"><ValuePicker field="soldTo" label="Customer" value={f.customer} onChange={(v) => setF({ ...f, customer: v })} multi={false} /></Field>
        <Field label="Amount (₹)"><input type="number" className={inputCls} value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
        <Field label="Retailer debit note / claim reference"><input className={inputCls} value={f.customerRef} onChange={(e) => setF({ ...f, customerRef: e.target.value })} /></Field>
        <Field label="Retailer PO it is about (optional)" hint="For penalties: we check if that PO went on time and in full"><input className={inputCls} value={f.customerPo} onChange={(e) => setF({ ...f, customerPo: e.target.value })} /></Field>
        <Field label="Our invoice numbers (optional)" hint="Separate with commas"><input className={inputCls} value={f.invoices} onChange={(e) => setF({ ...f, invoices: e.target.value })} /></Field>
        <Field label="Note"><input className={inputCls} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
        <p className="text-xs text-muted">Evidence needed: {reasons[f.reason]?.evidence.join(', ')}</p>
      </div>
    </Sheet>
  );
}

function ClaimSheet({ c, me, onClose, onChanged }: { c: Claim; me: Me; onClose: () => void; onChanged: (c: Claim) => void }) {
  const [note, setNote] = useState('');
  const [amt, setAmt] = useState(String(c.amount));
  const { busy, run } = useAction();
  const act = (body: Record<string, unknown>, ok = 'Saved') => run(String(body.action), () => api.claimAction(c.id, { version: c.version, ...body }), ok).then((r) => r && onChanged(r));
  const allEvidence = c.evidence.every((e) => e.provided);
  return (
    <Sheet open onClose={onClose} title={`${c.reasonLabel} · ${inr(c.amount, true)}`} subtitle={`${c.id} · ${named(c.customerName, c.customer)} · ref ${c.customerRef}`}
      footer={isFin(me) && c.status === 'OPEN' && (
        <div className="space-y-2">
          <div className="flex gap-2"><input className={inputCls} placeholder="Decision note (needed)" value={note} onChange={(e) => setNote(e.target.value)} />
            <input type="number" aria-label="Accepted amount" className={cx(inputCls, 'w-32')} value={amt} onChange={(e) => setAmt(e.target.value)} /></div>
          <div className="flex gap-2">
            <Button kind="danger" busy={busy === 'reject'} disabled={note.trim().length < 8} onClick={() => void act({ action: 'reject', note }, 'Claim rejected')}>Reject</Button>
            <Button kind="good" className="flex-1" busy={busy === 'accept'} disabled={note.trim().length < 8 || !allEvidence} onClick={() => void act({ action: 'accept', note, acceptedAmount: Number(amt) }, 'Accepted - raise the credit note in SAP')}>Accept</Button>
          </div>
          {!allEvidence && <p className="text-center text-xs text-muted">Tick all evidence to accept.</p>}
        </div>
      )}>
      <div className="space-y-3">
        <p className="text-sm font-bold">Evidence</p>
        {c.evidence.map((e) => (
          <label key={e.name} className="flex min-h-[44px] items-center gap-3 border-b border-line text-sm">
            <input type="checkbox" className="h-5 w-5" checked={e.provided} disabled={!isFin(me) || c.status !== 'OPEN'} onChange={(x) => void act({ action: 'evidence', name: e.name, provided: x.target.checked })} />{e.name}
          </label>
        ))}
        {c.contest && <p className="rounded-xl bg-good/10 px-3 py-2 text-sm font-semibold text-good">{c.contest}</p>}
        {c.customerPo && <p className="text-sm">Retailer PO: {c.customerPo}</p>}
        {c.invoices.length > 0 && <p className="text-sm">Invoices: {c.invoices.join(', ')}</p>}
        {c.note && <p className="text-sm text-muted">{c.note}</p>}
      </div>
    </Sheet>
  );
}
