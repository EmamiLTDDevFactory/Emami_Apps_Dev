'use client';

import { useEffect } from 'react';
import { IconCheck } from '../icons';

/** Centered, smooth-in success confirmation - used in place of the bottom status bar for submit flows that want a clear "OK" moment. */
export default function SuccessModal({ title, message, onClose }: { title: string; message?: string; onClose: () => void }) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose(); }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="su-success-overlay" role="presentation" onClick={onClose}>
      <div className="su-success-modal" role="alertdialog" aria-modal="true" aria-labelledby="su-success-title" onClick={(e) => e.stopPropagation()}>
        <span className="su-success-icon" aria-hidden><IconCheck size={26} /></span>
        <h3 id="su-success-title">{title}</h3>
        {message && <p className="su-success-msg">{message}</p>}
        <button type="button" className="su-success-ok" onClick={onClose} autoFocus>OK</button>
      </div>
    </div>
  );
}
