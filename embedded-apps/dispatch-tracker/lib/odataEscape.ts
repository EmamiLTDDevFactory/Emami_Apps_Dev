/** OData string literals escape a single quote by doubling it (same approach as
 * fm-po-deviation/src/lib/sapClient.ts). Wrap every value interpolated inside '...' in a
 * $filter or an entity key so a quote in user input cannot break out of the literal (VAPT round 1).
 * Values without an apostrophe come back unchanged, so existing URLs stay byte-identical. */
export function escapeODataString(value: unknown): string {
  return String(value).replace(/'/g, "''");
}
