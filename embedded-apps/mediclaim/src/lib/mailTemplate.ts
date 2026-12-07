/**
 * Mail text of the "policy registered" mail that SAP sends after every submit / change. HR keeps an optional template here
 * (table MAILTPL of ZMEDICLAIM_SRV, see sap/zcl_ins_maint.abap); with no template saved SAP sends its built-in text unchanged.
 * Rows carry the UTF-8 text as base64 pieces (5 x 60 characters per row) so blanks, HTML and line breaks survive the gateway.
 */
import { blankRow, maintApi, type MaintRow } from './maint';

export interface MailTemplate { subject: string; body: string }

export const PLACEHOLDERS: { tag: string; text: string; sample: string }[] = [
  { tag: '{{Name}}', text: 'Employee name', sample: 'Anita Sharma' },
  { tag: '{{EmpId}}', text: 'Employee id', sample: '00012345' },
  { tag: '{{ReqNo}}', text: 'Request number', sample: '2026000123' },
  { tag: '{{Year}}', text: 'Policy year', sample: '2026-2027' },
  { tag: '{{SumBase}}', text: 'Base policy sum insured', sample: '500000.00' },
  { tag: '{{SumTopUp}}', text: 'Top-up sum insured', sample: '1000000.00' },
  { tag: '{{BasePremium}}', text: 'Base premium', sample: '18400.00' },
  { tag: '{{TopUpPremium}}', text: 'Top-up premium', sample: '6200.00' },
  { tag: '{{TotalPremium}}', text: 'Total premium', sample: '24600.00' },
  { tag: '{{EmployeeShare}}', text: "Employee's share", sample: '12300.00' },
  { tag: '{{EmployerShare}}', text: "Employer's share", sample: '12300.00' },
  { tag: '{{Members}}', text: 'Insured members with premium (one per line)', sample: '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Anita Sharma = Rs. 9200.00<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Rahul Sharma = Rs. 9200.00<br>' },
];

/** The text SAP sends today (ZCL_MEDI_BL=>BUILD_MAIL_HTML), as a starting point for editing. */
export const DEFAULT_SUBJECT = 'Medical Insurance - {{Name}}';
export const DEFAULT_BODY = `<html><body><br>
Dear {{Name}} ( {{EmpId}} ),<br><br>
Your request for medical insurance for the year {{Year}} is registered with No {{ReqNo}} . Please refer with this number in all future correspondences.<br><br>
Your Policy Structure for Base Policy sum of Rs.{{SumBase}} and Top Up policy sum of Rs.{{SumTopUp}} is as below:-<br><br>
{{Members}}
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Total Base premium = Rs. {{BasePremium}}<br>
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Top Up premium = Rs. {{TopUpPremium}}<br><br>
Employee Share is Rs. {{EmployeeShare}}<br><br>
Internal Referance No - {{ReqNo}}<br><br>
Note : This email is shared for your internal reference only.<br>
A detailed communication, along with the escalation matrix, will be shared once the enrollment process is completed. You will receive your e-card from ecard@fhpl.net shortly.<br><br>
With Regards<br>
HR Team.
</body></html>`;

export const MAX_BODY = 20000;
export const MAX_SUBJECT = 100;
const BLOCKED = /<\s*(script|iframe|object|embed|form)|javascript:|\son[a-z]+\s*=/i;

export function checkTemplate(t: MailTemplate): string {
  if (t.subject.length > MAX_SUBJECT || /[\r\n]/.test(t.subject)) return `The subject must be one line of up to ${MAX_SUBJECT} characters.`;
  if (t.body.length > MAX_BODY) return `The mail body is too long (${MAX_BODY} characters at most).`;
  if (BLOCKED.test(t.body)) return 'Scripts, forms, frames and event handlers are not allowed in the mail body.';
  return '';
}

const toB64 = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin);
};
const fromB64 = (b: string) => {
  if (!b) return '';
  const bin = atob(b);
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

function toRows(name: 'SUBJECT' | 'BODY', text: string): MaintRow[] {
  const b64 = text ? toB64(text) : '';
  const rows: MaintRow[] = [];
  for (let off = 0, seq = 0; off < b64.length; off += 300, seq++) {
    const r = { ...blankRow(), key1: name, key2: String(seq).padStart(4, '0') };
    const part = b64.slice(off, off + 300);
    (['val1', 'val2', 'val3', 'val4', 'val5'] as const).forEach((k, i) => { r[k] = part.slice(i * 60, i * 60 + 60); });
    rows.push(r);
  }
  return rows;
}

/** The saved template; empty strings when nothing is saved (SAP then uses its built-in text). */
export async function loadMailTemplate(): Promise<MailTemplate> {
  const rows = await maintApi.list('MAILTPL');
  const join = (n: string) =>
    rows.filter((r) => r.key1.toUpperCase() === n).sort((a, b) => a.key2.localeCompare(b.key2)).map((r) => r.val1 + r.val2 + r.val3 + r.val4 + r.val5).join('');
  return { subject: fromB64(join('SUBJECT')), body: fromB64(join('BODY')) };
}

/** Saves the template; a blank part is removed so SAP's built-in text is used for it again. */
export async function saveMailTemplate(t: MailTemplate): Promise<void> {
  const bad = checkTemplate(t);
  if (bad) throw new Error(bad);
  await maintApi.apply('MAILTPL', 'REPLACE', [...toRows('SUBJECT', t.subject.trim()), ...toRows('BODY', t.body.trim())]);
}

/** Back to the built-in mail text. */
export async function resetMailTemplate(): Promise<void> {
  await maintApi.apply('MAILTPL', 'DELETE', []);
}

/** Preview with sample values (SAP does the real fill-in on send). */
export function previewMail(text: string, html: boolean): string {
  return PLACEHOLDERS.reduce((acc, p) => acc.replace(new RegExp(p.tag.replace(/[{}]/g, '\\$&'), 'gi'), html || p.tag !== '{{Members}}' ? p.sample : 'Anita Sharma = Rs. 9200.00'), text);
}
