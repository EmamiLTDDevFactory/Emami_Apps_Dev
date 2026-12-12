'use client';
import { useState } from 'react';
import * as I from '../icons';
import { Avatar, Button, Empty, Field, useUi } from '../ui';
import { errText, saveProfile } from '@/lib/api';
import { downloadCertificate } from '@/lib/certificate';
import { fmtDate, fmtDuration, isDone } from '@/lib/format';
import type { LearnerHome, MyCourse } from '@/lib/types';
import { Cover, SectionTitle } from './common';
import { LevelBar } from './Achievements';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
export const verifyLink = (id: string) => `${window.location.origin}${BASE}/?verify=${id}`;

export function certFor(home: LearnerHome, c: MyCourse) {
  if (!c.certificate) return;
  return downloadCertificate({
    id: c.certificate.id, name: home.learner.name, course: c.title, organisation: home.learner.org, completedOn: fmtDate(c.completedAt || c.certificate.issuedAt),
    score: c.score, portalName: home.config.portalName, orgName: home.config.orgName, note: home.config.certNote, verifyUrl: verifyLink(c.certificate.id),
  });
}

export function Certificates({ home }: { home: LearnerHome }) {
  const { toast } = useUi();
  const list = home.courses.filter((c) => c.certificate).sort((a, b) => String(b.certificate!.issuedAt).localeCompare(String(a.certificate!.issuedAt)));
  return (
    <div className="fade-up">
      <SectionTitle title="My certificates" sub="Download a PDF or share a link anyone can use to verify it" icon={<I.Award size={19} className="text-amber-500" />} />
      {!list.length ? (
        <div className="glass rounded-3xl"><Empty icon={<I.Award size={24} />} title="No certificates yet" sub="Finish every module of a course and its certificate appears here, ready to download." /></div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {list.map((c) => (
            <article key={c.courseId} className="group glass card-hover overflow-hidden rounded-3xl">
              {/* certificate-style preview */}
              <div className="relative m-3 overflow-hidden rounded-2xl border-[6px] border-double border-amber-300/70 bg-gradient-to-br from-[#FFFDF6] to-[#FFF7E6] px-5 py-6 text-center">
                <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-amber-200/40" />
                <div className="pointer-events-none absolute -bottom-12 -left-8 h-32 w-32 rounded-full bg-indigo-200/30" />
                <p className="relative text-[10px] font-extrabold uppercase tracking-[0.25em] text-amber-700">Certificate of completion</p>
                <p className="relative mt-2 font-display text-[11px] text-sap-muted">This certifies that</p>
                <p className="relative font-display text-[18px] font-extrabold text-plum-deep">{home.learner.name}</p>
                <p className="relative mt-1 text-[11px] text-sap-muted">has completed</p>
                <p className="relative mt-0.5 line-clamp-2 font-display text-[14px] font-extrabold leading-snug text-sap-ink">{c.title}</p>
                <span className="relative mx-auto mt-3 grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md"><I.Medal size={18} /></span>
              </div>
              <div className="px-5 pb-5">
                <div className="flex items-center justify-between text-[12px] text-sap-muted">
                  <span>{fmtDate(c.completedAt || c.certificate!.issuedAt)}{c.score !== null ? ` · ${Math.round(Number(c.score))}%` : ''}</span>
                  <span className="font-mono text-[11px]">{c.certificate!.id}</span>
                </div>
                <div className="mt-3 flex gap-2">
                  <Button variant="primary" className="flex-1" onClick={() => void certFor(home, c)}><I.Download size={15} /> Download</Button>
                  <Button onClick={() => { void navigator.clipboard?.writeText(verifyLink(c.certificate!.id)); toast('Verification link copied'); }} aria-label="Copy verification link"><I.Link size={14} /></Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function Profile({ home, onSaved }: { home: LearnerHome; onSaved: () => void }) {
  const { toast } = useUi();
  const [phone, setPhone] = useState(home.learner.phone || '');
  const [busy, setBusy] = useState(false);
  const l = home.learner;
  const readOnly = !!home.viewAs;
  const totalSec = home.courses.reduce((a, c) => a + (c.totalSec || 0), 0);
  const done = home.courses.filter((c) => isDone(c.status)).length;
  return (
    <div className="fade-up grid gap-6 lg:grid-cols-[1.35fr_1fr]">
      <section className="glass overflow-hidden rounded-3xl">
        <Cover c={{ title: l.name, color: 'indigo', cover: null }} className="h-28" rounded="rounded-none" />
        <div className="px-6 pb-6">
          <div className="-mt-10 flex items-end gap-4">
            <span className="rounded-full bg-white p-1 shadow-lift"><Avatar name={l.name} size={84} /></span>
            <div className="min-w-0 pb-1">
              <h2 className="truncate font-display text-[22px] font-extrabold">{l.name}</h2>
              <p className="truncate text-[13px] text-sap-muted">{l.email}</p>
            </div>
          </div>
          {home.game && <div className="mt-4 max-w-md"><LevelBar g={home.game} /></div>}
          <dl className="mt-6 grid gap-3 sm:grid-cols-3">
            {[['Organisation', l.org || '—'], ['Type of partner', l.ptype || '—'], ['Member since', fmtDate(l.joinDate)], ['Courses completed', String(done)], ['Learning time', fmtDuration(totalSec)], ['Last sign-in', l.lastLogin ? fmtDate(l.lastLogin) : '—']].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-sap-head px-4 py-3"><dt className="text-[10.5px] font-bold uppercase tracking-wide text-sap-muted">{k}</dt><dd className="mt-0.5 truncate text-[14px] font-bold">{v}</dd></div>
            ))}
          </dl>
          <div className="mt-6 flex flex-wrap items-end gap-3">
            <Field label="Mobile number" hint="Optional, 10 digits" className="w-56"><input className="field" inputMode="numeric" value={phone} disabled={readOnly} onChange={(e) => setPhone(e.target.value)} /></Field>
            <Button variant="primary" busy={busy} disabled={readOnly || phone === (l.phone || '')} onClick={async () => {
              setBusy(true);
              try { await saveProfile(phone); toast('Mobile number saved'); onSaved(); } catch (e) { toast(errText(e), 'error'); } finally { setBusy(false); }
            }}>Save</Button>
          </div>
          <p className="mt-4 text-[12px] text-sap-muted">To change your name, email ID or organisation, contact your Emami contact.</p>
        </div>
      </section>
      <div className="space-y-6">
        <section className="glass rounded-3xl p-6">
          <h3 className="font-display text-[15px] font-extrabold">Your Emami contact</h3>
          {home.spoc ? (
            <div className="mt-4 flex items-start gap-3">
              <Avatar name={home.spoc.name} size={48} />
              <div className="min-w-0 text-[13px]">
                <p className="text-[14px] font-bold">{home.spoc.name}</p>
                {home.spoc.dept && <p className="text-sap-muted">{home.spoc.dept}</p>}
                {home.spoc.email && <a className="mt-2 flex items-center gap-1.5 font-semibold text-plum hover:underline" href={`mailto:${home.spoc.email}`}><I.Mail size={14} /> {home.spoc.email}</a>}
                {home.spoc.phone && <a className="mt-1 flex items-center gap-1.5 font-semibold text-plum hover:underline" href={`tel:${home.spoc.phone}`}><I.Phone size={14} /> {home.spoc.phone}</a>}
              </div>
            </div>
          ) : <p className="mt-3 text-[13px] text-sap-muted">No Emami contact is set for you yet.</p>}
        </section>
        <section className="rounded-3xl bg-gradient-to-br from-plum-soft to-white p-6 ring-1 ring-plum/10">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-plum"><I.Shield size={15} /> Secure, password-free sign-in</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-sap-ink">You sign in with your official email ID and a one-time code. There is no password to remember or share. Never share your code with anyone, including Emami staff.</p>
        </section>
      </div>
    </div>
  );
}
