/*
   Diesel retail selling price (RSP) of the four metros from PPAC - pure logic (no network, no DB).

   Source: PPAC (Petroleum Planning & Analysis Cell, MoPNG) "RSP of Petrol and Diesel in Metro Cities since 16.6.2017"
   (https://ppac.gov.in/retail-selling-price-rsp-of-petrol-diesel-and-domestic-lpg/rsp-of-petrol-and-diesel-in-metro-cities-since-16-6-2017),
   a PDF table of every day: date, petrol Delhi / Mumbai / Chennai / Kolkata, date, diesel Delhi / Mumbai / Chennai / Kolkata (Rs / litre, IOC).
   Monthly average = the average of the daily prices of the days of the month in the table.
*/
const PAGE_URL = 'https://ppac.gov.in/retail-selling-price-rsp-of-petrol-diesel-and-domestic-lpg/rsp-of-petrol-and-diesel-in-metro-cities-since-16-6-2017';
const CITIES = ['DELHI', 'MUMBAI', 'CHENNAI', 'KOLKATA'];
const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

/** "18-Nov-26" -> "2026-11-18" ('' when not a date) */
function isoDay(s) {
    const m = /^(\d{1,2})-([A-Za-z]{3})-(\d{2}|\d{4})$/.exec(String(s).trim());
    if (!m || !MON[m[2].toLowerCase()]) return '';
    const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return `${y}-${String(MON[m[2].toLowerCase()]).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}

/** link of the latest metro PDF on the PPAC page ('' when not found) */
function pdfLink(html) {
    const m = /https?:\/\/[^"'\s>]*DailyPriceMSHSD_Metro[^"'\s>]*\.pdf/i.exec(String(html || ''));
    return m ? m[0].replace(/&amp;/g, '&') : '';
}

const LINE = /^(\d{1,2}-[A-Za-z]{3}-\d{2,4})\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+(\d{1,2}-[A-Za-z]{3}-\d{2,4})\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)$/;

/** text lines of the PDF -> { posted, rows: [{ day, city, rate }] } (diesel only; a rate outside 20..500 is not taken) */
function parseLines(lines) {
    let posted = '';
    const rows = [];
    for (const raw of lines) {
        const l = String(raw).replace(/\s+/g, ' ').trim();
        const p = /Table Posted:\s*(\d{1,2}-[A-Za-z]{3}-\d{2,4})/i.exec(l);
        if (p && !posted) posted = isoDay(p[1]);
        const m = LINE.exec(l);
        if (!m) continue;
        const day = isoDay(m[6]) || isoDay(m[1]);
        if (!day) continue;
        CITIES.forEach((city, i) => {
            const rate = Number(m[7 + i]);
            if (Number.isFinite(rate) && rate >= 20 && rate <= 500) rows.push({ day, city, rate: m[7 + i] });
        });
    }
    return { posted, rows };
}

/** exact 2-decimal average of "95.20"-style strings (integer paise, rounded half up) */
function avg2(rates) {
    if (!rates.length) return null;
    const paise = rates.reduce((t, r) => t + BigInt(Math.round(Number(r) * 100)), 0n);
    const n = BigInt(rates.length);
    const q = (paise * 10n + n * 5n) / (n * 10n); // round half up
    const s = q.toString().padStart(3, '0');
    return `${s.slice(0, -2)}.${s.slice(-2)}`;
}

/** monthly average of each city for YYYY-MM from daily rows [{ day, city, rate }] */
function monthly(rows, month) {
    const inMonth = rows.filter((r) => String(r.day).slice(0, 7) === month);
    const [y, m] = month.split('-').map(Number);
    const last = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
    return CITIES.map((city) => {
        const list = inMonth.filter((r) => r.city === city).sort((a, b) => String(a.day).localeCompare(String(b.day)));
        const rates = list.map((r) => String(r.rate));
        const nums = rates.map(Number);
        return {
            city, average: avg2(rates), days: list.length,
            min: nums.length ? Math.min(...nums).toFixed(2) : null, max: nums.length ? Math.max(...nums).toFixed(2) : null,
            from: list[0]?.day ? String(list[0].day).slice(0, 10) : null, to: list.at(-1)?.day ? String(list.at(-1).day).slice(0, 10) : null,
            partial: !!list.length && String(list.at(-1).day).slice(0, 10) < last,
        };
    });
}

module.exports = { PAGE_URL, CITIES, isoDay, pdfLink, parseLines, avg2, monthly };
