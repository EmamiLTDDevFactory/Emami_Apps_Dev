'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ChevronLeft, ChevronRight, Download, Info, Plus, Power, PowerOff, RefreshCw, Save, Search, ShieldAlert, Upload, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useClaim } from '../../context/ClaimContext';
import { OrderRow } from '../../types';
import { Banner, Button, Card, Checkbox, cx, EmptyState, Field, Input, LoadingBlock, PageHeader } from '../../components/ui';

// SM30-style flat maintenance grid for OrderSet (TR EDSK9B0EYU), same pattern as /cc-area,
// /mob-cap and /doa-chain. One row = one (expense head, cost centre) pair's internal order. At FI
// posting, an active row for the claim's expense head and cost centre puts that order on the
// expense line; otherwise the old rule runs. The claim screens themselves need no change.

type GridRow = OrderRow & {
  _cid: string;
  _isNew: boolean;
  _dirty: boolean;
  _rowError: string | null;
  _saving: boolean;
};

const PAGE_SIZE = 20;

const newCid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `cid-${Math.random().toString(36).slice(2)}-${Date.now()}`);

const blankRow = (setname: string, kostl: string): GridRow => ({
  Setname: setname || '',
  Kostl: kostl || '',
  Aufnr: '',
  Active: true,
  _cid: newCid(),
  _isNew: true,
  _dirty: false,
  _rowError: null,
  _saving: false,
});

function validateRow(row: GridRow): string | null {
  if (!row.Setname.trim()) return 'Expense head (set name) is mandatory';
  if (!row.Kostl.trim()) return 'Cost centre is mandatory';
  if (!row.Aufnr.trim()) return 'Internal order is mandatory';
  return null;
}

export default function InternalOrderPage() {
  const router = useRouter();
  const { currentUser } = useAuth();
  const { fetchOrders, createOrderRow, updateOrderRow } = useClaim();

  const [setnameFilter, setSetnameFilter] = useState('');
  const [kostlFilter, setKostlFilter] = useState('');
  const [aufnrFilter, setAufnrFilter] = useState('');
  const [searchText, setSearchText] = useState('');
  const [showInactive, setShowInactive] = useState(false);

  const [rows, setRows] = useState<GridRow[]>([]);
  const originalsRef = useRef<Record<string, OrderRow>>({});
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savingAll, setSavingAll] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [page, setPage] = useState(1);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [saveSummary, setSaveSummary] = useState<{ saved: number; failed: number } | null>(null);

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

  const handleLoad = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const loadedRows = await fetchOrders({
        setname: setnameFilter.trim() || undefined,
        kostl: kostlFilter.trim() || undefined,
        aufnr: aufnrFilter.trim() || undefined,
      });
      // Active must always be an explicit boolean on save, never missing - coerce right on load.
      const gridRows: GridRow[] = loadedRows.map((r) => ({
        ...r,
        Active: !!r.Active,
        _cid: newCid(),
        _isNew: false,
        _dirty: false,
        _rowError: null,
        _saving: false,
      }));
      originalsRef.current = Object.fromEntries(gridRows.map((r) => [r._cid, { ...r }]));
      setRows(gridRows);
      setLoaded(true);
      setPage(1);
    } catch (err: any) {
      // Shown verbatim - the backend's own business-error table (e.g. "Set X does not exist",
      // "Cost centre X does not exist", "Internal order X does not exist") should reach the admin
      // unmodified.
      setLoadError(err?.message || 'Failed to fetch internal orders');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const updateField = (cid: string, patch: Partial<OrderRow>) => {
    setRows((prev) => prev.map((r) => (r._cid === cid ? { ...r, ...patch, _dirty: r._isNew ? r._dirty : true, _rowError: null } : r)));
  };

  const handleAddRow = () => {
    setRows((prev) => [...prev, blankRow(setnameFilter, kostlFilter)]);
  };

  // Blank workbook with just the header row Import CSV/Excel actually reads - fill it in a normal
  // spreadsheet app and re-upload, same pattern as the Cost Centre Area / DOA Chain screens.
  const handleDownloadTemplate = async () => {
    const XLSX = await import('xlsx');
    const headers = ['Expense Head', 'Cost Centre', 'Internal Order'];
    const sheet = XLSX.utils.aoa_to_sheet([headers]);
    sheet['!cols'] = headers.map(() => ({ wch: 18 }));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, 'Internal Order');
    XLSX.writeFile(workbook, 'internal_order_import_template.xlsx');
  };

  const handleImportFile = async (file: File) => {
    setImportError(null);
    try {
      const XLSX = await import('xlsx');
      const buf = await file.arrayBuffer();
      const workbook = XLSX.read(buf, { type: 'array' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const parsed: any[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });
      if (parsed.length === 0) { setImportError('No rows found in the file.'); return; }

      const imported: GridRow[] = parsed.map((line) => {
        const setname = String(line['Expense Head'] || line['Setname'] || '').trim().toUpperCase();
        const kostl = String(line['Cost Centre'] || line['Kostl'] || '').trim().toUpperCase();
        const aufnr = String(line['Internal Order'] || line['Aufnr'] || '').trim();
        const row = blankRow(setname, kostl);
        return { ...row, Aufnr: aufnr };
      });
      setRows((prev) => [...prev, ...imported]);
      setLoaded(true);
    } catch (err: any) {
      setImportError(err?.message || 'Could not read this file.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // No real delete - Deactivate/Reactivate just flips Active, staged locally and included in the
  // next Save, not an immediate API call (same pattern as CcAreaSet/MobCapSet/DoaChainSet).
  const handleToggleActive = (cid: string) => {
    setRows((prev) => prev.map((r) => (r._cid === cid ? { ...r, Active: !r.Active, _dirty: r._isNew ? r._dirty : true } : r)));
  };

  const handleDiscardAll = () => {
    setRows((prev) => prev
      .filter((r) => !r._isNew)
      .map((r) => {
        if (!r._dirty) return r;
        const original = originalsRef.current[r._cid];
        return original ? { ...original, _cid: r._cid, _isNew: false, _dirty: false, _rowError: null, _saving: false } : r;
      }));
  };

  const handleSaveAll = async () => {
    const toSave = rows.filter((r) => r._isNew || r._dirty);
    if (toSave.length === 0) return;

    // Validate every row being saved first - no network call at all if anything fails locally.
    const errorByCid = new Map(toSave.map((r) => [r._cid, validateRow(r)]));
    const hasError = Array.from(errorByCid.values()).some(Boolean);
    setRows((prev) => prev.map((r) => (errorByCid.has(r._cid) ? { ...r, _rowError: errorByCid.get(r._cid) || null } : r)));
    if (hasError) return;

    setSaveSummary(null);
    setSavingAll(true);
    let failed = 0;
    for (const row of toSave) {
      setRows((prev) => prev.map((r) => (r._cid === row._cid ? { ...r, _saving: true } : r)));
      try {
        // Audit fields are backend-set and read-only - never sent on create/update. Aenam is the
        // one exception (handled by createOrderRow/updateOrderRow themselves).
        const { _cid, _isNew, _dirty, _rowError, _saving, Ernam, Erdat, Erzet, Aedat, Aezet, ...plain } = row;
        const saved = row._isNew
          ? await createOrderRow(plain, adminPernr)
          : await updateOrderRow(plain, adminPernr);
        setRows((prev) => prev.map((r) => (r._cid === row._cid ? {
          ...r,
          ...(saved as OrderRow),
          _isNew: false,
          _dirty: false,
          _rowError: null,
          _saving: false,
        } : r)));
      } catch (err: any) {
        // Shown verbatim - the backend's own business-error table (e.g. "This set / cost centre
        // is already maintained - change it with an update") should reach the admin unmodified.
        failed += 1;
        setRows((prev) => prev.map((r) => (r._cid === row._cid ? { ...r, _rowError: err?.message || 'Failed to save row', _saving: false } : r)));
      }
    }
    setSavingAll(false);
    setSaveSummary({ saved: toSave.length - failed, failed });
    // Only re-fetch (which replaces the whole grid with what's really in SAP) when everything in
    // this batch actually saved - a failed row was never persisted, so an unconditional reload
    // here would silently wipe it (and its error message) off the grid before the admin ever saw
    // it. On any failure, leave the grid as-is so the failed row - and its error - stays visible.
    if (failed === 0) await handleLoad();
  };

  const dirtyCount = useMemo(() => rows.filter((r) => r._isNew || r._dirty).length, [rows]);

  const visibleRows = useMemo(() => {
    let list = rows;
    // A row you just unticked Active on (but haven't saved yet) must stay visible - otherwise
    // unticking it instantly hides it before Save even runs, which looks like the click did
    // nothing. It only actually drops out of the default view once a reload confirms it's saved.
    if (!showInactive) list = list.filter((r) => r.Active || r._isNew || r._dirty);
    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();
      list = list.filter((r) => r.Setname.toLowerCase().includes(q) || r.Kostl.toLowerCase().includes(q) || r.Aufnr.toLowerCase().includes(q));
    }
    return [...list].sort((a, b) => a.Setname.localeCompare(b.Setname) || a.Kostl.localeCompare(b.Kostl));
  }, [rows, showInactive, searchText]);

  // Unsaved/new rows always render in full on every page, regardless of which page you're on -
  // only already-saved, untouched rows get paginated.
  const unsavedRows = useMemo(() => visibleRows.filter((r) => r._isNew || r._dirty), [visibleRows]);
  const savedRows = useMemo(() => visibleRows.filter((r) => !(r._isNew || r._dirty)), [visibleRows]);
  const totalPages = Math.max(1, Math.ceil(savedRows.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedSavedRows = useMemo(
    () => savedRows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [savedRows, currentPage]
  );
  const pagedRows = useMemo(() => [...unsavedRows, ...pagedSavedRows], [unsavedRows, pagedSavedRows]);

  const resetPageOnChange = `${showInactive}|${searchText}|${rows.length}`;
  React.useEffect(() => { setPage(1); }, [resetPageOnChange]);

  const cellInputClass = 'input !h-7 !w-full !min-w-0 !py-0.5 !px-1 text-2xs';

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
        title="Internal Order Maintenance"
        subtitle="Map each expense head and cost centre to an internal order - an active row puts that order on the FI expense line at posting; otherwise the old rule runs."
        icon={ShieldAlert}
      />

      <Banner type="info">
        There's no value help for set names yet - type the expense head exactly as SAP expects (e.g. EMA_RD); it's validated on save, not as you type.
      </Banner>

      <Card className="my-3">
        {/* Every field below shares the same label+input top line regardless of whether it also
            has a hint line under it (the 3 filters do, Load doesn't) - items-start keeps both
            aligned on that shared top line instead of Load drifting to the bottom of the
            tallest cell. Same pattern as the DOA Chain / Mobile Expense Cap screens' Load row. */}
        <div className="flex flex-col items-start gap-3 sm:flex-row">
          <Field label="Expense Head (Set Name)" hint="Blank = all" className="w-full sm:flex-1">
            <Input
              value={setnameFilter}
              onChange={(e) => setSetnameFilter(e.target.value.toUpperCase())}
              placeholder="e.g. EMA_RD"
              onKeyDown={(e) => { if (e.key === 'Enter') handleLoad(); }}
            />
          </Field>
          <Field label="Cost Centre" hint="Blank = all" className="w-full sm:flex-1">
            <Input
              value={kostlFilter}
              onChange={(e) => setKostlFilter(e.target.value.toUpperCase())}
              placeholder="e.g. CPD158001"
              onKeyDown={(e) => { if (e.key === 'Enter') handleLoad(); }}
            />
          </Field>
          <Field label="Internal Order" hint="Blank = all" className="w-full sm:flex-1">
            <Input
              value={aufnrFilter}
              onChange={(e) => setAufnrFilter(e.target.value)}
              placeholder="e.g. 200088240"
              onKeyDown={(e) => { if (e.key === 'Enter') handleLoad(); }}
            />
          </Field>
          <Field label=" " className="w-full shrink-0 sm:w-40">
            <Button variant="primary" icon={RefreshCw} loading={loading} onClick={handleLoad} className="w-full">
              Load
            </Button>
          </Field>
        </div>

        <div className="mt-3">
          <Field label="Search" hint="Filters whatever's already loaded - expense head, cost centre or order">
            <div className="relative">
              <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-inkFaint" />
              <Input value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="Search loaded rows…" className="pl-8" />
            </div>
          </Field>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-4">
          <Checkbox checked={showInactive} onChange={setShowInactive} label="Show inactive rows" />
          <input ref={fileInputRef} type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImportFile(f); }} />
          <Button variant="secondary" size="sm" icon={Download} onClick={handleDownloadTemplate}>
            Download Template
          </Button>
          <Button variant="secondary" size="sm" icon={Upload} onClick={() => fileInputRef.current?.click()}>
            Import CSV/Excel
          </Button>
        </div>
        {importError && <div className="mt-2"><Banner type="error" onClose={() => setImportError(null)}>{importError}</Banner></div>}
        <p className="mt-2 text-2xs text-inkFaint">
          Import columns: Expense Head, Cost Centre, Internal Order. Imported rows land in the grid for review — nothing is sent to SAP until you click Save.
        </p>
      </Card>

      {loadError && <Banner type="error" onClose={() => setLoadError(null)}>{loadError}</Banner>}

      {saveSummary && (
        <Banner type={saveSummary.failed > 0 ? 'error' : 'success'} onClose={() => setSaveSummary(null)}>
          {saveSummary.failed > 0
            ? `${saveSummary.saved} saved, ${saveSummary.failed} failed — see the row${saveSummary.failed === 1 ? '' : 's'} highlighted below.`
            : `${saveSummary.saved} row${saveSummary.saved === 1 ? '' : 's'} saved.`}
        </Banner>
      )}

      {loading && <LoadingBlock label="Loading internal orders…" />}

      {!loading && loaded && rows.length === 0 && (
        <EmptyState title="No rows loaded" hint="Add a row below, or confirm these filters have data in SAP." />
      )}

      {!loading && loaded && (
        <>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" icon={Plus} onClick={handleAddRow}>Add row</Button>
            </div>
            <div className="flex items-center gap-2">
              {dirtyCount > 0 && <span className="text-xs font-semibold text-amber">{dirtyCount} unsaved change{dirtyCount === 1 ? '' : 's'}</span>}
              <Button variant="secondary" size="sm" icon={X} onClick={handleDiscardAll} disabled={dirtyCount === 0}>Discard</Button>
              <Button variant="primary" size="sm" icon={Save} loading={savingAll} onClick={handleSaveAll} disabled={dirtyCount === 0}>Save all</Button>
            </div>
          </div>

          {visibleRows.length === 0 ? (
            <EmptyState title="No rows match" hint="Try clearing Search or ticking Show inactive rows." />
          ) : (
          <>
          {/* Desktop/tablet: the full inline-edit grid. Below md, a dense multi-column table can't
              reflow without either shrinking columns unreadably thin or forcing horizontal scroll -
              the card list below is the mobile-friendly equivalent instead. */}
          <div className="hidden card !overflow-hidden !p-0 md:block">
            <div className="max-h-[65vh] overflow-y-auto">
              <table className="w-full table-fixed border-separate [border-spacing:0] text-2xs">
                <thead>
                  <tr className="text-left">
                    <th className="sticky top-0 z-10 w-[22%] border-b border-border bg-appBg p-1.5">Expense Head</th>
                    <th className="sticky top-0 z-10 w-[22%] border-b border-border bg-appBg p-1.5">Cost Centre</th>
                    <th className="sticky top-0 z-10 w-[20%] border-b border-border bg-appBg p-1.5">Internal Order</th>
                    <th className="sticky top-0 z-10 w-[10%] border-b border-border bg-appBg p-1.5">Active</th>
                    <th className="sticky top-0 z-10 w-[10%] border-b border-border bg-appBg p-1.5">Audit</th>
                    <th className="sticky top-0 z-10 w-[16%] border-b border-border bg-appBg p-1.5">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedRows.map((row) => {
                    const isKeyLocked = !row._isNew;
                    return (
                      <tr key={row._cid} className={row._isNew || row._dirty ? 'bg-amberBg/40' : 'border-b border-line'}>
                        <td className="p-1 align-top">
                          {row._isNew ? (
                            <Input value={row.Setname} onChange={(e) => updateField(row._cid, { Setname: e.target.value.toUpperCase() })} className={cellInputClass} />
                          ) : row.Setname}
                        </td>
                        <td className="p-1 align-top">
                          {row._isNew ? (
                            <Input value={row.Kostl} onChange={(e) => updateField(row._cid, { Kostl: e.target.value.toUpperCase() })} className={cellInputClass} />
                          ) : row.Kostl}
                        </td>
                        <td className="p-1 align-top">
                          <Input value={row.Aufnr} onChange={(e) => updateField(row._cid, { Aufnr: e.target.value })} className={cellInputClass} />
                        </td>
                        <td className="p-1 align-top">
                          <Checkbox checked={row.Active} onChange={() => handleToggleActive(row._cid)} />
                        </td>
                        <td className="p-1 align-top text-inkFaint" title={row.Aenam ? `${row.Aenam} · ${row.Aedat || ''}` : 'No audit yet'}>
                          {row.Aenam ? <Info size={14} /> : '—'}
                        </td>
                        <td className="p-1 align-top">
                          <div className="flex items-center gap-0.5">
                            <button type="button" title={row.Active ? 'Deactivate' : 'Reactivate'} onClick={() => handleToggleActive(row._cid)} className="rounded p-1 text-inkSoft hover:bg-appBg hover:text-ink">
                              {row.Active ? <PowerOff size={13} /> : <Power size={13} />}
                            </button>
                          </div>
                          {row._saving && <p className="mt-1 text-inkFaint">Saving…</p>}
                          {row._rowError && <p className="mt-1 font-semibold text-red">{row._rowError}</p>}
                          {isKeyLocked && <p className="mt-1 text-inkFaint">Key locked</p>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile: same rows, same handlers, just stacked as cards instead of table columns. */}
          <div className="flex flex-col gap-2 md:hidden">
            {pagedRows.map((row) => {
              const isKeyLocked = !row._isNew;
              return (
                <div key={row._cid} className={cx('card p-3', (row._isNew || row._dirty) && 'border-l-4 border-l-amber bg-amberBg/20')}>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Expense Head">
                      {row._isNew ? (
                        <Input value={row.Setname} onChange={(e) => updateField(row._cid, { Setname: e.target.value.toUpperCase() })} />
                      ) : <p className="text-sm font-semibold text-ink">{row.Setname}</p>}
                    </Field>
                    <Field label="Cost Centre">
                      {row._isNew ? (
                        <Input value={row.Kostl} onChange={(e) => updateField(row._cid, { Kostl: e.target.value.toUpperCase() })} />
                      ) : <p className="text-sm font-semibold text-ink">{row.Kostl}</p>}
                    </Field>
                  </div>
                  <div className="mt-2">
                    <Field label="Internal Order">
                      <Input value={row.Aufnr} onChange={(e) => updateField(row._cid, { Aufnr: e.target.value })} />
                    </Field>
                  </div>
                  <Field label="Active" className="mt-2">
                    <div className="pt-1"><Checkbox checked={row.Active} onChange={() => handleToggleActive(row._cid)} /></div>
                  </Field>
                  {row.Aenam && (
                    <p className="mt-2 flex items-center gap-1 text-2xs text-inkFaint"><Info size={12} /> Last updated by {row.Aenam}{row.Aedat ? ` · ${row.Aedat}` : ''}</p>
                  )}
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-2">
                    <Button size="sm" variant="secondary" icon={row.Active ? PowerOff : Power} onClick={() => handleToggleActive(row._cid)}>
                      {row.Active ? 'Deactivate' : 'Reactivate'}
                    </Button>
                    {isKeyLocked && <span className="text-2xs text-inkFaint">Key locked</span>}
                  </div>
                  {row._saving && <p className="mt-1 text-2xs text-inkFaint">Saving…</p>}
                  {row._rowError && <p className="mt-1 text-2xs font-semibold text-red">{row._rowError}</p>}
                </div>
              );
            })}
          </div>
          </>
          )}

          {totalPages > 1 && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-inkSoft">
                Page {currentPage} of {totalPages} ({savedRows.length} saved row{savedRows.length === 1 ? '' : 's'}
                {unsavedRows.length > 0 ? `, +${unsavedRows.length} unsaved shown on every page` : ''})
              </p>
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" icon={ChevronLeft} onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={currentPage <= 1}>
                  Prev
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage >= totalPages}>
                  Next <ChevronRight size={14} />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
