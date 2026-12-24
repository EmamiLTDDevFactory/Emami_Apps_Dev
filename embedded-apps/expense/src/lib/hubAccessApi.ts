// Reads the signed-in person's hub-wide access level from the hub's central Manage Access
// system - same Postgres-reachable deployment (audit-capa-api.emamiapps.in) and endpoint shape
// payment-tracking/term-policy/po-followup/mediclaim's own hubAccessApi.ts already use for their
// per-app role (GET /access/me?email=...). This app only needs the hub-wide accessLevel, not a
// per-app role grant, since nothing has configured this app in Manage Access.
import axios from 'axios';

const ACCESS_API_HOST = 'https://audit-capa-api.emamiapps.in';

/** Same dev/prod split every other embedded app in this monorepo makes off the browser's own
 * hostname (see payment-tracking/src/lib/hubAccessApi.ts) - this app has no build-time env
 * injection of its own the way the hub's own accessApi.ts gets via EXPO_PUBLIC_ACCESS_API_URL,
 * so without this a Super Admin granted through dev.emamiapps.in's Manage Access would always
 * read back from prod's database instead and never show up here. */
function accessApiBase(): string {
  const isDev = typeof window !== 'undefined' && window.location.hostname.includes('dev');
  return `${ACCESS_API_HOST}${isDev ? '/dev-api' : ''}/api`;
}

interface AccessMeResponse {
  success: boolean;
  accessLevel?: string;
}

/** True when this email is a hub-wide Super Admin (emami_apps.authorized_users.access_level).
 * Fails closed (false) on any error, same convention as payment-tracking's
 * fetchPaymentTrackingAccess - a failed lookup never grants admin, it only ever leaves this
 * app's own SAP IsAdmin flag / QA allowlist (adminAccess.ts's resolveIsAdmin) as the ceiling. */
export async function isHubSuperAdmin(email: string): Promise<boolean> {
  try {
    const { data } = await axios.get<AccessMeResponse>(`${accessApiBase()}/access/me`, { params: { email } });
    return !!data?.success && data.accessLevel === 'Super Admin';
  } catch {
    return false;
  }
}
