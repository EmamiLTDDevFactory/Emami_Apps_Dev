import { describe, it, expect } from 'vitest';
import { normalizeUser, normalizeDoa, normalizeConfig, normalizeVh, validateUser, validateDoa, validateConfig, validateVh, toRuleLike, type AdminUser, type AdminDoa, type AdminConfig, type AdminVh } from '../lib/admin';

const user = (o: Partial<AdminUser> = {}): AdminUser => ({ userid: 'U1', fullname: 'A', email: 'a@x.com', role: 'Unit Head', unit: 'UN13', isAdmin: false, isGlobal: false, active: true, isMould: false, plants: ['UN13'], ...o });
const doa = (o: Partial<AdminDoa> = {}): AdminDoa => ({ doaid: 'D1', capextype: 'IT', doctype: 'CPE', amountFrom: 0, amountTo: 100, waers: 'INR', rangeText: '', active: true, validFrom: '', validTo: '',
  chain: [{ role: 'Head', approver: 'U1', slaDays: 2, mandatory: true, evalReq: false }], ...o });
const config = (o: Partial<AdminConfig> = {}): AdminConfig => ({ param: 'PO_PURCH_ORG', value: 'CPD', remark: 'Purchasing org', masked: false, ...o });
const vhRow = (o: Partial<AdminVh> = {}): AdminVh => ({ zdomain: 'CAPEXTYPE', keyval: 'IT', textval: 'IT & Systems', sortorder: 10, active: true, ...o });

describe('maintenance rows from SAP (blank and zero values are dropped from the JSON)', () => {
  it('defaults a user', () => {
    const u = normalizeUser({ userid: 'X', fullname: 'N', email: 'n@x.com', role: 'R', active: 'X', plants: ['UN13'] });
    expect(u).toMatchObject({ unit: '', isAdmin: false, isGlobal: false, active: true, plants: ['UN13'] });
    expect(normalizeUser({ userid: 'Y' }).plants).toEqual([]);
  });
  it('defaults a DOA rule and orders the chain by seqnr', () => {
    const d = normalizeDoa({ doaid: 'D2', capextype: '*', chain: [{ seqnr: 2, role: 'B', slaDays: 3, mandatory: 'X' }, { seqnr: 1, role: 'A' }] });
    expect(d.amountFrom).toBe(0); expect(d.active).toBe(false); expect(d.doctype).toBe(''); expect(d.waers).toBe('INR');
    expect(d.chain.map((c) => c.role)).toEqual(['A', 'B']);
    expect(d.chain[1]).toMatchObject({ slaDays: 3, mandatory: true, evalReq: false });
  });
  it('defaults a config parameter, and a masked one', () => {
    expect(normalizeConfig({ param: 'A' })).toMatchObject({ value: '', remark: '', masked: false });
    expect(normalizeConfig({ param: 'SOME_API_KEY', masked: 'X' }).masked).toBe(true);
  });
  it('defaults a value help row, including the string-sortorder case SAP sends', () => {
    expect(normalizeVh({ zdomain: 'CAPEXTYPE', keyval: 'IT' })).toMatchObject({ sortorder: 0, active: false, textval: '' });
    expect(normalizeVh({ zdomain: 'CAPEXTYPE', keyval: 'IT', active: 'X' }).active).toBe(true);
    expect(normalizeVh({ zdomain: 'CAPEXTYPE', keyval: 'IT', sortorder: '10' }).sortorder).toBe(10);
  });
});

describe('validateUser', () => {
  it('accepts a good user', () => expect(validateUser(user(), true, [])).toBe(''));
  it('needs the basics and a real e-mail', () => {
    expect(validateUser(user({ fullname: '' }), true, [])).toMatch(/required/);
    expect(validateUser(user({ email: 'nope' }), true, [])).toMatch(/valid e-mail/);
  });
  it('refuses a duplicate id on add, and a second active user with the same e-mail (any case)', () => {
    expect(validateUser(user(), true, [user()])).toMatch(/already exists/);
    expect(validateUser(user({ userid: 'U2', email: 'A@X.com' }), true, [user()])).toMatch(/already belongs/);
    expect(validateUser(user({ userid: 'U2', email: 'A@X.com', active: false }), true, [user()])).toBe('');
  });
  it('editing yourself is not a clash; a non-global user needs a plant', () => {
    expect(validateUser(user(), false, [user()])).toBe('');
    expect(validateUser(user({ plants: [] }), false, [])).toMatch(/plant/);
    expect(validateUser(user({ plants: [], isGlobal: true }), false, [])).toBe('');
  });
});

describe('validateDoa', () => {
  it('accepts a good rule', () => expect(validateDoa(doa(), [])).toBe(''));
  it('active rules need CPE or BUD; inactive legacy rules may have none', () => {
    expect(validateDoa(doa({ doctype: '' }), [])).toMatch(/document type/);
    expect(validateDoa(doa({ doctype: '', active: false }), [])).toBe('');
  });
  it('checks amounts, dates and the chain', () => {
    expect(validateDoa(doa({ amountFrom: 50, amountTo: 10 }), [])).toMatch(/upper amount/);
    expect(validateDoa(doa({ validFrom: '2026-04-01', validTo: '2026-03-01' }), [])).toMatch(/Valid to/);
    expect(validateDoa(doa({ chain: [] }), [])).toMatch(/at least one/);
    expect(validateDoa(doa({ chain: [{ role: ' ', approver: '', slaDays: 1, mandatory: true, evalReq: false }] }), [])).toMatch(/needs a role/);
  });
  it('blocks an overlapping active rule of the same type, not another type or an inactive one', () => {
    const other = doa({ doaid: 'D2', amountFrom: 50, amountTo: 200 });
    expect(validateDoa(doa(), [other])).toMatch(/D2/);
    expect(validateDoa(doa(), [{ ...other, capextype: 'MOULDS' }])).toBe('');
    expect(validateDoa(doa(), [{ ...other, active: false }])).toBe('');
    expect(validateDoa(doa({ amountFrom: 0, amountTo: 100 }), [doa({ doaid: 'D2', amountFrom: 101, amountTo: 200 })])).toBe('');
  });
});

describe('validateConfig', () => {
  it('accepts a good parameter', () => expect(validateConfig(config(), true, [])).toBe(''));
  it('needs a valid name and refuses PROXY_*', () => {
    expect(validateConfig(config({ param: '' }), true, [])).toMatch(/required/);
    expect(validateConfig(config({ param: 'bad name!' }), true, [])).toMatch(/letters, numbers/);
    expect(validateConfig(config({ param: 'PROXY_SECRET' }), true, [])).toMatch(/cannot be maintained/);
    expect(validateConfig(config({ param: 'PROXY_USERS' }), true, [])).toMatch(/cannot be maintained/);
  });
  it('refuses a duplicate param on add, and a typo on edit', () => {
    expect(validateConfig(config(), true, [config()])).toMatch(/already exists/);
    expect(validateConfig(config({ param: 'NEW_ONE' }), false, [config()])).toMatch(/does not exist/);
    expect(validateConfig(config(), false, [config()])).toBe('');
  });
  it('allows a value over 60 chars to be rejected, and a masked row with an empty value on edit', () => {
    expect(validateConfig(config({ value: 'x'.repeat(61) }), true, [])).toMatch(/60 characters/);
    expect(validateConfig(config({ masked: true, value: '' }), false, [config({ masked: true, value: '' })])).toBe('');
  });
});

describe('validateVh', () => {
  it('accepts a good entry', () => expect(validateVh(vhRow(), true, [])).toBe(''));
  it('refuses PLANT, and missing key or text', () => {
    expect(validateVh(vhRow({ zdomain: 'PLANT' }), true, [])).toMatch(/PLANT/);
    expect(validateVh(vhRow({ keyval: '' }), true, [])).toMatch(/Key is required/);
    expect(validateVh(vhRow({ textval: '' }), true, [])).toMatch(/Text is required/);
  });
  it('checks sortorder range', () => {
    expect(validateVh(vhRow({ sortorder: -1 }), true, [])).toMatch(/Sort order/);
    expect(validateVh(vhRow({ sortorder: 1000 }), true, [])).toMatch(/Sort order/);
  });
  it('refuses a duplicate domain+key on add, and a typo on edit', () => {
    expect(validateVh(vhRow(), true, [vhRow()])).toMatch(/already exists/);
    expect(validateVh(vhRow({ keyval: 'NEW' }), false, [vhRow()])).toMatch(/does not exist/);
    expect(validateVh(vhRow(), false, [vhRow()])).toBe('');
  });
});

describe('simulator shape', () => {
  it('maps the chain to what resolveDOA reads', () => {
    const r = toRuleLike(doa());
    expect(r).toMatchObject({ Doaid: 'D1', Capextype: 'IT', Doctype: 'CPE', Active: 'X' });
    expect(r.chain?.[0]).toMatchObject({ Seqnr: '1', Role: 'Head', SlaDays: 2, Mandatory: 'X' });
  });
});
