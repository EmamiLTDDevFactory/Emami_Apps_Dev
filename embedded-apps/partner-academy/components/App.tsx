'use client';
import { useCallback, useEffect, useState } from 'react';
import * as I from './icons';
import { Button, UiProvider } from './ui';
import SignIn from './learner/SignIn';
import Portal from './learner/Portal';
import AdminApp from './admin/AdminApp';
import { adminMe, ApiError, errText, hubToken, learnerToken, setLearnerToken, verifyCertificate } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import type { AdminMe } from '@/lib/types';

/**
 * One page, three audiences:
 *   ?verify=<id>                 public certificate check
 *   a learner token              the partner's learning portal
 *   an Emami Apps (hub) session  the admin console, when the person has a Partner Academy role
 * Anyone else gets the partner sign-in page. "?learner" forces the sign-in page even for admins.
 */
type Mode = { kind: 'loading' } | { kind: 'verify'; id: string } | { kind: 'learner' } | { kind: 'signin'; adminError?: string } | { kind: 'admin'; me: AdminMe };

export default function App() {
  const [mode, setMode] = useState<Mode>({ kind: 'loading' });

  const decide = useCallback(async (opts: { preferLearner?: boolean } = {}) => {
    const q = new URLSearchParams(window.location.search);
    const v = q.get('verify');
    if (v) { setMode({ kind: 'verify', id: v }); return; }
    if (learnerToken()) { setMode({ kind: 'learner' }); return; }
    if (hubToken() && !q.has('learner') && !opts.preferLearner) {
      try { setMode({ kind: 'admin', me: await adminMe() }); return; } catch (e) {
        setMode({ kind: 'signin', adminError: e instanceof ApiError && e.status === 403 ? 'Your Emami Apps account has no admin role in Partner Academy. Ask an Emami Apps admin for it in Admin Center.' : errText(e) });
        return;
      }
    }
    setMode({ kind: 'signin' });
  }, []);
  useEffect(() => { void decide(); }, [decide]);

  const signOut = () => { setLearnerToken('', false); void decide({ preferLearner: true }); };

  return (
    <UiProvider>
      {mode.kind === 'loading' && (
        <div className="grid min-h-[100dvh] place-items-center bg-[#F3F5FB]">
          <div className="flex flex-col items-center gap-3 text-sap-muted">
            <span className="h-10 w-10 animate-spin rounded-full border-[3px] border-plum/20 border-t-plum" />
            <p className="text-[13px] font-semibold">Opening Emami Partner Academy…</p>
          </div>
        </div>
      )}
      {mode.kind === 'verify' && <Verify id={mode.id} />}
      {mode.kind === 'learner' && <Portal onSignOut={signOut} />}
      {mode.kind === 'signin' && (
        <>
          {mode.adminError && hubToken() && (
            <div className="fixed inset-x-0 top-0 z-50 bg-amber-100 px-4 py-2 text-center text-[12.5px] font-semibold text-amber-900">{mode.adminError}</div>
          )}
          <SignIn onSignedIn={() => setMode({ kind: 'learner' })}
            adminLink={hubToken() && !mode.adminError ? { label: 'Emami admin console', onClick: () => { window.history.replaceState(null, '', window.location.pathname); void decide(); } } : null} />
        </>
      )}
      {mode.kind === 'admin' && <AdminApp me={mode.me} onOpenSignIn={() => { window.history.replaceState(null, '', `${window.location.pathname}?learner`); setMode({ kind: 'signin' }); }} />}
    </UiProvider>
  );
}

function Verify({ id }: { id: string }) {
  const [r, setR] = useState<Awaited<ReturnType<typeof verifyCertificate>> | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => { verifyCertificate(id).then(setR).catch((e) => setErr(errText(e))); }, [id]);
  const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
  return (
    <div className="brand-panel grid min-h-[100dvh] place-items-center p-4">
      <div className="pop-in w-full max-w-md rounded-3xl bg-white p-7 text-center shadow-pop">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${BASE}/emami-group-logo.png`} alt="Emami Group" className="mx-auto h-16 w-auto" />
        <p className="mt-3 text-[11px] font-extrabold uppercase tracking-[0.18em] text-plum">Certificate verification</p>
        {!r && !err && <p className="mt-6 text-[13px] text-sap-muted">Checking…</p>}
        {err && <p className="mt-6 text-[13px] text-rose-600">{err}</p>}
        {r && r.valid && (
          <>
            <span className="mx-auto mt-5 grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-600"><I.CheckCircle size={30} /></span>
            <h1 className="mt-3 font-display text-[20px] font-extrabold">Valid certificate</h1>
            <dl className="mt-5 space-y-2 text-left text-[13.5px]">
              {[['Name', r.name], ['Organisation', r.organisation || '—'], ['Course', r.course], ['Issued on', fmtDate(r.issuedAt)], ['Certificate ID', r.id]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 rounded-xl bg-sap-head px-4 py-2.5"><dt className="text-sap-muted">{k}</dt><dd className="text-right font-bold">{v}</dd></div>
              ))}
            </dl>
          </>
        )}
        {r && !r.valid && (
          <>
            <span className="mx-auto mt-5 grid h-14 w-14 place-items-center rounded-full bg-rose-50 text-rose-600"><I.XCircle size={30} /></span>
            <h1 className="mt-3 font-display text-[20px] font-extrabold">Not found</h1>
            <p className="mt-2 text-[13px] text-sap-muted">No certificate with ID <b className="font-mono">{id}</b> was issued by Emami Partner Academy.</p>
          </>
        )}
        <Button className="mt-6" onClick={() => { window.location.href = `${BASE}/`; }}>Go to the Academy</Button>
      </div>
    </div>
  );
}
