'use client';
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config/api';
import { getHubToken } from '../lib/hubEmailLogin';

// Ported from the Audit & CAPA app's AssistantChat.js (same backend pattern, GET /assistant/status
// + POST /assistant/ask) - behaviour only, restyled with Tailwind since this app doesn't use MUI.
// A small floating chat widget, mounted once in app/layout.tsx. Off by default: checks
// /assistant/status once on mount and renders nothing at all unless the backend says it's enabled
// (ASSISTANT_UI_ENABLED=on) - no existing page is otherwise touched.
//
// Deliberately NOT using Tailwind's default bg-blue-600/700 or border-blue-500 here: this app's own
// tailwind.config.ts defines a flat `colors.blue` token (a single hex, not a 50-900 shade object),
// which shadows the entire default blue-* shade scale - confirmed live (2026-12-18): zero blue-NNN
// utilities exist anywhere in the shipped CSS, so those classes were silently no-ops (the button
// rendered white/unstyled, not blue). Using this app's own already-working tokens instead:
// brandLight (#2563EB, the same hex as the shadowed blue-600) and the flat blue token itself
// (#1D4ED8, the same hex as the shadowed blue-700) for the hover state.

const client = axios.create({ validateStatus: () => true });
const authHeaders = () => {
  const token = getHubToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const LANGS: { value: 'auto' | 'en' | 'hi' | 'bn'; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'en', label: 'EN' },
  { value: 'hi', label: 'हिं' },
  { value: 'bn', label: 'বাং' },
];

type ChatMessage = { from: 'user' | 'assistant'; text: string };

export default function AssistantChat() {
  const [enabled, setEnabled] = useState(false);
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [lang, setLang] = useState<'auto' | 'en' | 'hi' | 'bn'>('auto');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const listEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    client.get(`${API_BASE_URL}/api/expense/assistant/status`, { headers: authHeaders() })
      .then((res) => { if (!cancelled) setEnabled(res.status === 200 && !!res.data?.enabled); })
      .catch(() => { if (!cancelled) setEnabled(false); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  if (!enabled) return null;

  const send = async () => {
    const text = question.trim();
    if (!text || busy) return;
    setMessages((prev) => [...prev, { from: 'user', text }]);
    setQuestion('');
    setBusy(true);
    try {
      const res = await client.post(`${API_BASE_URL}/api/expense/assistant/ask`, { question: text, lang }, { headers: authHeaders() });
      if (res.status !== 200) throw new Error(res.data?.message || 'Assistant is unavailable right now.');
      const notes = Array.isArray(res.data?.notes) && res.data.notes.length ? ` (${res.data.notes.join(' ')})` : '';
      setMessages((prev) => [...prev, { from: 'assistant', text: `${res.data?.text || 'No answer.'}${notes}` }]);
    } catch (e) {
      setMessages((prev) => [...prev, { from: 'assistant', text: e instanceof Error ? e.message : 'Assistant is unavailable right now.' }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {open && (
        <div className="fixed bottom-[88px] right-6 z-[1300] flex max-h-[440px] w-[340px] flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-slate-800 px-4 py-2.5 text-white">
            <span className="text-[13px] font-bold">Expense Assistant</span>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="rounded p-0.5 hover:bg-white/10">✕</button>
          </div>
          <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-1.5">
            <span className="text-[11px] text-slate-500">Language:</span>
            <div className="flex gap-1">
              {LANGS.map((l) => (
                <button key={l.value} type="button" onClick={() => setLang(l.value)}
                  className={`rounded px-2 py-0.5 text-[11px] ${lang === l.value ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'}`}>
                  {l.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-1 flex-col gap-2 overflow-y-auto px-3 py-3">
            {messages.length === 0 && (
              <p className="text-[12px] text-slate-500">Ask about your claims - e.g. &quot;What&apos;s the status of claim 0000000136?&quot;</p>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`max-w-[85%] rounded-xl px-3 py-2 text-[12.5px] ${m.from === 'user' ? 'self-end bg-brandLight text-white' : 'self-start bg-slate-100 text-slate-900'}`}>
                {m.text}
              </div>
            ))}
            {busy && <div className="self-start text-[11px] text-slate-500">Thinking…</div>}
            <div ref={listEndRef} />
          </div>
          <div className="flex gap-1.5 border-t border-slate-200 p-2">
            <input
              type="text" placeholder="Type a question..." value={question} disabled={busy}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') void send(); }}
              className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-[12.5px] outline-none focus:border-brandLight"
            />
            <button type="button" onClick={() => { void send(); }} disabled={busy || !question.trim()} aria-label="Send"
              className="rounded-lg bg-brandLight px-3 text-white disabled:opacity-40">➤</button>
          </div>
        </div>
      )}
      <button
        type="button" onClick={() => setOpen((v) => !v)} aria-label={open ? 'Close assistant' : 'Open assistant'}
        className="fixed bottom-6 right-6 z-[1300] flex h-14 w-14 items-center justify-center rounded-full bg-brandLight text-white shadow-2xl hover:bg-blue"
      >
        {open ? (
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
        )}
      </button>
    </>
  );
}
