// DB Dashboard data (backend/dbMonitor.js, GET /admin/db-monitor) — Super Admin / Admin only, same access API as the Admin Center.
import { authFetch } from './authFetch';

const ACCESS_API_URL =
  process.env.NEXT_PUBLIC_ACCESS_API_URL || process.env.NEXT_PUBLIC_AUTH_API_URL || 'http://localhost:4000/api';

export type EnvName = 'prd' | 'dev';
export interface DbAlert { level: 'critical' | 'warning' | 'info'; title: string; detail: string }
export interface AppStorage { app: string; mapped: boolean; schemas: string[]; tables: number; estRows: number; totalBytes: number; tableBytes: number; indexBytes: number; sharePct: number }
export interface SchemaStorage { schema: string; app: string | null; note: string | null; tables: number; estRows: number; totalBytes: number; tableBytes: number; indexBytes: number; sharePct: number }
export interface TableStat {
  schema: string; table: string; app: string | null; totalBytes: number; tableBytes: number; indexBytes: number; toastBytes: number;
  liveRows: number; deadRows: number; deadPct: number; seqScan: number; idxScan: number; inserts: number; updates: number; deletes: number;
  lastVacuum: string | null; lastAnalyze: string | null;
}
export interface DbEnvironment {
  env: EnvName; configured: boolean; error?: string; source?: string; queryMs?: number;
  status?: 'healthy' | 'attention' | 'critical'; score?: number; alerts?: DbAlert[];
  database?: string; version?: string; startedAt?: string; inRecovery?: boolean; sizeBytes?: number; userDataBytes?: number; statsResetAt?: string | null;
  connections?: { used: number; max: number; pct: number; thisDatabase: number; byState: Record<string, number>; idleInTx: number;
    byApp: { application: string; role: string; n: number; active: number; idle_in_tx: number }[] };
  throughput?: { cacheHitPct: number | null; commits: number; rollbacks: number; rollbackPct: number; deadlocks: number; tempFiles: number; tempBytes: number;
    rowsReturned: number; rowsFetched: number; inserts: number; updates: number; deletes: number };
  xidAge?: number; locks?: { waiting: number; total: number };
  blocked?: { blocked_pid: number; blocking_pid: number; waiting_seconds: number; blocked_query: string; blocking_query: string }[];
  longRunning?: { pid: number; role: string; application: string; state: string; seconds: number | null; tx_seconds: number | null; wait_event_type: string | null; wait_event: string | null; query: string }[];
  settings?: Record<string, string>; apps?: AppStorage[]; schemas?: SchemaStorage[]; tables?: TableStat[];
  optimization?: {
    reclaimableIndexBytes: number; duplicateIndexBytes: number; deadRows: number;
    bloat: { schema: string; table: string; liveRows: number; deadRows: number; deadPct: number; totalBytes: number; lastVacuum: string | null; fix: string }[];
    unusedIndexes: { schema: string; table: string; index: string; bytes: number; definition: string; fix: string }[];
    duplicateIndexes: { schema: string; table: string; indexes: string[]; bytes: number }[];
    seqScanHeavy: { schema: string; table: string; seqScan: number; idxScan: number; liveRows: number; totalBytes: number }[];
    neverVacuumed: { schema: string; table: string; liveRows: number; totalBytes: number; fix: string }[];
    lowCacheTables: { schema: string; table: string; hitPct: number; diskReads: number }[];
    slowQueries: { calls: number; total_seconds: number; mean_ms: number; max_ms: number; rows: number; query: string }[] | null;
  };
  replication?: { application_name: string; client: string; state: string; sync_state: string; lag_bytes: number | null; replay_lag: string | null }[];
  databases?: { name: string; size_bytes: number }[]; extensions?: { name: string; version: string }[];
}
export interface HostInfo {
  hostname: string; platform: string; uptimeSeconds: number; cpuCount: number; cpuModel: string | null; loadAvg: number[]; loadPct: number | null;
  memory: { totalBytes: number; freeBytes: number; usedBytes: number }; node: string; ownEnvironment: EnvName;
  disks: { filesystem: string; totalBytes: number; usedBytes: number; availBytes: number; pct: number; mount: string }[];
  process: { pid: number; uptimeSeconds: number; rssBytes: number; heapUsedBytes: number };
}
export interface Pm2Proc { name: string; env: EnvName; pid: number | null; status: string; restarts: number; unstableRestarts: number; uptimeMs: number | null; cpu: number | null; memoryBytes: number | null; mode: string | null; instances: number; cwd: string | null; nodeVersion: string | null }
export interface LoadBalancerInfo {
  available: boolean; error?: string;
  upstreams: { name: string; method: string; servers: { address: string; options: string }[]; file: string }[];
  routes: { server: string; path: string; target: string; file: string }[];
  backends: { host: string; port: number; usedBy: string[]; tcp: { ok: boolean; ms: number | null; error?: string }; http: { ok: boolean; status?: number; ms?: number; error?: string } | null }[];
}
export interface DbMonitorData {
  generatedAt: string; cached: boolean; ownEnvironment: EnvName;
  environments: Record<EnvName, DbEnvironment>; host: HostInfo;
  pm2: { available: boolean; error?: string; processes: Pm2Proc[] }; loadBalancer: LoadBalancerInfo;
}
export interface SizePoint { env: EnvName; at: string; dbBytes: number; schemaBytes: Record<string, number> }

export async function getDbMonitor(refresh = false): Promise<{ ok: true; data: DbMonitorData } | { ok: false; error: string }> {
  try {
    const res = await authFetch(`${ACCESS_API_URL}/admin/db-monitor${refresh ? '?refresh=1' : ''}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) return { ok: false, error: data?.error || 'Could not load the DB dashboard.' };
    return { ok: true, data };
  } catch {
    return { ok: false, error: 'Could not reach the server. Please try again.' };
  }
}

export async function getDbSizeHistory(days = 90): Promise<{ ok: true; points: SizePoint[] } | { ok: false; error: string }> {
  try {
    const res = await authFetch(`${ACCESS_API_URL}/admin/db-monitor/history?days=${days}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) return { ok: false, error: data?.error || 'Could not load size history.' };
    return { ok: true, points: data.points };
  } catch {
    return { ok: false, error: 'Could not reach the server.' };
  }
}
