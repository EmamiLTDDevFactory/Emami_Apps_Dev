const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../povarMailCore');

const order = (o) => ({ Grain: 'O', Aufnr: '000011533', Werks: 'UN13', Matnr: '000000000400008523', Maktx: 'NAVRATNA OIL 100ML', Charg: 'B1', Mblnr: '4900001', Budat: '/Date(1764460800000)/',
    Menge: '10000.000', Meins: 'EA', Rm: '60000', Pm: '30000', Perf: '5000', Oth: '0', Conv: '10000', Total: '105000', ActPc: '10.5', StdPc: '10', DiffPct: '-5.00', VarVal: '5000',
    CkPc: '10.4', CkDiffPct: '-0.96', CkVarVal: '1000', CkStatus: 'FR', Vprsv: 'S', Flag: '', Msg: '', ...o });
const comp = (o) => ({ Grain: 'C', Matnr: '151021908', Maktx: 'BOTTLE 100ML', Cat: 'P', Menge: '10000', Meins: 'EA', ActPc: '2.5', StdPc: '2.2', DiffPct: '-13.64', VarVal: '3000', Total: '25000', Flag: '', Msg: '', ...o });

test('filter: plants or-ed, the day as both dates, created/changed date type', () => {
    assert.equal(C.ordersFilter(['un13', 'UN13', 'UN15'], '2026-11-29'), "(Werks eq 'UN13' or Werks eq 'UN15') and DateFrom eq datetime'2026-11-29T00:00:00' and DateTo eq datetime'2026-11-29T00:00:00' and DateType eq 'C'");
    assert.equal(C.breakupFilter('000011533'), "Aufnr eq '11533' and Grain eq 'C'");
    assert.throws(() => C.ordersFilter([], '2026-11-29'));
    assert.throws(() => C.breakupFilter("1' or 1"));
});

test('threshold: 4 % either way on MBEW or CK13N, rows SAP could not value never count', () => {
    const rule = { threshold: 4, direction: 'both', basis: 'either' };
    const rows = [order({}), order({ Aufnr: '2', DiffPct: '-3.99', CkDiffPct: '4.5', VarVal: '100', CkVarVal: '-9000' }), order({ Aufnr: '3', DiffPct: '-1', CkDiffPct: '1' }),
        order({ Aufnr: '4', StdPc: '0', DiffPct: '-50', CkPc: '0' }), { Grain: 'M', Msg: 'Plant XX01 not authorised' }];
    const r = C.flaggedReceipts(rows, rule);
    assert.equal(r.receipts.length, 4);
    assert.deepEqual(r.flagged.map((x) => x.Aufnr), ['2', '000011533']); // 9000 (CK13N) before 5000
    assert.deepEqual(r.messages, ['Plant XX01 not authorised']);
    assert.equal(C.flaggedReceipts(rows, { threshold: 4, direction: 'costlier', basis: 'mbew' }).flagged.length, 1);
    assert.equal(C.flaggedReceipts(rows, { threshold: 4, direction: 'cheaper', basis: 'either' }).flagged.length, 1);
});

test('explanation: deviation, cost split, the components behind it', () => {
    const b = C.analyseBreakup([comp({}), comp({ Matnr: '100006393', Maktx: 'GRAPE SEED OIL', Cat: 'R', Menge: '50', Meins: 'KG', ActPc: '330', StdPc: '350', DiffPct: '5.71', VarVal: '-1000' }),
        comp({ Matnr: '9', StdPc: '0', VarVal: '0' }), { Grain: 'H', Matnr: '400008523' }]);
    assert.equal(b.comps.length, 2);
    assert.equal(b.noStd.length, 1);
    const lines = C.explain(order({}), b);
    assert.match(lines[0], /Rs 10\.5000 per piece against the Std \/ pc \(latest released costing\) Rs 10\.4000: 1\.0% costlier \(\+Rs 1,000\.00 on 10,000 EA\)/);
    assert.match(lines[1], /current standard \(CMAP, standard price\) Rs 10\.0000 per piece: 5\.0% costlier \(\+Rs 5,000\.00\)/);
    assert.match(lines[2], /RM 57%, PM 29%, Perfume 5%, Conversion 10%/);
    assert.match(lines[3], /Main reasons .*151021908 BOTTLE 100ML \(Packing material\): 10,000 EA at Rs 2\.5000 against its current standard Rs 2\.2000, 13\.6% costlier = \+Rs 3,000\.00/);
    assert.match(lines[4], /Partly offset by: 100006393 GRAPE SEED OIL .*5\.7% cheaper = Rs -1,000\.00/);
    assert.match(lines[5], /\+Rs 2,000\.00 against their current standard \(CMAP\) rates/);
    assert.match(lines[6], /1 component\(s\) have no current standard \(CMAP\) rate/);
    assert.match(C.explain(order({ CkStatus: 'KA' }), null)[0], /no released cost estimate \(newest estimate status KA\)/);
    assert.equal(C.hasCk(order({ CkStatus: 'KA' })), false);
    assert.match(C.explain(order({}), { error: 'timeout' }).at(-1), /could not be read: timeout/);
});

test('mail: summary + details, escaped, nothing-to-review mail, subject', () => {
    const rule = { name: 'UN13 daily', plants: ['UN13'], threshold: 4, direction: 'both', basis: 'either' };
    const o = order({ Maktx: '<script>x</script>' });
    const html = C.mailHtml(rule, { day: '2026-11-29', system: 'NGQ', receipts: [o, order({ Aufnr: '9' })], flagged: [o], messages: [], breakups: new Map([['11533', C.analyseBreakup([comp({})])]]), limit: 30 });
    assert.ok(html.includes('&lt;script&gt;'));
    assert.ok(!html.includes('<script>'));
    assert.ok(html.includes('2 receipt(s) checked, <b>1</b> more than <b>4%</b>'));
    assert.ok(html.includes('Cost breakup (ZMM_COST'));
    assert.ok(html.includes('<b>Rs 1,000.00</b> against the Std / pc (released costing), <b>Rs 5,000.00</b> against the current standard (CMAP)'));
    assert.ok(html.indexOf('Std / pc (released costing)') < html.indexOf('Current std / pc (CMAP)'));
    const none = C.mailHtml(rule, { day: '2026-11-29', system: 'NGQ', receipts: [], flagged: [], messages: [], breakups: new Map() });
    assert.ok(none.includes('No process order crossed the threshold'));
    assert.equal(C.subject(rule, '2026-11-29', 3), 'Variance check 29.11.2026 - 3 process order receipt(s) over 4% (UN13)');
    assert.equal(C.inr(C.esc ? 1234567n * 10n ** 12n : 0n), '12,34,567.00');
});

test('yesterday in India and addresses', () => {
    assert.equal(C.istYesterday(new Date('2026-11-30T20:00:00Z')), '2026-11-30'); // 01:30 IST on 1 Dec
    assert.equal(C.istYesterday(new Date('2026-11-30T03:00:00Z')), '2026-11-29');
    assert.deepEqual(C.emails('A@emamigroup.com; b@x.in, bad'), { ok: ['a@emamigroup.com', 'b@x.in'], bad: ['bad'] });
});
