// Extracted out of the original Expo app's create.tsx so Claim Detail (and any other screen that
// needs to re-derive an attachment's extension or re-check its allowed type) can reuse this
// without duplicating it — see the plan's slice 1 notes.

export const ALLOWED_ATTACHMENT_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv',
  'text/plain',
]);

export const ALLOWED_ATTACHMENT_EXTENSIONS = new Set(['pdf', 'png', 'jpg', 'jpeg', 'xls', 'xlsx', 'csv', 'txt']);
export const ALLOWED_ATTACHMENT_LABEL = 'PDF, PNG, JPG, JPEG, XLS, XLSX, CSV, TXT';

// SAP's stored Filename never includes an extension — used only to reconstruct one for
// resubmitted attachments, so the submit-time extension check has something valid to find instead
// of treating the whole extension-less name as one.
export const MIME_TO_EXTENSION: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'text/csv': 'csv',
  'text/plain': 'txt',
};

// Flat per-file cap shown in the UI. The earlier ~100KB real ceiling at the SAP gateway (which is
// why attachments used to be compressed before upload) has been raised at the gateway itself
// (2026-12-01, confirmed live up to several MB) - a plain reject-over-the-limit is enough now,
// no more client-side re-encoding/recompression needed.
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
export const MAX_ATTACHMENT_LABEL = '5 MB';
