'use client';

import { useEffect } from 'react';
import { IconX } from '../icons';

/** Centered error pop-up (counterpart of SuccessModal): the message of a failed action stays on screen until the user closes it. */
export default function ErrorModal({ message, title = 'Action failed', onClose }: { message: string; title?: string; onClose: () => void }) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose(); }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="su-success-overlay" role="presentation" onClick={onClose}>
      <div className="su-success-modal" role="alertdialog" aria-modal="true" aria-labelledby="su-error-title" onClick={(e) => e.stopPropagation()}>
        <span className="su-success-icon su-error-icon" aria-hidden><IconX size={26} /></span>
        <h3 id="su-error-title">{title}</h3>
        <p className="su-success-msg" style={{ whiteSpace: 'pre-line' }}>{message}</p>
        <button type="button" className="su-success-ok" onClick={onClose} autoFocus>OK</button>
      </div>
    </div>
  );
}
