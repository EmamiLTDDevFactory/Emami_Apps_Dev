const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../dieselCore');

test('dates and the PDF link', () => {
    assert.equal(D.isoDay('18-Nov-26'), '2026-11-18');
    assert.equal(D.isoDay('1-Jul-17'), '2017-07-01');
    assert.equal(D.isoDay('Date of'), '');
    assert.equal(D.pdfLink('<a href="https://ppac.gov.in/uploads/page-images/1795759474_PP_9_a_DailyPriceMSHSD_Metro_27.11.2026.pdf">x</a>'), 'https://ppac.gov.in/uploads/page-images/1795759474_PP_9_a_DailyPriceMSHSD_Metro_27.11.2026.pdf');
    assert.equal(D.pdfLink('<html>nothing</html>'), '');
});

test('PDF lines: diesel of the four metros, headers ignored', () => {
    const r = D.parseLines(['Petroleum Planning & Analysis Cell', 'Table Posted: 18-Nov-26', 'Delhi Mumbai Chennai Kolkata Delhi Mumbai Chennai Kolkata',
        '18-Nov-26 102.12 111.21 107.77 113.51 18-Nov-26 95.20 97.83 99.55 99.82', '31-Oct-26  102.12 111.21 107.77 113.51  31-Oct-26  95.20 97.83 99.55 99.82']);
    assert.equal(r.posted, '2026-11-18');
    assert.equal(r.rows.length, 8);
    assert.deepEqual(r.rows.slice(0, 4).map((x) => [x.day, x.city, x.rate]), [['2026-11-18', 'DELHI', '95.20'], ['2026-11-18', 'MUMBAI', '97.83'], ['2026-11-18', 'CHENNAI', '99.55'], ['2026-11-18', 'KOLKATA', '99.82']]);
});

test('monthly average: day-weighted, 2 decimals, partial month flagged', () => {
    const rows = [];
    for (let d = 1; d <= 23; d++) rows.push({ day: `2026-05-${String(d).padStart(2, '0')}`, city: 'DELHI', rate: '87.67' });
    for (let d = 24; d <= 31; d++) rows.push({ day: `2026-05-${d}`, city: 'DELHI', rate: '95.20' });
    rows.push({ day: '2026-11-01', city: 'DELHI', rate: '95.20' }, { day: '2026-11-02', city: 'DELHI', rate: '95.21' });
    const may = D.monthly(rows, '2026-05').find((c) => c.city === 'DELHI');
    assert.deepEqual([may.average, may.days, may.min, may.max, may.partial], ['89.61', 31, '87.67', '95.20', false]); // (23 x 87.67 + 8 x 95.20) / 31 = 89.6125...
    const nov = D.monthly(rows, '2026-11').find((c) => c.city === 'DELHI');
    assert.deepEqual([nov.average, nov.days, nov.partial, nov.to], ['95.21', 2, true, '2026-11-02']); // 95.205 rounds up
    assert.equal(D.monthly(rows, '2026-12')[0].average, null);
    assert.equal(D.avg2(['99.82']), '99.82');
});
