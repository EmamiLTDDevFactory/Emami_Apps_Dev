'use client';
import { useState } from 'react';
import { Button, Field, Select, TextArea, useAction, useToast } from '@/components/ui';
import { act } from './actions';
import { commentError, rollbackLevelOptions, type ChainStep } from './logic';
import ConfirmModal from './ConfirmModal';

/**
 * RollbackDocument / RollbackCPE (EDSK9B0F51, 2026-12-17 handoff §3): reopens an earlier APPROVED
 * level of the current cycle, or - TargetLevel 0 - sends the document back to its initiator, same
 * as Send Back. Comment is mandatory (the backend itself refuses without one). CPE uses its own
 * dedicated RollbackCPE function (not RollbackDocument + DocType='CPE') since the handoff doc lists
 * them as two separate function imports, not one generic one.
 */
export default function RollbackDialog({ docType, docId, chain, commentMin, reload }: {
  docType: 'BUD' | 'CPE'; docId: string; chain: ChainStep[]; commentMin: number; reload: () => void;
}) {
  const toast = useToast();
  const { busy, run } = useAction();
  const [open, setOpen] = useState(false);
  const [targetLevel, setTargetLevel] = useState('0');
  const [comment, setComment] = useState('');
  const [err, setErr] = useState('');
  const options = rollbackLevelOptions(chain);

  const start = () => { setTargetLevel('0'); setComment(''); setErr(''); setOpen(true); };

  const confirm = async () => {
    const e = commentError(comment, commentMin, 'roll a document back');
    if (e) { setErr(e); return; }
    const msg = await run(async () => {
      if (docType === 'CPE') await act('RollbackCPE', { CpeId: docId, TargetLevel: targetLevel, Comment: comment.trim() });
      else await act('RollbackDocument', { DocType: docType, DocId: docId, TargetLevel: targetLevel, Comment: comment.trim() });
      return targetLevel === '0' ? `${docId} sent back to the initiator.` : `${docId} rolled back to level ${targetLevel}.`;
    });
    if (msg === undefined) return;
    setOpen(false);
    reload();
    toast(msg, 'success');
  };

  return (
    <>
      <Button onClick={start}>Rollback</Button>
      <ConfirmModal open={open} title={`Rollback ${docId}`} confirmLabel="Rollback" busy={busy} onConfirm={confirm} onClose={() => setOpen(false)}>
        <Field label="Roll back to" hint="0 sends it back to the initiator, same as Send Back.">
          <Select value={targetLevel} onChange={(e) => setTargetLevel(e.target.value)}>
            {options.map((o) => <option key={o.key} value={o.key}>{o.text}</option>)}
          </Select>
        </Field>
        <Field label="Comment *" error={err} hint="Mandatory - SAP refuses this action without one.">
          <TextArea rows={3} value={comment} onChange={(e) => { setComment(e.target.value); if (err) setErr(''); }} placeholder="Why is this being rolled back?" />
        </Field>
      </ConfirmModal>
    </>
  );
}
