'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ClipboardList, Hourglass, Lock, Search } from 'lucide-react';
import { fetchServicePoLog, type ServicePoLogRow } from '../../lib/paymentTrackingApi';
import { usePaymentTrackingAuth } from '../../context/PaymentTrackingAuthContext';
import { hasRole } from '../../lib/hubAccessApi';
import { PoDraftButton, usePoDraft } from '../../components/PoDraft';
import { Banner, Card, Chip, EmptyState, Input, LoadingBlock, PageHeader, Segmented, TableWrap } from '../../components/ui';

type StateFilter = 'all' | 'R' | 'U';

const stripZeros = (v: string) => v.replace(/^0+(?=\d)/, '');
const formatValue = (v: string, cur: string) => {
  const n = Number(v);
  if (!v || Number.isNaN(n)) return '—';
  return `${cur} ${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`.trim();
};
const formatDate = (d: string, t: string) => {
  if (!d) return '—';
  const [y, m, day] = d.split('-');
  return `${day}-${m}-${y}${t ? ` ${t.slice(0, 5)}` : ''}`;
};

/** Created POs — every PO the Service PO bulk upload has created, from the log table SAP keeps
 * (ZSrvPOLogSet), with each PO's live Released / Unreleased state and its draft copy. Finance-only,
 * like the upload screen it complements. */
export default function CreatedPos() {
  const { email, role, roleLoading } = usePaymentTrackingAuth();
  const [rows, setRows] = useState<ServicePoLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stateFilter, setStateFilter] = useState<StateFilter>('all');
  const [search, setSearch] = useState('');
  const draft = usePoDraft();

  useEffect(() => {
    if (roleLoading) return;
    if (!hasRole(role, 'Finance') || !email) { setLoading(false); return; }
    setLoading(true);
    setError(null);
    fetchServicePoLog(email)
      .then(setRows)
      .catch((err) => setError(
        err?.response?.data?.error?.message?.value
        || (err instanceof Error ? err.message : 'Could not load the created POs.')
      ))
      .finally(() => setLoading(false));
  }, [email, role, roleLoading]);

  const released = useMemo(() => rows.filter((r) => r.releaseState === 'R').length, [rows]);
  const unreleased = rows.length - released;

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (stateFilter !== 'all' && r.releaseState !== stateFilter) return false;
      if (!q) return true;
      return `${r.poNumber} ${r.vendor} ${r.vendorName} ${r.fileName} ${r.createdBy}`.toLowerCase().includes(q);
    });
  }, [rows, stateFilter, search]);

  if (roleLoading) return <LoadingBlock />;

  if (!hasRole(role, 'Finance')) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-20">
        <Lock size={22} className="text-inkSoft" />
        <p className="text-sm text-inkSoft">Created POs is only available to Finance.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <PageHeader
        eyebrow="Finance · Service PO Bulk Upload"
        title="Created POs"
        subtitle="Every PO created through this app, with its current release state and a draft copy."
        icon={ClipboardList}
      />

      {draft.error && <Banner type="error" onClose={draft.clearError}>{draft.error}</Banner>}

      {loading ? (
        <Card ledger><LoadingBlock label="Loading created POs…" /></Card>
      ) : error ? (
        <Banner type="error">{error}</Banner>
      ) : (
        <Card ledger>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Segmented<StateFilter>
              value={stateFilter}
              onChange={setStateFilter}
              options={[
                { value: 'all', label: 'All', count: rows.length },
                { value: 'R', label: 'Released', count: released },
                { value: 'U', label: 'Unreleased', count: unreleased },
              ]}
            />
            <div className="relative min-w-[200px] flex-1 basis-[240px]">
              <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-inkFaint" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search PO, vendor, file…" className="pl-7" />
            </div>
          </div>

          {shown.length === 0 ? (
            <EmptyState icon={ClipboardList} title={rows.length === 0 ? 'No POs created yet' : 'No POs match'} hint={rows.length === 0 ? 'POs created through the bulk upload will appear here.' : 'Try a different state or search.'} />
          ) : (
            <TableWrap maxHeight="65vh">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>PO</th><th>Company</th><th>Vendor</th><th>Vendor Name</th>
                    <th className="text-center">Items</th><th className="text-right">Value</th>
                    <th>Created</th><th>Created By</th><th>File</th><th>State</th><th />
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={r.poNumber}>
                      <td className="code font-bold">{r.poNumber}</td>
                      <td>{r.companyCode || '—'}</td>
                      <td className="code">{stripZeros(r.vendor) || '—'}</td>
                      <td>{r.vendorName || '—'}</td>
                      <td className="num text-center">{r.itemCount || '—'}</td>
                      <td className="num text-right">{formatValue(r.totalValue, r.currency)}</td>
                      <td className="num whitespace-nowrap">{formatDate(r.createdOn, r.createdAt)}</td>
                      <td>{r.createdBy || '—'}</td>
                      <td className="max-w-[200px] truncate" title={r.fileName}>{r.fileName || '—'}</td>
                      <td>
                        {r.releaseState === 'R'
                          ? <Chip tone="green" icon={CheckCircle2}>{r.releaseText || 'Released'}</Chip>
                          : <Chip tone="amber" icon={Hourglass}>{r.releaseText || 'Unreleased'}</Chip>}
                      </td>
                      <td><PoDraftButton ebeln={r.poNumber} loading={draft.loadingPo === r.poNumber} onOpen={draft.openDraft} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>
      )}
      {draft.draftModal}
    </div>
  );
}
