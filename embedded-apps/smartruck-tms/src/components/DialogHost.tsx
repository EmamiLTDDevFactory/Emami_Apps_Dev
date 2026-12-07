'use client';
import React, { useEffect, useRef, useState } from 'react';
import { onDialog, type DialogReq } from '../lib/dialog';
import { Modal } from './ui';

export default function DialogHost() {
  const [queue, setQueue] = useState<DialogReq[]>([]);
  const [text, setText] = useState('');
  const ref = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  useEffect(() => { onDialog((r) => setQueue((q) => [...q, r])); return () => onDialog(null); }, []);
  const cur = queue[0];
  useEffect(() => { if (cur?.kind === 'prompt') { setText(cur.initial); setTimeout(() => ref.current?.focus(), 30); } }, [cur]);
  if (!cur) return null;
  const done = () => setQueue((q) => q.slice(1));
  const msg = <p className="whitespace-pre-wrap text-sm text-ink">{cur.message}</p>;
  if (cur.kind === 'confirm') {
    const c = cur;
    return <Modal title={c.title} onClose={() => { c.resolve(false); done(); }} footer={<>
      <button className="btn-ghost" onClick={() => { c.resolve(false); done(); }}>Cancel</button>
      <button className={c.danger ? 'btn-danger' : 'btn-primary'} autoFocus onClick={() => { c.resolve(true); done(); }}>{c.okLabel}</button></>}>{msg}</Modal>;
  }
  if (cur.kind === 'alert') {
    const c = cur;
    return <Modal title={c.title} onClose={() => { c.resolve(); done(); }} footer={<button className="btn-primary" autoFocus onClick={() => { c.resolve(); done(); }}>Close</button>}>{msg}</Modal>;
  }
  const c = cur;
  const bad = c.required && !text.trim();
  const submit = () => { if (bad) return; c.resolve(text); done(); };
  return <Modal title={c.title} onClose={() => { c.resolve(null); done(); }} footer={<>
    <button className="btn-ghost" onClick={() => { c.resolve(null); done(); }}>Cancel</button>
    <button className="btn-primary" disabled={bad} onClick={submit}>{c.okLabel}</button></>}>
    <label className="field-label">{c.message}{c.required ? ' *' : ''}</label>
    <input ref={ref as React.RefObject<HTMLInputElement>} className="input" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') submit(); }} />
  </Modal>;
}
