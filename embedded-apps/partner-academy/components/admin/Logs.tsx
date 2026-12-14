'use client';
import { useState } from 'react';
import * as I from '../icons';
import { Banner, Button, Chip, Empty, PageHeader, SearchBox, Tabs, useLoad } from '../ui';
import { auditLog, outbox } from '@/lib/api';
import { exportWorkbook } from '@/lib/excel';
import { fmtDateTime, todayYmd } from '@/lib/format';
import { useData } from './data';

export default function Logs({ arg }: { arg?: string }) {
  const d = useData();
  const [tab, setTab] = useState<'mail' | 'audit'>(arg === 'audit' ? 'audit' : 'mail');
  const [q, setQ] = useState('');
  const mail = useLoad(outbox, []);
  const aud = useLoad(auditLog, []);
  const t = q.trim().toLowerCase();
  const mails = (mail.data || []).filter((m) => !t || m.to_addr.toLowerCase().includes(t) || m.subject.toLowerCase().includes(t) || m.kind.includes(t));
  const audits = (aud.data || []).filter((a) => !t || a.actor.toLowerCase().includes(t) || a.action.includes(t) || (a.target || '').toLowerCase().includes(t));
  const detail = (x: Record<string, unknown>) => Object.entries(x || {}).filter(([, v]) => v !== null && v !== undefined && v !== '').map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`).join(' · ');

  return (
    <>
      <PageHeader title="Logs" sub="Every email the Academy sends and every admin change, for audit."
        right={<>
          <Button onClick={() => { void mail.reload(); void aud.reload(); }}><I.Refresh size={15} /> Refresh</Button>
          <Button onClick={() => void exportWorkbook(`Partner_Academy_${tab === 'mail' ? 'Email' : 'Audit'}_Log_${todayYmd()}.xlsx`, [tab === 'mail'
            ? { name: 'Email log', rows: mails.map((m) => ({ Time: fmtDateTime(m.created_at), To: m.to_addr, Cc: m.cc || '', Subject: m.subject, Type: m.kind, Status: m.status, Error: m.error || '' })) }
            : { name: 'Audit log', rows: audits.map((a) => ({ Time: fmtDateTime(a.at), By: a.actor, Action: a.action, Target: a.target || '', Detail: detail(a.detail) })) }])}><I.Download size={15} /> Export</Button>
        </>} />
      {!d.me.mailConfigured && tab === 'mail' && <div className="mb-4"><Banner tone="warn">Email is not connected yet, so messages are logged as <b>skipped</b>. Once Mail.Send is approved for the sender mailbox they are delivered.</Banner></div>}
      <div className="glass rounded-2xl">
        <div className="flex flex-wrap items-center gap-2 border-b border-sap-line/70 p-3">
          <Tabs value={tab} onChange={setTab} tabs={[{ id: 'mail', label: 'Email log', count: mail.data?.length }, { id: 'audit', label: 'Audit trail', count: aud.data?.length }]} />
          <div className="flex-1" />
          <SearchBox value={q} onChange={setQ} />
        </div>
        {tab === 'mail' ? (
          mail.error ? <div className="p-4"><Banner tone="error">{mail.error}</Banner></div> : !mails.length ? <Empty icon={<I.Mail size={24} />} title={mail.loading ? 'Loading…' : 'No emails yet'} /> : (
            <div className="scroll-thin max-h-[calc(100vh-300px)] overflow-auto">
              <table className="tbl">
                <thead><tr><th>Time</th><th>To</th><th>Subject</th><th>Type</th><th>Status</th></tr></thead>
                <tbody>{mails.map((m) => (
                  <tr key={m.id}>
                    <td className="whitespace-nowrap text-[12px] text-sap-muted">{fmtDateTime(m.created_at)}</td>
                    <td><p className="font-semibold">{m.to_addr}</p>{m.cc && <p className="text-[11px] text-sap-muted">cc {m.cc}</p>}</td>
                    <td className="max-w-[360px] truncate" title={m.subject}>{m.subject}</td>
                    <td><Chip tone="indigo">{m.kind}</Chip></td>
                    <td><Chip tone={m.status === 'sent' ? 'green' : m.status === 'failed' ? 'red' : 'amber'}>{m.status}</Chip>{m.error && <p className="mt-0.5 max-w-[220px] truncate text-[11px] text-rose-600" title={m.error}>{m.error}</p>}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )
        ) : (
          aud.error ? <div className="p-4"><Banner tone="error">{aud.error}</Banner></div> : !audits.length ? <Empty icon={<I.History size={24} />} title={aud.loading ? 'Loading…' : 'No changes recorded yet'} /> : (
            <div className="scroll-thin max-h-[calc(100vh-300px)] overflow-auto">
              <table className="tbl">
                <thead><tr><th>Time</th><th>By</th><th>Action</th><th>Target</th><th>Detail</th></tr></thead>
                <tbody>{audits.map((a) => (
                  <tr key={a.id}>
                    <td className="whitespace-nowrap text-[12px] text-sap-muted">{fmtDateTime(a.at)}</td>
                    <td className="font-semibold">{a.actor}</td>
                    <td><Chip tone="violet">{a.action}</Chip></td>
                    <td className="font-mono text-[11.5px]">{a.target || '—'}</td>
                    <td className="max-w-[420px] truncate text-[12px] text-sap-muted" title={detail(a.detail)}>{detail(a.detail)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )
        )}
      </div>
    </>
  );
}
