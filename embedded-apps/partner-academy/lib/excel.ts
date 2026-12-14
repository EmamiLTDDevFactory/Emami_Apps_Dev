import type { Master } from './types';
import type { ImportRow } from './api';

type Cell = string | number | null | undefined;
type Sheet = { name: string; rows: Record<string, Cell>[]; widths?: number[] };

async function xlsx() {
  return import('xlsx');
}

/** Download a workbook. Each sheet: rows of { header: value }. */
export async function exportWorkbook(fileName: string, sheets: Sheet[]) {
  const X = await xlsx();
  const wb = X.utils.book_new();
  for (const s of sheets) {
    const ws = X.utils.json_to_sheet(s.rows.length ? s.rows : [{ '': 'No rows' }]);
    const headers = Object.keys(s.rows[0] || {});
    ws['!cols'] = (s.widths || headers.map((h) => Math.min(48, Math.max(12, h.length + 4, ...s.rows.slice(0, 200).map((r) => String(r[h] ?? '').length + 2))))).map((wch) => ({ wch }));
    if (headers.length) ws['!autofilter'] = { ref: X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(1, s.rows.length), c: headers.length - 1 } }) };
    X.utils.book_append_sheet(wb, ws, s.name.slice(0, 31));
  }
  X.writeFile(wb, fileName, { compression: true });
}

export const TEMPLATE_HEADERS = ['Full Name', 'Organisation Name', 'Email ID', 'Mobile Number', 'Emami Contact Name'] as const;

export async function downloadTemplate(master: Master) {
  const typeName = (id?: string | null) => master.ptype.find((t) => t.id === id)?.name || '';
  const deptName = (id?: string) => master.dept.find((d) => d.id === id)?.name || '';
  const orgs = master.org.filter((o) => o.active);
  const sample = orgs[0];
  await exportWorkbook('Partner_Academy_Learner_Template.xlsx', [
    { name: 'Learners', rows: [{ 'Full Name': 'Sample Name (delete this row)', 'Organisation Name': sample?.name || '', 'Email ID': sample ? `name@${sample.domains[0] || 'company.com'}` : 'name@company.com', 'Mobile Number': '9876543210', 'Emami Contact Name': master.spoc.find((s) => s.active)?.name || '' }], widths: [28, 30, 32, 16, 26] },
    { name: 'Organisations', rows: orgs.map((o) => ({ 'Organisation Name': o.name, 'Type of Partner': typeName(o.ptypeId), 'Allowed email domains': o.domains.map((d) => `@${d}`).join(', ') })) },
    { name: 'Emami Contacts', rows: master.spoc.filter((s) => s.active).map((s) => ({ 'Emami Contact Name': s.name, Department: deptName(s.deptId), Email: s.email || '', Phone: s.phone || '' })) },
    { name: 'Instructions', rows: [
      { Step: 1, Instruction: 'Fill one row per learner in the Learners sheet. Keep the column headings as they are.' },
      { Step: 2, Instruction: 'Organisation Name and Emami Contact Name must match the names in the Organisations and Emami Contacts sheets exactly.' },
      { Step: 3, Instruction: "The Email ID must be the learner's official email on one of the organisation's allowed domains. Personal email IDs (Gmail, Yahoo, Outlook...) are refused." },
      { Step: 4, Instruction: 'Mobile Number is optional: 10 digits.' },
      { Step: 5, Instruction: 'An Email ID that already exists updates that learner instead of adding a new one.' },
    ], widths: [8, 120] },
  ]);
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');
const ALIASES: Record<keyof ImportRow, string[]> = {
  name: ['fullname', 'name', 'learnername', 'employeename'],
  org: ['organisationname', 'organizationname', 'organisation', 'organization', 'vendor', 'company', 'orgname'],
  email: ['emailid', 'email', 'emailaddress', 'officialemail', 'officialemailid'],
  phone: ['mobilenumber', 'mobile', 'phone', 'phonenumber', 'mobileno', 'contactnumber'],
  spoc: ['emamicontactname', 'emamicontact', 'spoc', 'spocname', 'emamispoc'],
};

/** First sheet (or "Learners") -> import rows. Header names are matched loosely. */
export async function parseLearnerFile(file: File): Promise<ImportRow[]> {
  const X = await xlsx();
  const wb = X.read(await file.arrayBuffer(), { type: 'array' });
  const sheetName = wb.SheetNames.find((n) => /learner/i.test(n)) || wb.SheetNames[0];
  const rows = X.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[sheetName], { defval: '', raw: false });
  const out: ImportRow[] = [];
  for (const r of rows) {
    const keys = Object.keys(r);
    const pick = (field: keyof ImportRow) => {
      const k = keys.find((h) => ALIASES[field].includes(norm(h)));
      return k ? String(r[k] ?? '').trim() : '';
    };
    const row: ImportRow = { name: pick('name'), org: pick('org'), email: pick('email'), phone: pick('phone'), spoc: pick('spoc') };
    if (/delete this row/i.test(row.name)) continue;
    if (Object.values(row).every((v) => !v)) continue;
    out.push(row);
  }
  return out;
}
