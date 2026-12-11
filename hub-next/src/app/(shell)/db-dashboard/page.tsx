'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Activity, AlertTriangle, ArrowLeft, CheckCircle2, Copy, Cpu, Database, Gauge, GitBranch, HardDrive, Info, Layers, Lock,
  MemoryStick, RefreshCw, Server, ShieldAlert, Sparkles, Timer, Wrench, XCircle,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { colors, fonts, fontWeights, radii } from '../../../theme/tokens';
import {
  AdminStyles, EmptyState, Skeleton, Spinner, cardStyle, chipStyle, primaryBtnStyle, secondaryBtnStyle, sectionSubStyle, sectionTitleStyle, timeAgo,
} from '../../../components/admin/adminShared';
import { getDbMonitor, getDbSizeHistory, type DbAlert, type DbEnvironment, type DbMonitorData, type EnvName, type SizePoint } from '../../../lib/dbMonitorApi';

/** DB Dashboard — Postgres health, size per app, optimisation findings, connections, servers and load balancing for PRD and DEV.
 * Super Admin / Admin only (the backend route enforces it too). Read-only: fixes are shown as SQL to copy, never run from here. */

type Tab = 'overview' | 'storage' | 'optimize' | 'activity' | 'servers';
const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview', icon: Sparkles },
  { id: 'storage', label: 'Storage by app', icon: HardDrive },
  { id: 'optimize', label: 'Optimization', icon: Wrench },
  { id: 'activity', label: 'Connections & queries', icon: Activity },
  { id: 'servers', label: 'Servers & load balancing', icon: Server },
];
const ENV_LABEL: Record<EnvName, string> = { prd: 'PRD', dev: 'DEV' };
const ENV_COLOR: Record<EnvName, string> = { prd: '#DC2626', dev: '#0891B2' };
const LEVEL_COLOR = { critical: '#DC2626', warning: '#D97706', info: '#2563EB' } as const;
const STATUS_COLOR = { healthy: colors.green, attention: '#D97706', critical: '#DC2626' } as const;
const REFRESH_MS = 30_000;

function fmtBytes(b: number | null | undefined): string {
  if (b === null || b === undefined || !Number.isFinite(b)) return '-';
  const u = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0; let v = Math.abs(b);
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  return `${(b < 0 ? -v : v).toFixed(v >= 100 || i === 0 ? 0 : v >= 10 ? 1 : 2)} ${u[i]}`;
}
const fmtNum = (n: number | null | undefined) => (n === null || n === undefined ? '-' : n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${(n / 1e3).toFixed(0)}K` : n.toLocaleString());
const fmtPct = (n: number | null | undefined, d = 1) => (n === null || n === undefined ? '-' : `${n.toFixed(d)}%`);
function fmtDuration(sec: number): string {
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}

// ---- small primitives -------------------------------------------------------------------------------------------------
function Pill({ color, children }: { color: string; children: React.ReactNode }) {
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '2px 9px', borderRadius: radii.pill, backgroundColor: `${color}16`, color, fontSize: 11, fontFamily: fonts.sansBold, fontWeight: fontWeights.sansBold, whiteSpace: 'nowrap' }}>{children}</span>;
}
function EnvTag({ env }: { env: EnvName }) {
  return <Pill color={ENV_COLOR[env]}>{ENV_LABEL[env]}</Pill>;
}
function Bar({ pct, color = colors.rust, height = 8, warnAt, critAt }: { pct: number; color?: string; height?: number; warnAt?: number; critAt?: number }) {
  const c = critAt !== undefined && pct >= critAt ? '#DC2626' : warnAt !== undefined && pct >= warnAt ? '#D97706' : color;
  return (
    <div style={{ height, borderRadius: height, backgroundColor: `${colors.rust}12`, overflow: 'hidden' }}>
      <div style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: '100%', backgroundColor: c, borderRadius: height, transition: 'width 400ms' }} />
    </div>
  );
}
function Stat({ label, value, sub, color, icon: Icon }: { label: string; value: React.ReactNode; sub?: React.ReactNode; color?: string; icon?: React.ElementType }) {
  return (
    <div style={{ ...cardStyle, padding: '14px 16px', minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontFamily: fonts.sansSemiBold, fontWeight: fontWeights.sansSemiBold, color: colors.inkSoft, textTransform: 'uppercase', letterSpacing: 0.6 }}>
        {Icon && <Icon size={13} />} {label}
      </div>
      <div style={{ marginTop: 6, fontSize: 22, fontFamily: fonts.sansBold, fontWeight: fontWeights.sansBold, color: color || colors.ink, lineHeight: '26px' }}>{value}</div>
      {sub && <div style={{ marginTop: 3, fontSize: 11.5, fontFamily: fonts.sansRegular, color: colors.inkSoft }}>{sub}</div>}
    </div>
  );
}
function Section({ title, sub, right, children }: { title: string; sub?: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div style={{ ...cardStyle, padding: 18, marginBottom: 16 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 200 }}>
          <h2 style={sectionTitleStyle}>{title}</h2>
          {sub && <p style={sectionSubStyle}>{sub}</p>}
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}
const th: React.CSSProperties = { textAlign: 'left', padding: '8px 10px', fontSize: 10.5, fontFamily: fonts.sansSemiBold, fontWeight: fontWeights.sansSemiBold, color: colors.inkSoft, textTransform: 'uppercase', letterSpacing: 0.5, borderBottom: `1px solid ${colors.border}`, whiteSpace: 'nowrap' };
const td: React.CSSProperties = { padding: '9px 10px', fontSize: 12.5, fontFamily: fonts.sansRegular, color: colors.ink, borderBottom: `1px solid ${colors.border}`, verticalAlign: 'top' };
const numTd: React.CSSProperties = { ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' };
function Table({ head, children, minWidth = 640 }: { head: { label: string; right?: boolean }[]; children: React.ReactNode; minWidth?: number }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', minWidth, borderCollapse: 'collapse' }}>
        <thead><tr>{head.map((h) => <th key={h.label} style={{ ...th, textAlign: h.right ? 'right' : 'left' }}>{h.label}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
function CopySql({ sql }: { sql: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" title={sql} onClick={() => { navigator.clipboard?.writeText(sql).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }); }} style={{ ...secondaryBtnStyle, height: 28, padding: '0 9px', fontSize: 11.5, gap: 5 }}>
      {done ? <CheckCircle2 size={13} color={colors.green} /> : <Copy size={13} />} {done ? 'Copied' : 'Copy SQL'}
    </button>
  );
}
const Mono = ({ children }: { children: React.ReactNode }) => <code style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 11.5, wordBreak: 'break-word' }}>{children}</code>;
const NoData = ({ text }: { text: string }) => <p style={{ margin: 0, fontSize: 12.5, color: colors.inkSoft, fontFamily: fonts.sansRegular, display: 'flex', alignItems: 'center', gap: 6 }}><CheckCircle2 size={14} color={colors.green} /> {text}</p>;

function AlertList({ alerts }: { alerts: DbAlert[] }) {
  if (!alerts.length) return <NoData text="No findings - this database looks healthy." />;
  const Icon = { critical: XCircle, warning: AlertTriangle, info: Info } as const;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {alerts.map((a, i) => {
        const I = Icon[a.level]; const c = LEVEL_COLOR[a.level];
        return (
          <div key={i} style={{ display: 'flex', gap: 10, padding: '10px 12px', borderRadius: radii.lg, backgroundColor: `${c}0d`, border: `1px solid ${c}2e` }}>
            <I size={16} color={c} style={{ flexShrink: 0, marginTop: 1 }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 12.5, fontFamily: fonts.sansSemiBold, fontWeight: fontWeights.sansSemiBold, color: colors.ink }}>{a.title}</div>
              <div style={{ fontSize: 12, fontFamily: fonts.sansRegular, color: colors.inkSoft, marginTop: 1 }}>{a.detail}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function NotAvailable({ e }: { e: DbEnvironment }) {
  return (
    <div style={{ ...cardStyle, marginBottom: 16 }}>
      <EmptyState icon={e.configured ? ShieldAlert : Lock} title={`${ENV_LABEL[e.env]} database ${e.configured ? 'could not be read' : 'is not connected yet'}`} hint={e.error} />
    </div>
  );
}

// ---- tabs ----------------------------------------------------------------------------------------------------------------
function EnvSummaryCard({ e, active, onPick }: { e: DbEnvironment; active: boolean; onPick: () => void }) {
  const c = e.status ? STATUS_COLOR[e.status] : colors.inkSoft;
  return (
    <button type="button" onClick={onPick} style={{ ...cardStyle, flex: '1 1 340px', minWidth: 0, padding: 18, textAlign: 'left', cursor: 'pointer', border: `1.5px solid ${active ? ENV_COLOR[e.env] : colors.border}` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <EnvTag env={e.env} />
        <span style={{ fontSize: 14, fontFamily: fonts.sansBold, fontWeight: fontWeights.sansBold, color: colors.ink, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.database || (e.configured ? 'Unavailable' : 'Not connected')}</span>
        {e.status && <Pill color={c}>{e.status === 'healthy' ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />} {e.status} · {e.score}</Pill>}
      </div>
      {e.error || !e.configured ? (
        <p style={{ margin: 0, fontSize: 12, color: colors.inkSoft, fontFamily: fonts.sansRegular }}>{e.error}</p>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            <div><div style={{ fontSize: 10.5, color: colors.inkSoft, textTransform: 'uppercase', letterSpacing: 0.5 }}>Size</div><div style={{ fontSize: 18, fontFamily: fonts.sansBold, fontWeight: fontWeights.sansBold }}>{fmtBytes(e.sizeBytes)}</div></div>
            <div><div style={{ fontSize: 10.5, color: colors.inkSoft, textTransform: 'uppercase', letterSpacing: 0.5 }}>Connections</div><div style={{ fontSize: 18, fontFamily: fonts.sansBold, fontWeight: fontWeights.sansBold }}>{e.connections!.used}<span style={{ fontSize: 12, color: colors.inkSoft }}>/{e.connections!.max}</span></div></div>
            <div><div style={{ fontSize: 10.5, color: colors.inkSoft, textTransform: 'uppercase', letterSpacing: 0.5 }}>Cache hit</div><div style={{ fontSize: 18, fontFamily: fonts.sansBold, fontWeight: fontWeights.sansBold }}>{fmtPct(e.throughput!.cacheHitPct)}</div></div>
          </div>
          <div style={{ marginTop: 12 }}><Bar pct={e.connections!.pct} warnAt={70} critAt={90} /></div>
          <div style={{ marginTop: 8, fontSize: 11.5, color: colors.inkSoft, fontFamily: fonts.sansRegular }}>
            {e.alerts!.filter((a) => a.level !== 'info').length} issue(s) need attention · up {fmtDuration((Date.now() - new Date(e.startedAt!).getTime()) / 1000)} · {e.version}
          </div>
        </>
      )}
    </button>
  );
}

function SizeTrend({ points, env, current }: { points: SizePoint[]; env: EnvName; current: number }) {
  const pts = points.filter((p) => p.env === env);
  if (pts.length < 2) return <p style={{ margin: 0, fontSize: 12.5, color: colors.inkSoft }}>Growth tracking starts now: the backend records a size snapshot every 6 hours, so a trend line appears after the second snapshot.</p>;
  const w = 640, h = 140, pad = 6;
  const t0 = new Date(pts[0].at).getTime(), t1 = new Date(pts[pts.length - 1].at).getTime() || t0 + 1;
  const vals = pts.map((p) => p.dbBytes); const lo = Math.min(...vals), hi = Math.max(...vals); const span = hi - lo || 1;
  const x = (t: number) => pad + ((t - t0) / Math.max(t1 - t0, 1)) * (w - pad * 2);
  const y = (v: number) => h - pad - ((v - lo) / span) * (h - pad * 2);
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(new Date(p.at).getTime()).toFixed(1)},${y(p.dbBytes).toFixed(1)}`).join(' ');
  const days = Math.max((t1 - t0) / 86400000, 0.01);
  const perDay = (vals[vals.length - 1] - vals[0]) / days;
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 140 }} role="img" aria-label={`${ENV_LABEL[env]} database size over time`}>
        <path d={`${path} L${x(t1)},${h - pad} L${x(t0)},${h - pad} Z`} fill={`${ENV_COLOR[env]}18`} />
        <path d={path} fill="none" stroke={ENV_COLOR[env]} strokeWidth={2} />
      </svg>
      <p style={{ margin: '6px 0 0', fontSize: 12, color: colors.inkSoft }}>
        {fmtBytes(vals[0])} → {fmtBytes(current)} over {days.toFixed(1)} days · growing about <b style={{ color: colors.ink }}>{fmtBytes(Math.max(perDay, 0))}/day</b>
        {perDay > 0 && <> (≈ {fmtBytes(perDay * 30)}/month)</>}
      </p>
    </div>
  );
}

function OverviewTab({ d, e, history, setTab }: { d: DbMonitorData; e: DbEnvironment; history: SizePoint[]; setTab: (t: Tab) => void }) {
  if (!e.configured || e.error) return <NotAvailable e={e} />;
  const t = e.throughput!, c = e.connections!;
  const top = (e.apps || []).slice(0, 5);
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginBottom: 16 }}>
        <Stat icon={Database} label="Database size" value={fmtBytes(e.sizeBytes)} sub={`${fmtBytes(e.userDataBytes)} in app schemas`} />
        <Stat icon={Layers} label="Connections" value={`${c.used} / ${c.max}`} sub={`${fmtPct(c.pct, 0)} used · ${c.byState.active || 0} active`} color={c.pct >= 90 ? '#DC2626' : c.pct >= 70 ? '#D97706' : undefined} />
        <Stat icon={Gauge} label="Cache hit ratio" value={fmtPct(t.cacheHitPct)} sub="target 99% or more" color={t.cacheHitPct !== null && t.cacheHitPct < 90 ? '#DC2626' : t.cacheHitPct !== null && t.cacheHitPct < 97 ? '#D97706' : colors.green} />
        <Stat icon={Lock} label="Lock waits" value={e.locks!.waiting} sub={`${e.blocked!.length} blocked queries`} color={e.locks!.waiting ? '#D97706' : undefined} />
        <Stat icon={Timer} label="Rollback rate" value={fmtPct(t.rollbackPct)} sub={`${fmtNum(t.commits)} commits · ${t.deadlocks} deadlocks`} />
        <Stat icon={Wrench} label="Reclaimable" value={fmtBytes(e.optimization!.reclaimableIndexBytes)} sub="unused indexes" />
      </div>

      <Section title={`${ENV_LABEL[e.env]} findings`} sub="Computed live from Postgres statistics. Critical items first.">
        <AlertList alerts={[...e.alerts!].sort((a, b) => ['critical', 'warning', 'info'].indexOf(a.level) - ['critical', 'warning', 'info'].indexOf(b.level))} />
      </Section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
        <Section title="Where the space goes" sub="Top applications by total size (tables + indexes + TOAST)" right={<button type="button" onClick={() => setTab('storage')} style={{ ...chipStyle(false), height: 28 }}>All apps</button>}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {top.map((a) => (
              <div key={a.app}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                  <span style={{ fontFamily: fonts.sansSemiBold, fontWeight: fontWeights.sansSemiBold }}>{a.app}</span>
                  <span style={{ color: colors.inkSoft }}>{fmtBytes(a.totalBytes)} · {fmtPct(a.sharePct, 0)}</span>
                </div>
                <Bar pct={a.sharePct} color={ENV_COLOR[e.env]} />
              </div>
            ))}
          </div>
        </Section>
        <Section title="Database growth" sub="From the backend's 6-hourly size snapshots"><SizeTrend points={history} env={e.env} current={e.sizeBytes || 0} /></Section>
      </div>

      <Section title="Server snapshot" sub={`${d.host.hostname} - runs both hub backends`}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
          <div><div style={{ fontSize: 12, marginBottom: 4 }}>CPU load (1 min) <b>{fmtPct(d.host.loadPct, 0)}</b> of {d.host.cpuCount} cores</div><Bar pct={d.host.loadPct || 0} warnAt={70} critAt={100} /></div>
          <div><div style={{ fontSize: 12, marginBottom: 4 }}>Memory <b>{fmtBytes(d.host.memory.usedBytes)}</b> / {fmtBytes(d.host.memory.totalBytes)}</div><Bar pct={(100 * d.host.memory.usedBytes) / d.host.memory.totalBytes} warnAt={80} critAt={92} /></div>
          {d.host.disks.slice(0, 2).map((k) => <div key={k.mount}><div style={{ fontSize: 12, marginBottom: 4 }}>Disk <Mono>{k.mount}</Mono> <b>{k.pct}%</b> · {fmtBytes(k.availBytes)} free</div><Bar pct={k.pct} warnAt={75} critAt={90} /></div>)}
        </div>
      </Section>
    </>
  );
}

function StorageTab({ e }: { e: DbEnvironment }) {
  const [open, setOpen] = useState<string | null>(null);
  if (!e.configured || e.error) return <NotAvailable e={e} />;
  const schemasOf = (apps: string[]) => (e.schemas || []).filter((s) => apps.includes(s.schema));
  return (
    <>
      <Section title="Storage by application" sub="Each hub application's share of this database. Click a row for its schemas." right={<Pill color={ENV_COLOR[e.env]}>{fmtBytes(e.userDataBytes)} total</Pill>}>
        <Table head={[{ label: 'Application' }, { label: 'Share' }, { label: 'Total', right: true }, { label: 'Data', right: true }, { label: 'Indexes', right: true }, { label: 'Tables', right: true }, { label: 'Est. rows', right: true }]}>
          {(e.apps || []).map((a) => (
            <React.Fragment key={a.app}>
              <tr onClick={() => setOpen(open === a.app ? null : a.app)} style={{ cursor: 'pointer', backgroundColor: open === a.app ? `${colors.rust}08` : undefined }}>
                <td style={td}><b>{a.app}</b>{!a.mapped && <div style={{ fontSize: 11, color: colors.inkSoft }}>Not mapped to an app name yet</div>}</td>
                <td style={{ ...td, width: 190 }}><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div style={{ flex: 1 }}><Bar pct={a.sharePct} color={ENV_COLOR[e.env]} /></div><span style={{ fontSize: 11.5, width: 38, textAlign: 'right' }}>{fmtPct(a.sharePct, 1)}</span></div></td>
                <td style={numTd}><b>{fmtBytes(a.totalBytes)}</b></td>
                <td style={numTd}>{fmtBytes(a.tableBytes)}</td>
                <td style={numTd}>{fmtBytes(a.indexBytes)}</td>
                <td style={numTd}>{a.tables}</td>
                <td style={numTd}>{fmtNum(a.estRows)}</td>
              </tr>
              {open === a.app && schemasOf(a.schemas).map((s) => (
                <tr key={s.schema} style={{ backgroundColor: `${colors.rust}05` }}>
                  <td style={{ ...td, paddingLeft: 28 }}>schema <Mono>{s.schema}</Mono>{s.note && <div style={{ fontSize: 11, color: colors.inkSoft }}>{s.note}</div>}</td>
                  <td style={td} />
                  <td style={numTd}>{fmtBytes(s.totalBytes)}</td><td style={numTd}>{fmtBytes(s.tableBytes)}</td><td style={numTd}>{fmtBytes(s.indexBytes)}</td><td style={numTd}>{s.tables}</td><td style={numTd}>{fmtNum(s.estRows)}</td>
                </tr>
              ))}
            </React.Fragment>
          ))}
        </Table>
      </Section>

      <Section title="Largest tables" sub="Top 40 by total size. Dead % above 20 means the table is bloated and needs vacuuming.">
        <Table minWidth={900} head={[{ label: 'Table' }, { label: 'App' }, { label: 'Total', right: true }, { label: 'Data', right: true }, { label: 'Indexes', right: true }, { label: 'TOAST', right: true }, { label: 'Live rows', right: true }, { label: 'Dead %', right: true }, { label: 'Seq / Idx scans', right: true }, { label: 'Last vacuum' }]}>
          {(e.tables || []).map((t) => (
            <tr key={`${t.schema}.${t.table}`}>
              <td style={td}><Mono>{t.schema}.{t.table}</Mono></td>
              <td style={{ ...td, fontSize: 11.5, color: colors.inkSoft }}>{t.app || '-'}</td>
              <td style={numTd}><b>{fmtBytes(t.totalBytes)}</b></td><td style={numTd}>{fmtBytes(t.tableBytes)}</td><td style={numTd}>{fmtBytes(t.indexBytes)}</td><td style={numTd}>{fmtBytes(t.toastBytes)}</td>
              <td style={numTd}>{fmtNum(t.liveRows)}</td>
              <td style={{ ...numTd, color: t.deadPct > 20 ? '#DC2626' : undefined, fontFamily: t.deadPct > 20 ? fonts.sansBold : undefined }}>{fmtPct(t.deadPct)}</td>
              <td style={numTd}>{fmtNum(t.seqScan)} / {fmtNum(t.idxScan)}</td>
              <td style={{ ...td, whiteSpace: 'nowrap', fontSize: 11.5 }}>{t.lastVacuum ? timeAgo(t.lastVacuum) : <span style={{ color: '#D97706' }}>never</span>}</td>
            </tr>
          ))}
        </Table>
      </Section>
      {!!e.databases?.length && (
        <Section title="Databases on this Postgres server" sub="Every non-template database on the same instance.">
          <Table minWidth={360} head={[{ label: 'Database' }, { label: 'Size', right: true }]}>
            {e.databases.map((x) => <tr key={x.name}><td style={td}><Mono>{x.name}</Mono></td><td style={numTd}>{fmtBytes(x.size_bytes)}</td></tr>)}
          </Table>
        </Section>
      )}
    </>
  );
}

function OptimizeTab({ e }: { e: DbEnvironment }) {
  if (!e.configured || e.error) return <NotAvailable e={e} />;
  const o = e.optimization!;
  const bulkSql = useMemo(() => [...o.bloat.map((b) => b.fix), ...o.neverVacuumed.map((b) => b.fix)].filter((v, i, a) => a.indexOf(v) === i).join('\n'), [o]);
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12, marginBottom: 16 }}>
        <Stat icon={HardDrive} label="Unused index space" value={fmtBytes(o.reclaimableIndexBytes)} sub={`${o.unusedIndexes.length} indexes never scanned`} />
        <Stat icon={Copy} label="Duplicate indexes" value={o.duplicateIndexes.length} sub={`${fmtBytes(o.duplicateIndexBytes)} across the sets`} />
        <Stat icon={Wrench} label="Dead rows" value={fmtNum(o.deadRows)} sub={`${o.bloat.length} bloated tables`} color={o.bloat.length ? '#D97706' : undefined} />
        <Stat icon={Database} label="XID age" value={fmtNum(e.xidAge)} sub="wraparound limit ~2.1B" color={(e.xidAge || 0) > 1e9 ? '#D97706' : undefined} />
      </div>
      <p style={{ ...sectionSubStyle, margin: '0 0 12px', display: 'flex', gap: 6, alignItems: 'center' }}><Info size={14} /> This dashboard never changes the database. Review each statement, then run it yourself (indexes: test in DEV before PRD).</p>

      <Section title="Bloated tables - vacuum" sub="More than 10% dead rows. Dead rows waste disk and slow scans; plain VACUUM frees space for reuse without locking." right={bulkSql ? <CopySql sql={bulkSql} /> : undefined}>
        {o.bloat.length === 0 ? <NoData text="No bloated tables." /> : (
          <Table head={[{ label: 'Table' }, { label: 'Dead rows', right: true }, { label: 'Dead %', right: true }, { label: 'Size', right: true }, { label: 'Last vacuum' }, { label: '' }]}>
            {o.bloat.map((b) => <tr key={`${b.schema}.${b.table}`}><td style={td}><Mono>{b.schema}.{b.table}</Mono></td><td style={numTd}>{fmtNum(b.deadRows)}</td><td style={{ ...numTd, color: b.deadPct > 20 ? '#DC2626' : '#D97706' }}>{fmtPct(b.deadPct)}</td><td style={numTd}>{fmtBytes(b.totalBytes)}</td><td style={td}>{b.lastVacuum ? timeAgo(b.lastVacuum) : 'never'}</td><td style={td}><CopySql sql={b.fix} /></td></tr>)}
          </Table>
        )}
      </Section>

      <Section title="Unused indexes - drop" sub="Never used since statistics were reset, not unique and not a primary key. Each one still costs write time and disk. Check the stats-reset date first.">
        {o.unusedIndexes.length === 0 ? <NoData text="No large unused indexes." /> : (
          <Table head={[{ label: 'Index' }, { label: 'Table' }, { label: 'Size', right: true }, { label: '' }]}>
            {o.unusedIndexes.map((x) => <tr key={`${x.schema}.${x.index}`}><td style={td}><Mono>{x.index}</Mono><div style={{ fontSize: 11, color: colors.inkSoft, marginTop: 2, maxWidth: 520 }}><Mono>{x.definition}</Mono></div></td><td style={td}><Mono>{x.schema}.{x.table}</Mono></td><td style={numTd}><b>{fmtBytes(x.bytes)}</b></td><td style={td}><CopySql sql={x.fix} /></td></tr>)}
          </Table>
        )}
        {e.statsResetAt && <p style={{ ...sectionSubStyle, marginTop: 8 }}>Statistics last reset {timeAgo(e.statsResetAt)}.</p>}
      </Section>

      <Section title="Duplicate indexes" sub="Two or more indexes on the same table with identical definition - keep one.">
        {o.duplicateIndexes.length === 0 ? <NoData text="No duplicate indexes." /> : (
          <Table minWidth={480} head={[{ label: 'Table' }, { label: 'Identical indexes' }, { label: 'Combined', right: true }]}>
            {o.duplicateIndexes.map((x) => <tr key={`${x.schema}.${x.table}.${x.indexes.join()}`}><td style={td}><Mono>{x.schema}.{x.table}</Mono></td><td style={td}>{x.indexes.map((i) => <div key={i}><Mono>{i}</Mono></div>)}</td><td style={numTd}>{fmtBytes(x.bytes)}</td></tr>)}
          </Table>
        )}
      </Section>

      <Section title="Sequential-scan heavy tables - candidates for an index" sub="Large tables read by full scan far more often than by index.">
        {o.seqScanHeavy.length === 0 ? <NoData text="No table is dominated by sequential scans." /> : (
          <Table head={[{ label: 'Table' }, { label: 'Seq scans', right: true }, { label: 'Index scans', right: true }, { label: 'Rows', right: true }, { label: 'Size', right: true }]}>
            {o.seqScanHeavy.map((x) => <tr key={`${x.schema}.${x.table}`}><td style={td}><Mono>{x.schema}.{x.table}</Mono></td><td style={numTd}>{fmtNum(x.seqScan)}</td><td style={numTd}>{fmtNum(x.idxScan)}</td><td style={numTd}>{fmtNum(x.liveRows)}</td><td style={numTd}>{fmtBytes(x.totalBytes)}</td></tr>)}
          </Table>
        )}
      </Section>

      <Section title="Never vacuumed or analysed" sub="Large tables with no vacuum on record - autovacuum may be failing to keep up.">
        {o.neverVacuumed.length === 0 ? <NoData text="Every large table has been vacuumed." /> : (
          <Table minWidth={480} head={[{ label: 'Table' }, { label: 'Rows', right: true }, { label: 'Size', right: true }, { label: '' }]}>
            {o.neverVacuumed.map((x) => <tr key={`${x.schema}.${x.table}`}><td style={td}><Mono>{x.schema}.{x.table}</Mono></td><td style={numTd}>{fmtNum(x.liveRows)}</td><td style={numTd}>{fmtBytes(x.totalBytes)}</td><td style={td}><CopySql sql={x.fix} /></td></tr>)}
          </Table>
        )}
      </Section>

      {o.lowCacheTables.length > 0 && (
        <Section title="Tables mostly read from disk" sub="Below 95% buffer cache hits - these tables are cold or too big for memory.">
          <Table minWidth={420} head={[{ label: 'Table' }, { label: 'Cache hit', right: true }, { label: 'Disk reads', right: true }]}>
            {o.lowCacheTables.map((x) => <tr key={`${x.schema}.${x.table}`}><td style={td}><Mono>{x.schema}.{x.table}</Mono></td><td style={numTd}>{fmtPct(x.hitPct)}</td><td style={numTd}>{fmtNum(x.diskReads)}</td></tr>)}
          </Table>
        </Section>
      )}

      <Section title="Slowest queries (by total time)" sub="From pg_stat_statements.">
        {o.slowQueries === null ? <p style={{ margin: 0, fontSize: 12.5, color: colors.inkSoft }}>The pg_stat_statements extension is not installed or not readable by the monitoring role. Ask the DBA to run <Mono>CREATE EXTENSION pg_stat_statements;</Mono> (and add it to shared_preload_libraries) to see the slowest queries here.</p> : o.slowQueries.length === 0 ? <NoData text="No statements recorded yet." /> : (
          <Table minWidth={760} head={[{ label: 'Query' }, { label: 'Calls', right: true }, { label: 'Total s', right: true }, { label: 'Mean ms', right: true }, { label: 'Max ms', right: true }]}>
            {o.slowQueries.map((q, i) => <tr key={i}><td style={{ ...td, maxWidth: 480 }}><Mono>{q.query}</Mono></td><td style={numTd}>{fmtNum(q.calls)}</td><td style={numTd}>{q.total_seconds}</td><td style={numTd}>{q.mean_ms}</td><td style={numTd}>{q.max_ms}</td></tr>)}
          </Table>
        )}
      </Section>
    </>
  );
}

function ActivityTab({ e }: { e: DbEnvironment }) {
  if (!e.configured || e.error) return <NotAvailable e={e} />;
  const c = e.connections!, t = e.throughput!;
  const states = Object.entries(c.byState);
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginBottom: 16 }}>
        <Stat label="Server connections" value={`${c.used} / ${c.max}`} sub={`${c.thisDatabase} on ${e.database}`} />
        <Stat label="Idle in transaction" value={c.idleInTx} color={c.idleInTx ? '#D97706' : undefined} sub="hold locks, block vacuum" />
        <Stat label="Temp files" value={fmtNum(t.tempFiles)} sub={`${fmtBytes(t.tempBytes)} spilled to disk`} />
        <Stat label="Rows read / written" value={fmtNum(t.rowsReturned)} sub={`+${fmtNum(t.inserts)} ins · ${fmtNum(t.updates)} upd · ${fmtNum(t.deletes)} del`} />
      </div>
      <Section title="Connection pool" sub="Where the connections come from. Each hub/embedded backend holds its own pool.">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>{states.map(([s, n]) => <Pill key={s} color={s === 'active' ? colors.green : s.startsWith('idle in') ? '#D97706' : colors.inkSoft}>{s}: {n}</Pill>)}</div>
        <Table minWidth={520} head={[{ label: 'Application' }, { label: 'DB role' }, { label: 'Connections', right: true }, { label: 'Active', right: true }, { label: 'Idle in tx', right: true }]}>
          {c.byApp.map((a, i) => <tr key={i}><td style={td}><Mono>{a.application}</Mono></td><td style={td}><Mono>{a.role}</Mono></td><td style={numTd}><b>{a.n}</b></td><td style={numTd}>{a.active}</td><td style={{ ...numTd, color: a.idle_in_tx ? '#D97706' : undefined }}>{a.idle_in_tx}</td></tr>)}
        </Table>
      </Section>
      <Section title="Blocked queries" sub="Sessions waiting for a lock held by another session.">
        {e.blocked!.length === 0 ? <NoData text="Nothing is blocked." /> : (
          <Table minWidth={700} head={[{ label: 'Waiting', right: true }, { label: 'Blocked query' }, { label: 'Blocked by' }]}>
            {e.blocked!.map((b, i) => <tr key={i}><td style={numTd}>{b.waiting_seconds}s</td><td style={td}><Mono>{b.blocked_query}</Mono></td><td style={td}>pid {b.blocking_pid}: <Mono>{b.blocking_query}</Mono></td></tr>)}
          </Table>
        )}
      </Section>
      <Section title="Long-running work" sub="Active queries over 10 s and transactions left open over 30 s.">
        {e.longRunning!.length === 0 ? <NoData text="No long-running queries or open transactions." /> : (
          <Table minWidth={760} head={[{ label: 'PID', right: true }, { label: 'App / role' }, { label: 'State' }, { label: 'Running', right: true }, { label: 'Waiting on' }, { label: 'Query' }]}>
            {e.longRunning!.map((q) => <tr key={q.pid}><td style={numTd}>{q.pid}</td><td style={td}><Mono>{q.application}</Mono><div style={{ fontSize: 11, color: colors.inkSoft }}>{q.role}</div></td><td style={td}>{q.state}</td><td style={numTd}>{q.seconds ?? q.tx_seconds ?? '-'}s</td><td style={td}>{q.wait_event ? `${q.wait_event_type}: ${q.wait_event}` : '-'}</td><td style={{ ...td, maxWidth: 380 }}><Mono>{q.query}</Mono></td></tr>)}
          </Table>
        )}
      </Section>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
        <Section title="Server settings" sub="Key tuning parameters">
          <Table minWidth={280} head={[{ label: 'Setting' }, { label: 'Value' }]}>{Object.entries(e.settings || {}).map(([k, v]) => <tr key={k}><td style={td}><Mono>{k}</Mono></td><td style={td}>{v}</td></tr>)}</Table>
        </Section>
        <Section title="Replication & extensions">
          {e.replication!.length === 0 ? <p style={{ margin: '0 0 12px', fontSize: 12.5, color: colors.inkSoft }}>No streaming replicas attached to this server.</p> : (
            <Table minWidth={320} head={[{ label: 'Standby' }, { label: 'State' }, { label: 'Lag', right: true }]}>{e.replication!.map((r, i) => <tr key={i}><td style={td}><Mono>{r.application_name}</Mono> {r.client}</td><td style={td}>{r.state} ({r.sync_state})</td><td style={numTd}>{r.lag_bytes === null ? '-' : fmtBytes(r.lag_bytes)}</td></tr>)}</Table>
          )}
          <p style={{ ...sectionSubStyle, marginTop: 12 }}>Extensions: {(e.extensions || []).map((x) => `${x.name} ${x.version}`).join(', ') || 'none'}</p>
        </Section>
      </div>
    </>
  );
}

function ServersTab({ d }: { d: DbMonitorData }) {
  const h = d.host; const lb = d.loadBalancer;
  const memPct = (100 * h.memory.usedBytes) / h.memory.totalBytes;
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12, marginBottom: 16 }}>
        <Stat icon={Server} label="Host" value={<span style={{ fontSize: 16 }}>{h.hostname}</span>} sub={`${h.platform} · up ${fmtDuration(h.uptimeSeconds)}`} />
        <Stat icon={Cpu} label="CPU load" value={fmtPct(h.loadPct, 0)} sub={`${h.loadAvg.map((x) => x.toFixed(2)).join(' / ')} on ${h.cpuCount} cores`} color={(h.loadPct || 0) >= 100 ? '#DC2626' : (h.loadPct || 0) >= 70 ? '#D97706' : undefined} />
        <Stat icon={MemoryStick} label="Memory" value={fmtPct(memPct, 0)} sub={`${fmtBytes(h.memory.usedBytes)} of ${fmtBytes(h.memory.totalBytes)}`} color={memPct >= 92 ? '#DC2626' : memPct >= 80 ? '#D97706' : undefined} />
        <Stat icon={Activity} label="This API process" value={fmtBytes(h.process.rssBytes)} sub={`pid ${h.process.pid} · node ${h.node}`} />
      </div>
      <Section title="Disks" sub="Free space on the application server (where the PM2 apps and their logs live).">
        <Table minWidth={520} head={[{ label: 'Mount' }, { label: 'Usage' }, { label: 'Used', right: true }, { label: 'Free', right: true }, { label: 'Size', right: true }]}>
          {h.disks.map((k) => <tr key={k.mount}><td style={td}><Mono>{k.mount}</Mono><div style={{ fontSize: 11, color: colors.inkSoft }}>{k.filesystem}</div></td><td style={{ ...td, width: 200 }}><div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><div style={{ flex: 1 }}><Bar pct={k.pct} warnAt={75} critAt={90} /></div><span style={{ fontSize: 11.5 }}>{k.pct}%</span></div></td><td style={numTd}>{fmtBytes(k.usedBytes)}</td><td style={numTd}>{fmtBytes(k.availBytes)}</td><td style={numTd}>{fmtBytes(k.totalBytes)}</td></tr>)}
        </Table>
      </Section>
      <Section title="Application processes (PM2)" sub="Every hub and embedded backend on this server, tagged PRD or DEV by name.">
        {!d.pm2.available ? <p style={{ margin: 0, fontSize: 12.5, color: colors.inkSoft }}>{d.pm2.error}</p> : (
          <Table minWidth={820} head={[{ label: 'Process' }, { label: 'Env' }, { label: 'Status' }, { label: 'CPU', right: true }, { label: 'Memory', right: true }, { label: 'Uptime', right: true }, { label: 'Restarts', right: true }, { label: 'Mode' }]}>
            {d.pm2.processes.map((p) => (
              <tr key={p.name}>
                <td style={td}><Mono>{p.name}</Mono></td><td style={td}><EnvTag env={p.env} /></td>
                <td style={td}><Pill color={p.status === 'online' ? colors.green : '#DC2626'}>{p.status}</Pill></td>
                <td style={numTd}>{p.cpu === null ? '-' : `${p.cpu}%`}</td><td style={numTd}>{fmtBytes(p.memoryBytes)}</td>
                <td style={numTd}>{p.uptimeMs ? fmtDuration(p.uptimeMs / 1000) : '-'}</td>
                <td style={{ ...numTd, color: p.restarts > 10 ? '#D97706' : undefined }}>{p.restarts}</td>
                <td style={td}>{p.mode === 'cluster_mode' ? `cluster x${p.instances}` : 'fork'}</td>
              </tr>
            ))}
          </Table>
        )}
      </Section>
      <Section title="Load balancing & routing (nginx)" sub="How requests reach the backends: upstream pools, route prefixes and a live health probe of every target.">
        {!lb.available && <p style={{ margin: '0 0 12px', fontSize: 12.5, color: colors.inkSoft, display: 'flex', gap: 6 }}><GitBranch size={14} /> {lb.error} (the API process runs as a user that cannot read /etc/nginx).</p>}
        {lb.upstreams.length > 0 && (
          <Table minWidth={520} head={[{ label: 'Upstream pool' }, { label: 'Method' }, { label: 'Servers' }]}>
            {lb.upstreams.map((u) => <tr key={u.name}><td style={td}><Mono>{u.name}</Mono></td><td style={td}>{u.method}</td><td style={td}>{u.servers.map((s) => <div key={s.address}><Mono>{s.address}</Mono> {s.options && <span style={{ color: colors.inkSoft, fontSize: 11 }}>{s.options}</span>}</div>)}</td></tr>)}
          </Table>
        )}
        {lb.upstreams.length === 0 && lb.available && <p style={{ margin: '0 0 12px', fontSize: 12.5, color: colors.inkSoft }}>No <Mono>upstream</Mono> pools are defined: nginx proxies each prefix to a single backend process (no multi-server load balancing). Throughput is scaled per process, so PM2 cluster mode above is the lever.</p>}
        {lb.backends.length > 0 && (
          <div style={{ marginTop: 8 }}>
            <Table minWidth={620} head={[{ label: 'Backend' }, { label: 'TCP' }, { label: 'Health (/api/health)' }, { label: 'Serves' }]}>
              {lb.backends.map((b) => (
                <tr key={`${b.host}:${b.port}`}>
                  <td style={td}><Mono>{b.host}:{b.port}</Mono></td>
                  <td style={td}><Pill color={b.tcp.ok ? colors.green : '#DC2626'}>{b.tcp.ok ? `up ${b.tcp.ms}ms` : b.tcp.error || 'down'}</Pill></td>
                  <td style={td}>{b.http ? <Pill color={b.http.ok ? colors.green : '#D97706'}>{b.http.ok ? `${b.http.status} · ${b.http.ms}ms` : b.http.error || `HTTP ${b.http.status}`}</Pill> : <span style={{ color: colors.inkSoft }}>n/a</span>}</td>
                  <td style={{ ...td, fontSize: 11.5, color: colors.inkSoft }}>{b.usedBy.join(', ')}</td>
                </tr>
              ))}
            </Table>
          </div>
        )}
        {lb.routes.length > 0 && (
          <details style={{ marginTop: 14 }}>
            <summary style={{ cursor: 'pointer', fontSize: 12.5, fontFamily: fonts.sansSemiBold, fontWeight: fontWeights.sansSemiBold }}>All proxy routes ({lb.routes.length})</summary>
            <Table minWidth={620} head={[{ label: 'Host' }, { label: 'Path' }, { label: 'Forwards to' }]}>
              {lb.routes.map((r, i) => <tr key={i}><td style={td}>{r.server}</td><td style={td}><Mono>{r.path}</Mono></td><td style={td}><Mono>{r.target}</Mono></td></tr>)}
            </Table>
          </details>
        )}
        <p style={{ ...sectionSubStyle, marginTop: 12 }}>Login runs on a separate AWS Lambda behind API Gateway (auto-scaled by AWS, not visible from this server).</p>
      </Section>
    </>
  );
}

// ---- page ----------------------------------------------------------------------------------------------------------------
function DbDashboard() {
  const router = useRouter();
  const params = useSearchParams();
  const { access } = useAuth();
  const allowed = access?.accessLevel === 'Super Admin' || access?.accessLevel === 'Admin';
  const tab = (TABS.find((t) => t.id === params.get('tab'))?.id || 'overview') as Tab;
  const envParam = params.get('env');
  const [env, setEnvState] = useState<EnvName>(envParam === 'dev' ? 'dev' : 'prd');
  const [data, setData] = useState<DbMonitorData | null>(null);
  const [history, setHistory] = useState<SizePoint[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [auto, setAuto] = useState(true);

  const load = useCallback(async (refresh = false) => {
    setLoading(true);
    const r = await getDbMonitor(refresh);
    if (r.ok) { setData(r.data); setError(''); } else setError(r.error);
    setLoading(false);
  }, []);
  useEffect(() => { if (allowed) { load(); getDbSizeHistory().then((r) => { if (r.ok) setHistory(r.points); }); } }, [allowed, load]);
  useEffect(() => {
    if (!allowed || !auto) return;
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(); }, REFRESH_MS);
    return () => clearInterval(t);
  }, [allowed, auto, load]);

  const go = (next: { tab?: Tab; env?: EnvName }) => {
    const t = next.tab || tab; const e = next.env || env;
    if (next.env) setEnvState(next.env);
    router.replace(`/db-dashboard/?tab=${t}&env=${e}`);
  };

  if (access && !allowed) {
    return <div style={{ maxWidth: 520, margin: '60px auto', padding: 20 }}><div style={cardStyle}><EmptyState icon={ShieldAlert} title="DB Dashboard is for Admins only" hint="Ask a Super Admin if you need access." /></div></div>;
  }
  const current = data?.environments[env];

  return (
    <div style={{ maxWidth: 1240, margin: '0 auto', padding: '22px 20px 60px' }}>
      <AdminStyles />
      <button type="button" onClick={() => router.push('/')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: 'none', background: 'none', cursor: 'pointer', color: colors.inkSoft, fontSize: 12.5, padding: 0, marginBottom: 8 }}><ArrowLeft size={14} /> Home</button>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 240 }}>
          <h1 style={{ margin: 0, fontSize: 24, fontFamily: fonts.sansBold, fontWeight: fontWeights.sansBold, color: colors.ink }}>DB Dashboard</h1>
          <p style={{ ...sectionSubStyle, fontSize: 13, marginTop: 4 }}>Postgres health, storage per app, optimization, connections, servers and load balancing - PRD and DEV. Read-only.</p>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: colors.inkSoft, cursor: 'pointer' }}><input type="checkbox" checked={auto} onChange={(ev) => setAuto(ev.target.checked)} /> Auto-refresh 30s</label>
        <button type="button" onClick={() => load(true)} disabled={loading} style={{ ...primaryBtnStyle, opacity: loading ? 0.7 : 1 }}>{loading ? <Spinner light size={14} /> : <RefreshCw size={15} />} Refresh</button>
      </div>
      {data && <p style={{ ...sectionSubStyle, marginTop: 6 }}>Updated {timeAgo(data.generatedAt)}{data.cached ? ' (cached)' : ''}. Served by the {ENV_LABEL[data.ownEnvironment]} backend.</p>}

      {error && !data && <div style={{ ...cardStyle, marginTop: 16 }}><EmptyState icon={ShieldAlert} title={error} hint="This page needs the hub backend with the db-monitor route deployed (see backend/dbMonitor.js)." /></div>}
      {!data && !error && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, marginTop: 18 }}>{[0, 1].map((i) => <Skeleton key={i} height={150} radius={16} />)}</div>}

      {data && (
        <>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', margin: '18px 0' }}>
            <EnvSummaryCard e={data.environments.prd} active={env === 'prd'} onPick={() => go({ env: 'prd' })} />
            <EnvSummaryCard e={data.environments.dev} active={env === 'dev'} onPick={() => go({ env: 'dev' })} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4, borderBottom: `1px solid ${colors.border}`, marginBottom: 18, overflowX: 'auto' }}>
            {TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" onClick={() => go({ tab: id })} aria-current={tab === id ? 'page' : undefined} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '10px 14px', border: 'none', background: 'none', cursor: 'pointer', marginBottom: -1, whiteSpace: 'nowrap', borderBottom: `2px solid ${tab === id ? colors.rust : 'transparent'}`, color: tab === id ? colors.rust : colors.inkSoft, fontSize: 13, fontFamily: fonts.sansSemiBold, fontWeight: fontWeights.sansSemiBold }}>
                <Icon size={15} /> {label}
              </button>
            ))}
            {tab !== 'servers' && <span style={{ marginLeft: 'auto', paddingLeft: 12 }}><span style={{ fontSize: 11.5, color: colors.inkSoft, marginRight: 8 }}>Showing</span>{(['prd', 'dev'] as EnvName[]).map((x) => <button key={x} type="button" onClick={() => go({ env: x })} style={{ ...chipStyle(env === x, ENV_COLOR[x]), marginLeft: 4 }}>{ENV_LABEL[x]}</button>)}</span>}
          </div>

          <div className="ac-fade" key={`${tab}-${env}`}>
            {tab === 'overview' && current && <OverviewTab d={data} e={current} history={history} setTab={(t) => go({ tab: t })} />}
            {tab === 'storage' && current && <StorageTab e={current} />}
            {tab === 'optimize' && current && <OptimizeTab e={current} />}
            {tab === 'activity' && current && <ActivityTab e={current} />}
            {tab === 'servers' && <ServersTab d={data} />}
          </div>
        </>
      )}
    </div>
  );
}

export default function DbDashboardPage() {
  return (
    <Suspense fallback={null}>
      <DbDashboard />
    </Suspense>
  );
}
