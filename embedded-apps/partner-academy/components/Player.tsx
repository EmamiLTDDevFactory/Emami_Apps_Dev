'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as I from './icons';
import { apiBase, apiOrigin } from '@/lib/api';
import type { Launch } from '@/lib/types';

/**
 * Full-screen course player. The SCORM runtime and the course files are served by the academy backend (same origin as
 * each other, as SCORM requires); this frame only shows them and listens for plain status messages from that origin.
 * Exit asks the player to save first, then closes.
 */
export default function Player({ launch, heading, step, onClose, onDone, onMarkDone, alreadyDone }: {
  launch: Launch; heading?: string; step?: string; onClose: (changed: boolean) => void; onDone?: (courseTitles: string[]) => void;
  /** PDF documents: records completion; returns the titles of courses this completed */
  onMarkDone?: () => Promise<string[]>; alreadyDone?: boolean;
}) {
  const isPdf = launch.type === 'pdf';
  const [marking, setMarking] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const [status, setStatus] = useState<string>('');
  const [closing, setClosing] = useState(false);
  const changed = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const origin = apiOrigin();

  const finish = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    onClose(changed.current);
  }, [onClose]);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== origin || e.source !== frame.current?.contentWindow) return;
      const d = e.data as { type?: string; status?: string; courseDone?: string[] };
      if (!d || typeof d.type !== 'string') return;
      if (d.type === 'pa:progress') {
        changed.current = true;
        if (d.status) setStatus(d.status);
        if (d.courseDone && d.courseDone.length && onDone) onDone(d.courseDone);
      }
      if (d.type === 'pa:started' || d.type === 'pa:activity') changed.current = true;
      if (d.type === 'pa:closed') finish();
    };
    window.addEventListener('message', onMsg);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('message', onMsg); document.body.style.overflow = prev; };
  }, [origin, finish, onDone]);

  const markDone = async () => {
    if (!onMarkDone) return;
    setMarking(true);
    try {
      const titles = await onMarkDone();
      changed.current = true;
      setStatus('completed');
      if (titles.length && onDone) onDone(titles);
    } catch { /* the caller shows the error */ } finally { setMarking(false); }
  };

  const exit = () => {
    if (isPdf) { finish(); return; }
    setClosing(true);
    try { frame.current?.contentWindow?.postMessage({ type: 'pa:exit' }, origin); } catch { /* ignore */ }
    closeTimer.current = setTimeout(finish, 3000);
  };

  const done = status === 'completed' || status === 'passed' || (isPdf && !!alreadyDone);
  return createPortal(
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#0F1230]">
      <div className="banner-line h-1 shrink-0" aria-hidden="true" />
      <div className="flex shrink-0 flex-wrap items-center gap-3 bg-gradient-to-r from-[#1E2470] to-[#2D2B78] px-3 py-2 text-white sm:px-4">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/15">{launch.type === 'video' ? <I.Video size={16} /> : isPdf ? <I.FileText size={16} /> : <I.Package size={16} />}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-bold leading-tight">{launch.title}</p>
          <p className="truncate text-[11.5px] text-white/70">{heading}{step ? ` · ${step}` : ''}{launch.preview ? ' · Preview: nothing is recorded' : ''}</p>
        </div>
        {(status || (isPdf && alreadyDone)) && (
          <span className={`chip ${done ? 'bg-emerald-400/20 text-emerald-200' : status === 'failed' ? 'bg-rose-400/20 text-rose-200' : 'bg-white/15 text-white/90'}`}>
            {done ? <><I.CheckCircle size={12} /> {status === 'passed' ? 'Passed' : 'Completed'}</> : status === 'failed' ? 'Not passed yet' : 'Progress saved'}
          </span>
        )}
        {isPdf && !launch.preview && onMarkDone && !done && !alreadyDone && (
          <button type="button" onClick={() => void markDone()} disabled={marking} className="btn btn-sm btn-success">
            {marking ? 'Saving…' : <><I.CheckCircle size={14} /> I have read this</>}
          </button>
        )}
        <button type="button" onClick={exit} disabled={closing} className="btn btn-sm border border-white/25 bg-white/10 text-white hover:bg-white/20">
          {closing ? <><span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" /> Saving…</> : <><I.X size={14} /> Exit</>}
        </button>
      </div>
      <iframe ref={frame} title={launch.title} src={`${apiBase()}${launch.path}`} className="min-h-0 w-full flex-1 border-0 bg-white" allow="autoplay; fullscreen" allowFullScreen referrerPolicy="no-referrer" />
    </div>,
    document.body,
  );
}
