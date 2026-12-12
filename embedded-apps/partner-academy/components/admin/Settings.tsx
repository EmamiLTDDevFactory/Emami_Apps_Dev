'use client';
import { useState } from 'react';
import * as I from '../icons';
import { Banner, Button, Card, Field, PageHeader, Select, Toggle, useUi } from '../ui';
import { clearDemo, errText, saveConfig, seedDemo } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import type { Config } from '@/lib/types';
import { useData } from './data';

export default function Settings() {
  const d = useData();
  const { toast, confirm } = useUi();
  const [c, setC] = useState<Config>(() => JSON.parse(JSON.stringify(d.boot.config)) as Config);
  const [busy, setBusy] = useState(false);
  const ro = !d.me.canEdit;
  const dirty = JSON.stringify(c) !== JSON.stringify(d.boot.config);
  const set = <K extends keyof Config>(k: K, v: Config[K]) => setC({ ...c, [k]: v });
  const setA = (p: Partial<Config['annual']>) => setC({ ...c, annual: { ...c.annual, ...p } });
  const num = (v: string) => (v === '' ? 0 : Number(v));

  const save = async (applyAnnual = false) => {
    if (applyAnnual && !(await confirm({ title: 'Enrol learners now?', ok: 'Save and enrol', body: `Every active learner who does not have the annual courses yet is enrolled with the deadlines below. New learners are enrolled automatically, with ${c.annual.newJoinerDays} days from joining.` }))) return;
    setBusy(true);
    try {
      const r = await saveConfig({ ...c, applyAnnual });
      toast(applyAnnual ? `Settings saved · ${r.enrolled} enrolment${r.enrolled === 1 ? '' : 's'} added` : 'Settings saved');
      await d.reload();
      setC(r.config);
    } catch (e) { toast(errText(e), 'error'); } finally { setBusy(false); }
  };
  const annualOpts = d.boot.courses.filter((x) => !c.annual.courses.some((a) => a.courseId === x.id));

  return (
    <>
      <PageHeader title="Settings" sub="How the Academy looks to learners, how they sign up, and when reminders go out."
        right={!ro ? <Button variant="primary" busy={busy} disabled={!dirty} onClick={() => void save()}><I.Check size={15} /> Save changes</Button> : undefined} />
      {ro && <div className="mb-4"><Banner>You have view access. Ask an Academy admin to change settings.</Banner></div>}
      <fieldset disabled={ro} className="grid gap-5 xl:grid-cols-2">
        <Card title="Portal" sub="Shown on the sign-in page, in emails and on certificates">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Portal name"><input className="field" value={c.portalName} onChange={(e) => set('portalName', e.target.value)} /></Field>
            <Field label="Organisation"><input className="field" value={c.orgName} onChange={(e) => set('orgName', e.target.value)} /></Field>
            <Field label="Tagline" className="sm:col-span-2"><input className="field" value={c.tagline} onChange={(e) => set('tagline', e.target.value)} /></Field>
            <Field label="Learner portal link" hint="The https address partners open. Used in email buttons." className="sm:col-span-2"><input className="field" value={c.portalUrl} placeholder="https://…" onChange={(e) => set('portalUrl', e.target.value)} /></Field>
            <Field label="Sign-in help text" hint="Shown under the sign-in form, e.g. whom to contact" className="sm:col-span-2"><textarea rows={2} className="field" value={c.signInHelp} onChange={(e) => set('signInHelp', e.target.value)} /></Field>
            <Field label="Certificate note" hint="Printed at the foot of every certificate" className="sm:col-span-2"><input className="field" value={c.certNote} onChange={(e) => set('certNote', e.target.value)} /></Field>
          </div>
        </Card>

        <Card title="Access & learning" sub="Who can join and how completion works">
          <div className="space-y-4">
            <Field label="Self-registration" hint="Partners request access from the sign-in page with an email at their organisation's domain">
              <Select value={c.selfReg} onChange={(v) => set('selfReg', v as Config['selfReg'])} options={[{ value: 'approval', label: 'Allowed, admin approves each request (recommended)' }, { value: 'auto', label: 'Allowed, approved automatically' }, { value: 'off', label: 'Off: admins add learners' }]} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Default due date (days)" hint="Pre-filled when assigning"><input type="number" min={1} max={365} className="field" value={c.defaultDueDays} onChange={(e) => set('defaultDueDays', num(e.target.value))} /></Field>
              <Field label="Video complete at (% watched)" hint="50–100"><input type="number" min={50} max={100} className="field" value={c.videoDonePct} onChange={(e) => set('videoDonePct', num(e.target.value))} /></Field>
            </div>
            <Toggle checked={c.notifyOnAssign} onChange={(v) => set('notifyOnAssign', v)} label="Email learners when a course is assigned" />
          </div>
        </Card>

        <Card title="Automatic reminders" sub={d.me.mailConfigured ? `Sent daily after 08:00 IST from ${d.me.mailSender}` : 'Email is not connected yet: reminders are logged in Email log only'}>
          <div className="space-y-4">
            <Toggle checked={c.remOn} onChange={(v) => set('remOn', v)} label="Send reminders automatically" hint="Only to active learners with an unfinished course that has a due date" />
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Days before due" hint="0 = none"><input type="number" min={0} max={60} className="field" value={c.remBefore} onChange={(e) => set('remBefore', num(e.target.value))} /></Field>
              <Field label="When overdue, every (days)"><input type="number" min={1} max={60} className="field" value={c.remEvery} onChange={(e) => set('remEvery', num(e.target.value))} /></Field>
              <Field label="Max overdue reminders" hint="0 = no limit"><input type="number" min={0} max={50} className="field" value={c.remMax} onChange={(e) => set('remMax', num(e.target.value))} /></Field>
            </div>
            <Toggle checked={c.remCc} onChange={(v) => set('remCc', v)} label="Copy the Emami contact on overdue reminders" />
            <p className="rounded-xl bg-sap-head px-4 py-3 text-[12.5px] text-sap-muted">
              Example: due 31 Mar → reminder on {c.remBefore ? `${c.remBefore} day${c.remBefore === 1 ? '' : 's'} before` : 'no pre-due reminder'}, then every {c.remEvery} day{c.remEvery === 1 ? '' : 's'} after 31 Mar{c.remMax ? `, at most ${c.remMax} times` : ''}. The course stays open after the due date.
            </p>
          </div>
        </Card>

        <Card title="Annual mandatory cycle" sub="Courses every active learner must complete each year (e.g. Cyber Security Awareness)">
          <div className="space-y-4">
            <Toggle checked={c.annual.on} onChange={(v) => setA({ on: v })} label="Annual cycle on" hint="Active and new learners are enrolled automatically" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Cycle name"><input className="field" value={c.annual.name} onChange={(e) => setA({ name: e.target.value })} /></Field>
              <Field label="New joiners get (days)" hint="Due date = joining date + these days, or the deadline if later"><input type="number" min={0} max={365} className="field" value={c.annual.newJoinerDays} onChange={(e) => setA({ newJoinerDays: num(e.target.value) })} /></Field>
            </div>
            <ul className="space-y-2">
              {c.annual.courses.map((a, i) => (
                <li key={a.courseId} className="flex items-center gap-2 rounded-xl border border-sap-line px-3 py-2">
                  <I.Shield size={15} className="shrink-0 text-plum" />
                  <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{d.maps.course.get(a.courseId)?.title || 'Deleted course'}</span>
                  <input type="date" aria-label="Deadline" className="field w-40" value={a.due} onChange={(e) => setA({ courses: c.annual.courses.map((x, j) => (j === i ? { ...x, due: e.target.value } : x)) })} />
                  <button type="button" aria-label="Remove" onClick={() => setA({ courses: c.annual.courses.filter((_, j) => j !== i) })} className="rounded p-1 text-rose-500 hover:bg-rose-50"><I.X size={16} /></button>
                </li>
              ))}
            </ul>
            {annualOpts.length > 0 && c.annual.courses.length < 8 && (
              <Select value="" onChange={(v) => v && setA({ courses: [...c.annual.courses, { courseId: v, due: c.annual.courses[0]?.due || `${new Date().getMonth() >= 3 ? new Date().getFullYear() + 1 : new Date().getFullYear()}-03-31` }] })} options={annualOpts.map((x) => ({ value: x.id, label: x.title }))} placeholder="+ Add a course to the cycle" />
            )}
            {c.annual.on && c.annual.courses.length > 0 && !ro && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl bg-plum-soft/60 px-4 py-3">
                <p className="min-w-0 flex-1 text-[12.5px] text-plum">Deadlines: {c.annual.courses.map((a) => fmtDate(a.due)).join(', ')}. Save and enrol to assign it to current learners now.</p>
                <Button size="sm" variant="primary" busy={busy} onClick={() => void save(true)}>Save and enrol now</Button>
              </div>
            )}
          </div>
        </Card>

        <Card title="Engagement" sub="What makes learning feel rewarding for partners">
          <div className="space-y-4">
            <Toggle checked={c.gamificationOn} onChange={(v) => set('gamificationOn', v)} label="Points, levels, streaks and badges" hint="Learners earn XP for every module and course, keep a daily streak and unlock badges such as Perfect Score and Early Bird." />
            <Toggle checked={c.leaderboardOn} onChange={(v) => set('leaderboardOn', v)} disabled={!c.gamificationOn} label="Leaderboard" hint="Top learners by XP, shown as first name and initial with their organisation. Needs points to be on." />
            <Toggle checked={c.catalogOn} onChange={(v) => set('catalogOn', v)} label="Course catalog (Explore)" hint="Courses marked “Show in the catalog” can be found and joined by learners themselves, without a due date." />
          </div>
        </Card>

        <Card title="Privacy notice" sub="Learners agree to this when they register">
          <textarea rows={5} className="field" value={c.privacyNotice} onChange={(e) => set('privacyNotice', e.target.value)} />
        </Card>
      </fieldset>
      {d.me.isSuper && d.me.demoAllowed && <DemoCard />}
      {dirty && !ro && (
        <div className="sticky bottom-4 mt-5 flex items-center justify-end gap-3 rounded-2xl bg-sap-ink/95 px-4 py-3 text-white shadow-lift">
          <span className="mr-auto text-[13px] font-semibold">You have unsaved changes</span>
          <Button size="sm" variant="ghost" className="!text-white" onClick={() => setC(JSON.parse(JSON.stringify(d.boot.config)) as Config)}>Discard</Button>
          <Button size="sm" variant="accent" busy={busy} onClick={() => void save()}>Save changes</Button>
        </div>
      )}
    </>
  );
}

function DemoCard() {
  const d = useData();
  const { toast, confirm } = useUi();
  const [busy, setBusy] = useState<'seed' | 'clear' | null>(null);
  const hasDemo = d.me.hasDemo || d.boot.learners.some((l) => l.source === 'demo');
  const seed = async () => {
    if (!(await confirm({ title: 'Load demo data?', ok: 'Load demo data', body: <>Adds sample organisations, about 40 demo learners, ready-made courses (lessons and quizzes, including Cyber Security Awareness), assignments, progress, quiz results, ratings and announcements, so every screen shows realistic numbers.<br /><br />Demo learners use <b>.example</b> email addresses and never receive email. You can remove all of it in one click.</> }))) return;
    setBusy('seed');
    try { const r = await seedDemo(); toast(`Demo data loaded: ${r.learners} learners, ${r.courses} courses, ${r.modules} modules`); await d.reload(); } catch (e) { toast(errText(e), 'error'); } finally { setBusy(null); }
  };
  const clear = async () => {
    if (!(await confirm({ title: 'Remove all demo data?', danger: true, ok: 'Remove demo data', body: 'Deletes the demo learners, their progress, certificates and ratings, and the demo courses, modules, organisations and announcements. Real data is not touched.' }))) return;
    setBusy('clear');
    try { const r = await clearDemo(); toast(`Removed ${r.removed} demo records`); await d.reload(); } catch (e) { toast(errText(e), 'error'); } finally { setBusy(null); }
  };
  return (
    <section className="mt-5 overflow-hidden rounded-2xl bg-gradient-to-r from-[#1E2470] via-[#2D2B78] to-[#4B2DB1] p-5 text-white shadow-lift">
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25"><I.Wand size={22} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-orange-300">Super Admin · this server only</p>
          <p className="font-display text-[17px] font-extrabold">Demo data</p>
          <p className="mt-0.5 text-[12.5px] text-white/75">{hasDemo ? 'Demo data is loaded. Remove it before real partners start using the Academy.' : 'Fill the Academy with realistic sample data for a walkthrough or presentation.'} Demo learners use .example addresses and never get email.</p>
        </div>
        <div className="flex gap-2">
          {hasDemo && <Button className="!border-white/30 !bg-white/10 !text-white" busy={busy === 'clear'} disabled={!!busy} onClick={() => void clear()}><I.Trash size={14} /> Remove demo data</Button>}
          <Button variant="accent" busy={busy === 'seed'} disabled={!!busy} onClick={() => void seed()}><I.Sparkles size={14} /> {hasDemo ? 'Load again' : 'Load demo data'}</Button>
        </div>
      </div>
    </section>
  );
}
