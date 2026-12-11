/**
 * Lightweight vendor-master search - hits the server's own cached VendSet search endpoint
 * (backend/capex.js + capexVendorCache.js) instead of downloading the whole ~57k-row vendor
 * master into the browser (the old approach, since SAP's own gateway ignores $filter/$top on
 * this entity set). Deliberately its own tiny module, not added to lib/api.ts, since that file
 * only ever does generic OData passthrough and this is one specific custom route.
 */
import { apiBase, ApiError } from './api';

const HUB_TOKEN_KEY = 'emami_apps_session_token';
const hubToken = (): string => {
  try { return window.localStorage.getItem(HUB_TOKEN_KEY) || ''; } catch { return ''; }
};

export interface VendorHit { lifnr: string; name: string }

export async function searchVendors(term: string): Promise<VendorHit[]> {
  let res: Response;
  try {
    res = await fetch(`${apiBase()}/vendors/search?q=${encodeURIComponent(term)}`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${hubToken()}` },
      cache: 'no-store',
    });
  } catch {
    throw new ApiError('The Emami Apps server could not be reached. Check your connection and try again.', 0);
  }
  const text = await res.text();
  let json: { rows?: VendorHit[]; error?: string } = {};
  if (text) { try { json = JSON.parse(text); } catch { /* not JSON */ } }
  if (!res.ok) throw new ApiError(json.error || `Request failed (${res.status}).`, res.status);
  return json.rows ?? [];
}
