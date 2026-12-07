'use client';

import { useEffect, useRef, useState } from 'react';
import { FileText, RotateCcw, Save } from 'lucide-react';
import Banner, { type BannerState } from './Banner';
import { Field, Section, Spinner, inputCls } from './ui';
import {
  DEFAULT_BODY, DEFAULT_SUBJECT, MAX_BODY, MAX_SUBJECT, PLACEHOLDERS, checkTemplate, loadMailTemplate, previewMail, resetMailTemplate, saveMailTemplate,
} from '../lib/mailTemplate';

/** HR-maintained text of the mail SAP sends after a request is submitted or changed (recipients stay as they are). */
export default function MailTemplateEditor() {
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<BannerState | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    loadMailTemplate()
      .then((t) => {
        setSubject(t.subject);
        setBody(t.body);
        setSaved(Boolean(t.subject || t.body));
      })
      .catch((e) => setBanner({ type: 'error', message: e instanceof Error ? e.message : 'Could not load the mail template.' }))
      .finally(() => setLoading(false));
  }, []);

  const insert = (tag: string) => {
    const el = area.current;
    if (!el) return setBody((b) => b + tag);
    const { selectionStart: s, selectionEnd: e } = el;
    setBody(body.slice(0, s) + tag + body.slice(e));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + tag.length, s + tag.length); });
  };

  const save = async () => {
    setBanner(null);
    const bad = checkTemplate({ subject, body });
    if (bad) return setBanner({ type: 'error', message: bad });
    setBusy(true);
    try {
      await saveMailTemplate({ subject, body });
      setSaved(Boolean(subject.trim() || body.trim()));
      setBanner({ type: 'success', message: subject.trim() || body.trim() ? 'Mail text saved. The next mails use it.' : 'Mail text cleared. The built-in text is used.' });
    } catch (e) {
      setBanner({ type: 'error', message: e instanceof Error ? e.message : 'Could not save.' });
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (!window.confirm('Go back to the built-in mail text? Your saved text will be removed.')) return;
    setBanner(null);
    setBusy(true);
    try {
      await resetMailTemplate();
      setSubject('');
      setBody('');
      setSaved(false);
      setBanner({ type: 'success', message: 'Back to the built-in mail text.' });
    } catch (e) {
      setBanner({ type: 'error', message: e instanceof Error ? e.message : 'Could not reset.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section
      title="Mail content"
      note="Text of the mail sent after a Mediclaim request is submitted or changed. Recipients are unchanged (employee, personal mail, the person who submitted, and the insurance mail id above)."
      right={<span className={`pill ${saved ? 'bg-greenBg text-green' : 'bg-amberBg text-amber'}`}>{saved ? 'Custom text in use' : 'Built-in text in use'}</span>}
    >
      {banner && <Banner banner={banner} onClose={() => setBanner(null)} />}
      {loading ? (
        <Spinner />
      ) : (
        <>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {PLACEHOLDERS.map((p) => (
              <button key={p.tag} type="button" title={p.text} onClick={() => insert(p.tag)} className="btn-ghost !px-2 !py-1 text-[11.5px] font-mono">
                {p.tag}
              </button>
            ))}
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            <div>
              <Field label="Subject" htmlFor="mt-sub">
                <input id="mt-sub" className={inputCls()} value={subject} maxLength={MAX_SUBJECT} placeholder={DEFAULT_SUBJECT} onChange={(e) => setSubject(e.target.value)} />
              </Field>
              <div className="mt-3">
                <Field label="Body (HTML)" htmlFor="mt-body">
                  <textarea id="mt-body" ref={area} className={`${inputCls()} h-80 font-mono text-[12px]`} value={body} maxLength={MAX_BODY} spellCheck={false}
                    placeholder="Leave empty to keep the built-in text" onChange={(e) => setBody(e.target.value)} />
                </Field>
              </div>
              <p className="mt-1 text-[11px] text-inkSoft">Click a placeholder to insert it at the cursor. Scripts, forms and frames are not allowed.</p>
            </div>
            <div>
              <p className="mb-1 text-[11.5px] font-bold uppercase tracking-wide text-inkSoft">Preview (sample values)</p>
              <p className="mb-1.5 truncate rounded-lg border border-border bg-appBg px-2.5 py-1.5 text-[12.5px] font-bold text-ink">
                {previewMail(subject || DEFAULT_SUBJECT, false)}
              </p>
              <iframe title="Mail preview" sandbox="" className="h-80 w-full rounded-lg border border-border bg-white" srcDoc={previewMail(body || DEFAULT_BODY, true)} />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => void save()} disabled={busy} className="btn-primary !px-4 !py-2 text-[12.5px]">
              <Save size={14} />
              {busy ? 'Saving...' : 'Save mail text'}
            </button>
            <button type="button" onClick={() => { setSubject(DEFAULT_SUBJECT); setBody(DEFAULT_BODY); }} disabled={busy} className="btn-ghost !px-3 !py-2 text-[12.5px]">
              <FileText size={13} />
              Start from the built-in text
            </button>
            <button type="button" onClick={() => void reset()} disabled={busy || !saved} className="btn-ghost !px-3 !py-2 text-[12.5px]">
              <RotateCcw size={13} />
              Reset to built-in
            </button>
          </div>
        </>
      )}
    </Section>
  );
}
