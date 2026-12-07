'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import Banner, { type BannerState } from '../../components/Banner';
import PolicyView from '../../components/PolicyView';
import { Field, Section, Spinner, inputCls } from '../../components/ui';
import { getPolicy, searchPolicies } from '../../lib/mediclaim';
import type { Policy } from '../../lib/types';

/**
 * "Application History": every year's Mediclaim application of an employee, newest year first, read-only.
 * An employee sees only their own (the id is fixed); authorised users (HR) may look up any employee id. SAP enforces the same scope.
 */
export default function ApplicationHistoryPage() {
  const { ctx, isAuthUser } = useApp();
  const [empId, setEmpId] = useState('');
  const [loading, setLoading] = useState(false);
  const [list, setList] = useState<Policy[]>([]);
  const [open, setOpen] = useState<Policy | null>(null);
  const [opening, setOpening] = useState('');
  const [searched, setSearched] = useState(false);
  const [banner, setBanner] = useState<BannerState | null>(null);
  const locked = !isAuthUser && !!ctx?.EmpId;

  const show = useCallback(async (id: string) => {
    setBanner(null);
    setList([]);
    setOpen(null);
    setSearched(false);
    if (!id.trim()) {
      setBanner({ type: 'error', message: 'Provide employee code and hit enter' });
      return;
    }
    setLoading(true);
    try {
      const rows = await searchPolicies({ empId: id });
      setList(rows.filter((p) => !p.DelFlag).sort((a, b) => b.Year.localeCompare(a.Year) || b.ReqNo.localeCompare(a.ReqNo)));
      setSearched(true);
    } catch (err) {
      setBanner({ type: 'error', message: err instanceof Error ? err.message : 'Could not load the application history.' });
    } finally {
      setLoading(false);
    }
  }, []);

  const view = async (p: Policy) => {
    setBanner(null);
    setOpening(p.ReqNo);
    try {
      setOpen(await getPolicy(p.ReqNo));
    } catch (err) {
      setBanner({ type: 'error', message: err instanceof Error ? err.message : 'Could not load the application.' });
    } finally {
      setOpening('');
    }
  };

  const first = useRef(true);
  useEffect(() => {
    if (!first.current || !ctx) return;
    first.current = false;
    // An employee always sees their own PERNR; the ?empId= link is honoured only for authorised users.
    const q = (isAuthUser && new URLSearchParams(window.location.search).get('empId')) || ctx.EmpId;
    if (q) {
      setEmpId(q);
      void show(q);
    }
  }, [ctx, isAuthUser, show]);

  return (
    <div>
      <h1 className="mb-3 text-[16px] font-extrabold text-ink">Application History</h1>
      {banner && <Banner banner={banner} onClose={() => setBanner(null)} />}
      <Section title="Employee">
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-full max-w-[220px]">
            <Field label="Employee Id" htmlFor="empId">
              <input id="empId" className={`${inputCls()} ${locked ? '!bg-appBg' : ''}`} value={empId} readOnly={locked} inputMode="numeric" maxLength={8}
                onChange={(e) => setEmpId(e.target.value.replace(/\D/g, ''))} onKeyDown={(e) => e.key === 'Enter' && void show(empId)} />
            </Field>
          </div>
          <button type="button" onClick={() => void show(empId)} disabled={loading} className="btn-primary !px-3 !py-2 text-[12.5px]">
            <Search size={13} />
            {locked ? 'Reload' : 'Show'}
          </button>
        </div>
      </Section>
      {loading && <Spinner />}
      {!loading && list.length > 0 && (
        <Section title="Year-wise applications">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px]">
              <thead className="border-b border-border bg-cream">
                <tr>
                  <th className="px-3 py-2 text-left text-[11.5px] font-bold text-inkSoft">Policy year</th>
                  <th className="px-3 py-2 text-left text-[11.5px] font-bold text-inkSoft">Request No</th>
                  <th className="px-3 py-2 text-left text-[11.5px] font-bold text-inkSoft">Employee</th>
                  <th className="px-3 py-2 text-right text-[11.5px] font-bold text-inkSoft">Sum insured</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.ReqNo} className={`border-b border-border/60 last:border-0 ${open?.ReqNo === p.ReqNo ? 'bg-cream/60' : ''}`}>
                    <td className="px-3 py-2 text-[12.5px] font-bold text-ink">{p.Year}</td>
                    <td className="px-3 py-2 text-[12.5px]">{p.ReqNo}</td>
                    <td className="px-3 py-2 text-[12.5px]">{p.FullName || p.EmpId}</td>
                    <td className="px-3 py-2 text-right text-[12.5px]">{p.SumBase ? p.SumBase.toLocaleString('en-IN') : ''}</td>
                    <td className="px-3 py-2 text-right">
                      <button type="button" onClick={() => void view(p)} disabled={opening === p.ReqNo} className="btn-ghost !px-2.5 !py-1 text-[12px]">
                        {opening === p.ReqNo ? 'Opening...' : 'View'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}
      {!loading && open && <PolicyView policy={open} title={`Application of policy year ${open.Year}`} />}
      {!loading && searched && list.length === 0 && !banner && (
        <p className="glass-card p-4 text-center text-[12.5px] text-inkSoft">No application found for this employee.</p>
      )}
      <Link href="/" className="btn-ghost mt-2 !px-3 !py-1.5 text-[12px]">Back to My Mediclaim</Link>
    </div>
  );
}
