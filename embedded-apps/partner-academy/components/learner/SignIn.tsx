'use client';
import { useEffect, useMemo, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import * as I from '../icons';
import { Banner, Button, Field, Select } from '../ui';
import { errText, publicConfig, register, requestCode, setLearnerToken, verifyCode } from '@/lib/api';
import type { PublicConfig } from '@/lib/types';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export default function SignIn({ onSignedIn, adminLink }: { onSignedIn: () => void; adminLink?: { label: string; onClick: () => void } | null }) {
  const [cfg, setCfg] = useState<PublicConfig | null>(null);
  const [mode, setMode] = useState<'email' | 'code' | 'register' | 'registered'>('email');
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [testCode, setTestCode] = useState('');
  const [remember, setRemember] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => { publicConfig().then(setCfg).catch(() => setCfg(null)); }, []);
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const send = async () => {
    setErr(''); setBusy(true);
    try {
      const r = await requestCode(email.trim());
      setMsg(r.message);
      setTestCode(r.testCode || '');
      setMode('code');
      setCooldown(30);
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };

  const verify = async (code: string) => {
    setErr(''); setBusy(true);
    try {
      const r = await verifyCode(email.trim(), code);
      setLearnerToken(r.token, remember);
      onSignedIn();
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };

  const name = cfg?.portalName || 'Emami Partner Academy';
  return (
    <div className="grid min-h-[100dvh] lg:grid-cols-[1.05fr_1fr]">
      {/* brand side */}
      <aside className="brand-panel relative flex flex-col overflow-hidden px-6 py-7 text-white sm:px-10 lg:px-14 lg:py-12">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-white/5 blur-2xl" />
        <div className="relative flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${BASE}/emami-group-logo.png`} alt="Emami Group" className="h-14 w-auto rounded-xl bg-white px-2 py-1 shadow-lg" />
          <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em]">{cfg?.orgName || 'Emami Limited'}</span>
        </div>
        <div className="relative mt-10 max-w-xl lg:mt-auto">
          <p className="text-[12px] font-extrabold uppercase tracking-[0.22em] text-orange-300">Learning portal</p>
          <h1 className="mt-3 font-display text-[34px] font-extrabold leading-[1.1] tracking-tight sm:text-[44px]">{name}</h1>
          <p className="mt-4 text-[15px] leading-relaxed text-white/80">{cfg?.tagline || 'Learning for every partner who works with Emami'}. Mandatory programmes such as Cyber Security Awareness, tracked to completion with a certificate.</p>
          <ul className="mt-8 hidden gap-3 sm:grid sm:grid-cols-3">
            {[
              { icon: <I.PlayCircle size={18} />, t: 'Learn anywhere', d: 'Desktop or mobile, resume where you stopped' },
              { icon: <I.Target size={18} />, t: 'Track progress', d: 'Every module, score and due date' },
              { icon: <I.Award size={18} />, t: 'Get certified', d: 'Download a verifiable certificate' },
            ].map((f) => (
              <li key={f.t} className="rounded-2xl border border-white/15 bg-white/[0.07] p-4 backdrop-blur">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-orange-400 to-violet-500">{f.icon}</span>
                <p className="mt-3 text-[13.5px] font-bold">{f.t}</p>
                <p className="mt-0.5 text-[12px] leading-snug text-white/70">{f.d}</p>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative mt-8 text-[11.5px] text-white/55 lg:mt-12">For vendor partners, retainers, off-roll and subsidiary staff working with Emami. Emami employees use the company learning system.</p>
      </aside>

      {/* form side */}
      <main className="flex items-center justify-center bg-[#F6F7FC] px-4 py-10 sm:px-8">
        <div className="w-full max-w-[430px]">
          <div className="glass pop-in rounded-3xl p-6 shadow-lift sm:p-8">
            {mode === 'email' && (
              <>
                <h2 className="font-display text-[24px] font-extrabold tracking-tight">Sign in</h2>
                <p className="mt-1 text-[13.5px] text-sap-muted">No password needed. We will email you a one-time code.</p>
                <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); void send(); }}>
                  <Field label="Official email ID">
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sap-muted"><I.Mail size={17} /></span>
                      <input type="email" autoComplete="email" inputMode="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@yourcompany.com" className="field field-lg pl-10" />
                    </div>
                  </Field>
                  {err && <Banner tone="error">{err}</Banner>}
                  <Button variant="primary" size="lg" className="w-full" busy={busy} disabled={!email.includes('@')} onClick={() => void send()}>Email me a code <I.ArrowRight size={16} /></Button>
                </form>
                <p className="mt-5 rounded-xl bg-sap-head px-4 py-3 text-[12.5px] leading-relaxed text-sap-muted">{cfg?.signInHelp || 'Use the official email ID your organisation gave you. Personal email IDs are not accepted.'}</p>
                {cfg && cfg.selfReg !== 'off' && (
                  <p className="mt-5 text-center text-[13px] text-sap-muted">New to the Academy? <button type="button" className="font-bold text-plum hover:underline" onClick={() => { setErr(''); setMode('register'); }}>Request access</button></p>
                )}
              </>
            )}

            {mode === 'code' && (
              <>
                <button type="button" onClick={() => { setMode('email'); setErr(''); }} className="mb-4 inline-flex items-center gap-1 text-[12.5px] font-bold text-sap-muted hover:text-plum"><I.ArrowLeft size={14} /> Change email</button>
                <h2 className="font-display text-[24px] font-extrabold tracking-tight">Enter your code</h2>
                <p className="mt-1 text-[13.5px] text-sap-muted">{msg || `We sent a 6-digit code to ${email}.`}</p>
                {testCode && (
                  <div className="mt-4 rounded-xl border border-dashed border-amber-300 bg-amber-50 px-4 py-3 text-[12.5px] text-amber-900">
                    <b>Test mode.</b> Email is not connected on this server yet. Your code is <span className="font-mono text-[15px] font-extrabold tracking-[0.2em]">{testCode}</span>
                  </div>
                )}
                <div className="mt-6"><CodeInput disabled={busy} onComplete={(c) => void verify(c)} /></div>
                <label className="mt-5 flex items-center gap-2 text-[13px] text-sap-ink">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 accent-[#4338CA]" />
                  Keep me signed in on this device (8 hours)
                </label>
                {err && <div className="mt-4"><Banner tone="error">{err}</Banner></div>}
                {busy && <p className="mt-4 flex items-center gap-2 text-[13px] text-sap-muted"><span className="h-4 w-4 animate-spin rounded-full border-2 border-plum border-t-transparent" /> Checking…</p>}
                <p className="mt-6 text-center text-[13px] text-sap-muted">
                  Didn&apos;t get it? Check spam, or{' '}
                  <button type="button" disabled={cooldown > 0 || busy} onClick={() => void send()} className="font-bold text-plum hover:underline disabled:cursor-not-allowed disabled:text-sap-muted disabled:no-underline">
                    {cooldown > 0 ? `resend in ${cooldown}s` : 'send a new code'}
                  </button>
                </p>
              </>
            )}

            {mode === 'register' && cfg && <Register cfg={cfg} onBack={() => setMode('email')} onDone={(m) => { setMsg(m); setMode('registered'); }} />}

            {mode === 'registered' && (
              <div className="py-4 text-center">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-600"><I.CheckCircle size={28} /></span>
                <h2 className="mt-4 font-display text-[22px] font-extrabold">Request sent</h2>
                <p className="mt-2 text-[13.5px] leading-relaxed text-sap-muted">{msg}</p>
                <Button variant="primary" className="mt-6" onClick={() => setMode('email')}>Back to sign in</Button>
              </div>
            )}
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[12px] text-sap-muted">
            <span className="flex items-center gap-1"><I.Shield size={13} /> Secured by Emami IT</span>
            {adminLink && <button type="button" onClick={adminLink.onClick} className="font-bold text-plum hover:underline">{adminLink.label}</button>}
          </div>
        </div>
      </main>
    </div>
  );
}

function CodeInput({ onComplete, disabled }: { onComplete: (code: string) => void; disabled?: boolean }) {
  const [d, setD] = useState<string[]>(['', '', '', '', '', '']);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => { refs.current[0]?.focus(); }, []);
  const setAt = (i: number, v: string) => {
    const next = [...d];
    next[i] = v;
    setD(next);
    if (next.every((x) => x)) onComplete(next.join(''));
  };
  const onKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !d[i] && i > 0) refs.current[i - 1]?.focus();
    if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus();
    if (e.key === 'ArrowRight' && i < 5) refs.current[i + 1]?.focus();
  };
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (digits.length === 6) { e.preventDefault(); setD(digits.split('')); refs.current[5]?.focus(); onComplete(digits); }
  };
  return (
    <div className="flex justify-between gap-2" role="group" aria-label="6-digit code">
      {d.map((v, i) => (
        <input key={i} ref={(el) => { refs.current[i] = el; }} value={v} disabled={disabled} inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} maxLength={1} aria-label={`Digit ${i + 1}`}
          onPaste={onPaste} onKeyDown={(e) => onKey(i, e)}
          onChange={(e) => { const x = e.target.value.replace(/\D/g, '').slice(-1); setAt(i, x); if (x && i < 5) refs.current[i + 1]?.focus(); }}
          className="h-14 w-full rounded-xl border border-[#D5DBEC] bg-white text-center font-mono text-2xl font-extrabold text-sap-ink transition focus:border-plum focus:outline-none focus:ring-4 focus:ring-plum/15" />
      ))}
    </div>
  );
}

function Register({ cfg, onBack, onDone }: { cfg: PublicConfig; onBack: () => void; onDone: (msg: string) => void }) {
  const [f, setF] = useState({ name: '', email: '', phone: '', orgId: '', spocId: '', consent: false });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const org = useMemo(() => cfg.orgs.find((o) => o.id === f.orgId), [cfg.orgs, f.orgId]);
  const domainHint = org?.domains.length ? `Must end with ${org.domains.map((d) => '@' + d).join(' or ')}` : 'Your official email ID';
  const submit = async () => {
    setErr(''); setBusy(true);
    try { const r = await register(f); onDone(r.message); } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };
  return (
    <>
      <button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-1 text-[12.5px] font-bold text-sap-muted hover:text-plum"><I.ArrowLeft size={14} /> Back to sign in</button>
      <h2 className="font-display text-[22px] font-extrabold tracking-tight">Request access</h2>
      <p className="mt-1 text-[13px] text-sap-muted">{cfg.selfReg === 'auto' ? 'Register and sign in straight away.' : 'Emami will review and approve your request.'}</p>
      <form className="mt-5 space-y-3.5" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <Field label="Full name" required><input className="field" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></Field>
        <Field label="Organisation" required>
          <Select value={f.orgId} onChange={(v) => setF({ ...f, orgId: v })} options={cfg.orgs.map((o) => ({ value: o.id, label: o.name }))} placeholder="Choose your organisation" />
        </Field>
        <Field label="Official email ID" required hint={domainHint}><input type="email" className="field" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></Field>
        <Field label="Mobile number" hint="Optional, 10 digits"><input className="field" inputMode="numeric" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" /></Field>
        {cfg.spocs.length > 0 && (
          <Field label="Your Emami contact" hint="The Emami person you work with">
            <Select value={f.spocId} onChange={(v) => setF({ ...f, spocId: v })} options={cfg.spocs.map((s) => ({ value: s.id, label: s.dept ? `${s.name} (${s.dept})` : s.name }))} placeholder="Choose (optional)" />
          </Field>
        )}
        <label className="flex items-start gap-2.5 rounded-xl bg-sap-head p-3 text-[12px] leading-relaxed text-sap-muted">
          <input type="checkbox" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} className="mt-0.5 h-4 w-4 shrink-0 accent-[#4338CA]" />
          <span>{cfg.privacyNotice} <b className="text-sap-ink">I agree.</b></span>
        </label>
        {err && <Banner tone="error">{err}</Banner>}
        <Button variant="primary" size="lg" className="w-full" busy={busy} disabled={!f.consent || !f.name || !f.email || !f.orgId} onClick={() => void submit()}>Send request</Button>
      </form>
    </>
  );
}
