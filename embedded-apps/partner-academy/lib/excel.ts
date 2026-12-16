import type { Master } from './types';
import type { ImportRow, MasterImport } from './api';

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

/* ---------------- Master Data bulk upload ---------------- */
const MASTER_SHEETS = { dept: 'Departments', ptype: 'Types of Partner', spoc: 'Emami Contacts', org: 'Organisations' } as const;
const MASTER_ALIASES: Record<string, string[]> = {
  name: ['name', 'departmentname', 'department', 'typeofpartner', 'partnertype', 'type', 'emamicontactname', 'contactname', 'spocname', 'organisationname', 'organizationname', 'organisation', 'organization'],
  dept: ['department', 'departmentname', 'dept'],
  email: ['email', 'emailid', 'emailaddress'],
  phone: ['phone', 'mobile', 'mobilenumber', 'phonenumber', 'contactnumber'],
  ptype: ['typeofpartner', 'partnertype', 'type'],
  domains: ['allowedemaildomains', 'emaildomains', 'domains', 'officialemaildomains', 'domain'],
  active: ['active', 'status', 'activeyesno'],
};

/** Current master data as an editable workbook: change rows, add rows, upload it back. */
export async function downloadMasterTemplate(master: Master) {
  const typeName = (id?: string | null) => master.ptype.find((t) => t.id === id)?.name || '';
  const deptName = (id?: string) => master.dept.find((d) => d.id === id)?.name || '';
  const yn = (a: boolean) => (a ? 'Yes' : 'No');
  await exportWorkbook('Partner_Academy_Master_Data.xlsx', [
    { name: 'Instructions', rows: [
      { Step: 1, Instruction: 'Each sheet holds one master list with what is set up today. Edit a row to change it, add a row to create a new item. Keep the sheet names and column headings.' },
      { Step: 2, Instruction: 'Rows are matched by Name: a name that already exists updates that item, a new name adds one. Items are never deleted: set Active to No instead.' },
      { Step: 3, Instruction: 'Order: Departments, then Types of Partner, then Emami Contacts, then Organisations. A department or type added in this file can be used by a contact or organisation in the same file.' },
      { Step: 4, Instruction: 'Emami Contacts: Department must match a department name. Phone is optional (10 digits).' },
      { Step: 5, Instruction: 'Organisations: Allowed email domains, comma separated (vendor.com, vendor.co.in). Personal domains (gmail, yahoo, outlook...) are refused.' },
      { Step: 6, Instruction: 'Active: Yes or No. Left blank, a new item is active and an existing one keeps its status.' },
      { Step: 7, Instruction: 'Everything is checked first. If any row has an error nothing is saved, so fix the file and upload again.' },
    ], widths: [8, 130] },
    { name: MASTER_SHEETS.dept, rows: master.dept.length ? master.dept.map((x) => ({ 'Department Name': x.name, Active: yn(x.active) })) : [{ 'Department Name': '', Active: '' }], widths: [36, 10] },
    { name: MASTER_SHEETS.ptype, rows: master.ptype.length ? master.ptype.map((x) => ({ 'Type of Partner': x.name, Active: yn(x.active) })) : [{ 'Type of Partner': '', Active: '' }], widths: [36, 10] },
    { name: MASTER_SHEETS.spoc, rows: master.spoc.length ? master.spoc.map((x) => ({ 'Emami Contact Name': x.name, Department: deptName(x.deptId), Email: x.email || '', Phone: x.phone || '', Active: yn(x.active) })) : [{ 'Emami Contact Name': '', Department: '', Email: '', Phone: '', Active: '' }], widths: [30, 28, 34, 16, 10] },
    { name: MASTER_SHEETS.org, rows: master.org.length ? master.org.map((x) => ({ 'Organisation Name': x.name, 'Type of Partner': typeName(x.ptypeId), 'Allowed email domains': x.domains.join(', '), Active: yn(x.active) })) : [{ 'Organisation Name': '', 'Type of Partner': '', 'Allowed email domains': '', Active: '' }], widths: [34, 24, 44, 10] },
  ]);
}

/** Reads the four master sheets (matched loosely by name). Sheets that are missing come back empty. */
export async function parseMasterFile(file: File): Promise<MasterImport> {
  const X = await xlsx();
  const wb = X.read(await file.arrayBuffer(), { type: 'array' });
  const find = (re: RegExp) => wb.SheetNames.find((n) => re.test(n));
  const sheetOf: Record<keyof MasterImport, string | undefined> = {
    dept: find(/^dep/i), ptype: find(/type/i), spoc: find(/contact|spoc/i), org: find(/^org/i),
  };
  const read = (kind: keyof MasterImport, fields: string[]) => {
    const sn = sheetOf[kind];
    if (!sn) return [];
    const rows = X.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[sn], { defval: '', raw: false });
    return rows.map((r) => {
      const keys = Object.keys(r);
      const used = new Set<string>();
      const out: Record<string, string> = {};
      // the name column is the first heading; other fields by alias (so "Department" on the contacts sheet is the dept, not the name)
      const nameKey = keys[0];
      out.name = nameKey ? String(r[nameKey] ?? '').trim() : '';
      if (nameKey) used.add(nameKey);
      for (const f of fields) {
        const k = keys.find((h) => !used.has(h) && MASTER_ALIASES[f].includes(norm(h)));
        if (k) used.add(k);
        out[f] = k ? String(r[k] ?? '').trim() : '';
      }
      const filled = Object.values(out).some(Boolean);
      // __rowNum__ is SheetJS's 0-based sheet row: report the row number the user sees in Excel
      const rowNum = (r as { __rowNum__?: number }).__rowNum__;
      return filled ? { ...out, row: typeof rowNum === 'number' ? rowNum + 1 : 0 } : null;
    }).filter((o): o is Record<string, string> & { row: number } => !!o);
  };
  return {
    dept: read('dept', ['active']) as unknown as MasterImport['dept'],
    ptype: read('ptype', ['active']) as unknown as MasterImport['ptype'],
    spoc: read('spoc', ['dept', 'email', 'phone', 'active']) as unknown as MasterImport['spoc'],
    org: read('org', ['ptype', 'domains', 'active']) as unknown as MasterImport['org'],
  };
}
