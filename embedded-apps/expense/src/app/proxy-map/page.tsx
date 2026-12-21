'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Info, Plus, Power, PowerOff, RefreshCw, Search, ShieldAlert, UserCog } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useClaim } from '../../context/ClaimContext';
import { ProxyMapRow } from '../../types';
import { Banner, Button, Card, Chip, cx, EmptyState, Field, Input, LoadingBlock, Modal, PageHeader, Select } from '../../components/ui';

// EDSK9B0F78 - admin maintenance for ProxyMapSet (who may raise a claim for whom, ZEXP_PROXY_MAP).
// Companion of the claimer-side Proxy Claim feature (EDSK9B0F6Y, see ClaimContext/create page).
// Same admin-only access and Aenam mechanism as /internal-order, /cc-area, /mob-cap, /doa-chain -
// but no inline-edit grid: ProxyPernr/BenefPernr are the key (locked once created), so maintenance
// here is add-a-pair plus deactivate/reactivate, each applied to SAP immediately (not staged).

const STATUS_OPTIONS = [
  { value: 'All', label: 'All' },
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' },
];

const padPernr = (v: string) => v.replace(/\D/g, '').padStart(8, '0');

export default function ProxyMapPage() {
  const router = useRouter();
  const { currentUser } = useAuth();
  const { fetchProxyMap, createProxyMapRow, updateProxyMapRow } = useClaim();

  const [proxyFilter, setProxyFilter] = useState('');
  const [benefFilter, setBenefFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchText, setSearchText] = useState('');

  const [rows, setRows] = useState<ProxyMapRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const [addProxyPernr, setAddProxyPernr] = useState('');
  const [addBenefPernr, setAddBenefPernr] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const [rowBusyKey, setRowBusyKey] = useState<string | null>(null);
  const [rowErrorByKey, setRowErrorByKey] = useState<Record<string, string>>({});
  const [confirmDeactivate, setConfirmDeactivate] = useState<ProxyMapRow | null>(null);

  if (!currentUser?.isAdmin) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Access restricted"
        hint="This page is only available to admins listed in SAP's ZEXP_ADMIN variable."
      />
    );
  }

  const adminPernr = currentUser.employeeId;
  const rowKey = (r: { ProxyPernr: string; BenefPernr: string }) => `${r.ProxyPernr}|${r.BenefPernr}`;

  const handleLoad = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const loadedRows = await fetchProxyMap(adminPernr, {
        proxyPernr: proxyFilter.trim() || undefined,
        benefPernr: benefFilter.trim() || undefined,
        active: statusFilter === 'Active' ? true : statusFilter === 'Inactive' ? false : undefined,
      });
      setRows(loadedRows.map((r) => ({ ...r, Active: !!r.Active })));
      setLoaded(true);
    } catch (err: any) {
      // Shown verbatim - the backend's own business-error table (e.g. "Not authorised to maintain
      // proxy mappings") should reach the admin unmodified.
      setLoadError(err?.message || 'Failed to fetch proxy mappings');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    setAddError(null);
    const proxy = addProxyPernr.trim();
    const benef = addBenefPernr.trim();
    if (!proxy) { setAddError('Proxy employee (PERNR) is mandatory'); return; }
    if (!benef) { setAddError('Beneficiary employee (PERNR) is mandatory'); return; }
    if (padPernr(proxy) === padPernr(benef)) { setAddError('Proxy and beneficiary cannot be the same employee'); return; }

    setAdding(true);
    try {
      await createProxyMapRow({ ProxyPernr: proxy, BenefPernr: benef, Active: true }, adminPernr);
      // Several beneficiaries for the same proxy in sequence - keep Proxy PERNR, clear Beneficiary.
      setAddBenefPernr('');
      await handleLoad();
    } catch (err: any) {
      // Shown verbatim - e.g. "This proxy / beneficiary mapping already exists - change it with an
      // update", "Proxy employee <pernr> is not an active employee", etc.
      setAddError(err?.message || 'Failed to add proxy mapping');
    } finally {
      setAdding(false);
    }
  };

  const applyToggle = async (row: ProxyMapRow, nextActive: boolean) => {
    const key = rowKey(row);
    setRowBusyKey(key);
    setRowErrorByKey((prev) => { const next = { ...prev }; delete next[key]; return next; });
    try {
      await updateProxyMapRow({ ...row, Active: nextActive }, adminPernr);
      await handleLoad();
    } catch (err: any) {
      setRowErrorByKey((prev) => ({ ...prev, [key]: err?.message || 'Failed to update proxy mapping' }));
    } finally {
      setRowBusyKey(null);
    }
  };

  const handleToggle = (row: ProxyMapRow) => {
    if (row.Active) {
      // Deactivating removes this person's ability to claim for the beneficiary immediately -
      // confirm first, same as the doc's required wording.
      setConfirmDeactivate(row);
    } else {
      applyToggle(row, true);
    }
  };

  const confirmDeactivateNow = () => {
    if (!confirmDeactivate) return;
    const row = confirmDeactivate;
    setConfirmDeactivate(null);
    applyToggle(row, false);
  };

  const visibleRows = useMemo(() => {
    let list = rows;
    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();
      list = list.filter((r) =>
        r.ProxyPernr.toLowerCase().includes(q) ||
        r.BenefPernr.toLowerCase().includes(q) ||
        (r.ProxyName || '').toLowerCase().includes(q) ||
        (r.BenefName || '').toLowerCase().includes(q)
      );
    }
    return [...list].sort((a, b) => a.ProxyPernr.localeCompare(b.ProxyPernr) || a.BenefPernr.localeCompare(b.BenefPernr));
  }, [rows, searchText]);

  return (
    <div>
      <button
        type="button"
        onClick={() => router.push('/admin/')}
        className="mb-2 flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
      >
        <ArrowLeft size={14} /> Back to Admin
      </button>

      <PageHeader
        eyebrow="Admin"
        title="Proxy Claim Mapping"
        subtitle="Maintain who may raise an expense claim on behalf of whom. Anyone listed here can raise claims for the beneficiary that go straight to Finance - keep this group small."
        icon={UserCog}
      />

      <Card className="my-3">
        <div className="flex flex-col items-start gap-3 sm:flex-row">
          <Field label="Proxy PERNR" hint="Blank = all" className="w-full sm:flex-1">
            <Input
              value={proxyFilter}
              onChange={(e) => setProxyFilter(e.target.value.replace(/\D/g, ''))}
              placeholder="e.g. 90000367"
              onKeyDown={(e) => { if (e.key === 'Enter') handleLoad(); }}
            />
          </Field>
          <Field label="Beneficiary PERNR" hint="Blank = all" className="w-full sm:flex-1">
            <Input
              value={benefFilter}
              onChange={(e) => setBenefFilter(e.target.value.replace(/\D/g, ''))}
              placeholder="e.g. 90000368"
              onKeyDown={(e) => { if (e.key === 'Enter') handleLoad(); }}
            />
          </Field>
          <Field label="Status" className="w-full sm:w-40">
            <Select value={statusFilter} onChange={setStatusFilter} options={STATUS_OPTIONS} />
          </Field>
          <Field label=" " className="w-full shrink-0 sm:w-40">
            <Button variant="primary" icon={RefreshCw} loading={loading} onClick={handleLoad} className="w-full">
              Load
            </Button>
          </Field>
        </div>

        <div className="mt-3">
          <Field label="Search" hint="Filters whatever's already loaded - PERNR or name, proxy or beneficiary">
            <div className="relative">
              <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-inkFaint" />
              <Input value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="Search loaded rows…" className="pl-8" />
            </div>
          </Field>
        </div>
      </Card>

      <Card className="mb-3">
        <h2 className="mb-2 text-sm font-bold text-ink">Add mapping</h2>
        <div className="flex flex-col items-start gap-3 sm:flex-row">
          <Field label="Proxy PERNR" required className="w-full sm:flex-1">
            <Input
              value={addProxyPernr}
              onChange={(e) => { setAddProxyPernr(e.target.value.replace(/\D/g, '')); setAddError(null); }}
              placeholder="e.g. 90000367"
              maxLength={8}
            />
          </Field>
          <Field label="Beneficiary PERNR" required className="w-full sm:flex-1">
            <Input
              value={addBenefPernr}
              onChange={(e) => { setAddBenefPernr(e.target.value.replace(/\D/g, '')); setAddError(null); }}
              placeholder="e.g. 90000368"
              maxLength={8}
            />
          </Field>
          <Field label=" " className="w-full shrink-0 sm:w-40">
            <Button variant="primary" icon={Plus} loading={adding} onClick={handleAdd} className="w-full">
              Add
            </Button>
          </Field>
        </div>
        {addError && <div className="mt-2"><Banner type="error" onClose={() => setAddError(null)}>{addError}</Banner></div>}
        <p className="mt-2 text-2xs text-inkFaint">Add several beneficiaries for the same proxy by adding one pair at a time - the Proxy PERNR stays filled in after each add.</p>
      </Card>

      {loadError && <Banner type="error" onClose={() => setLoadError(null)}>{loadError}</Banner>}

      {loading && <LoadingBlock label="Loading proxy mappings…" />}

      {!loading && loaded && rows.length === 0 && (
        <EmptyState title="No mappings found" hint="Add a mapping above, or confirm these filters have data in SAP." />
      )}

      {!loading && loaded && rows.length > 0 && (
        visibleRows.length === 0 ? (
          <EmptyState title="No rows match" hint="Try clearing Search." />
        ) : (
          <>
            {/* Desktop/tablet grid */}
            <div className="hidden card !overflow-hidden !p-0 md:block">
              <div className="max-h-[65vh] overflow-y-auto">
                <table className="w-full table-fixed border-separate [border-spacing:0] text-2xs">
                  <thead>
                    <tr className="text-left">
                      <th className="sticky top-0 z-10 w-[26%] border-b border-border bg-appBg p-1.5">Proxy</th>
                      <th className="sticky top-0 z-10 w-[26%] border-b border-border bg-appBg p-1.5">Beneficiary</th>
                      <th className="sticky top-0 z-10 w-[12%] border-b border-border bg-appBg p-1.5">Active</th>
                      <th className="sticky top-0 z-10 w-[18%] border-b border-border bg-appBg p-1.5">Last changed</th>
                      <th className="sticky top-0 z-10 w-[18%] border-b border-border bg-appBg p-1.5">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRows.map((row) => {
                      const key = rowKey(row);
                      return (
                        <tr key={key} className="border-b border-line">
                          <td className="p-1.5 align-top">
                            <p className="font-semibold text-ink">{row.ProxyPernr}</p>
                            <p className="text-inkFaint">{row.ProxyName || '—'}</p>
                          </td>
                          <td className="p-1.5 align-top">
                            <p className="font-semibold text-ink">{row.BenefPernr}</p>
                            <p className="text-inkFaint">{row.BenefName || '—'}</p>
                          </td>
                          <td className="p-1.5 align-top">
                            <Chip tone={row.Active ? 'green' : 'neutral'}>{row.Active ? 'Active' : 'Inactive'}</Chip>
                          </td>
                          <td className="p-1.5 align-top text-inkFaint" title={row.Aenam ? `${row.Aenam} · ${row.Aedat || ''}` : 'No audit yet'}>
                            {row.Aenam ? <span className="flex items-center gap-1"><Info size={13} /> {row.Aenam}{row.Aedat ? ` · ${row.Aedat}` : ''}</span> : '—'}
                          </td>
                          <td className="p-1.5 align-top">
                            <Button
                              size="sm"
                              variant="secondary"
                              icon={row.Active ? PowerOff : Power}
                              loading={rowBusyKey === key}
                              onClick={() => handleToggle(row)}
                            >
                              {row.Active ? 'Deactivate' : 'Reactivate'}
                            </Button>
                            {rowErrorByKey[key] && <p className="mt-1 font-semibold text-red">{rowErrorByKey[key]}</p>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile cards */}
            <div className="flex flex-col gap-2 md:hidden">
              {visibleRows.map((row) => {
                const key = rowKey(row);
                return (
                  <div key={key} className={cx('card p-3')}>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-2xs font-bold text-inkSoft">Proxy</p>
                        <p className="text-sm font-semibold text-ink">{row.ProxyPernr}</p>
                        <p className="text-xs text-inkFaint">{row.ProxyName || '—'}</p>
                      </div>
                      <div>
                        <p className="text-2xs font-bold text-inkSoft">Beneficiary</p>
                        <p className="text-sm font-semibold text-ink">{row.BenefPernr}</p>
                        <p className="text-xs text-inkFaint">{row.BenefName || '—'}</p>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <Chip tone={row.Active ? 'green' : 'neutral'}>{row.Active ? 'Active' : 'Inactive'}</Chip>
                      {row.Aenam && <p className="text-2xs text-inkFaint">Last updated by {row.Aenam}{row.Aedat ? ` · ${row.Aedat}` : ''}</p>}
                    </div>
                    <div className="mt-3 border-t border-line pt-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={row.Active ? PowerOff : Power}
                        loading={rowBusyKey === key}
                        onClick={() => handleToggle(row)}
                        className="w-full"
                      >
                        {row.Active ? 'Deactivate' : 'Reactivate'}
                      </Button>
                      {rowErrorByKey[key] && <p className="mt-1 text-2xs font-semibold text-red">{rowErrorByKey[key]}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )
      )}

      <Modal
        open={!!confirmDeactivate}
        title="Deactivate mapping?"
        onClose={() => setConfirmDeactivate(null)}
        footer={<>
          <Button variant="secondary" onClick={() => setConfirmDeactivate(null)}>Cancel</Button>
          <Button variant="danger" onClick={confirmDeactivateNow}>Deactivate</Button>
        </>}
      >
        {confirmDeactivate && (
          <p className="text-sm text-inkSoft">
            <span className="font-semibold text-ink">{confirmDeactivate.ProxyName || confirmDeactivate.ProxyPernr}</span> will no longer be able to claim for{' '}
            <span className="font-semibold text-ink">{confirmDeactivate.BenefName || confirmDeactivate.BenefPernr}</span>.
          </p>
        )}
      </Modal>
    </div>
  );
}
