'use strict';
/*
   Training data for the Infra & IT desk: turns the support vendor's "All Tickets" Excel export (ADiTaaS, Allied Digital)
   into infra-training.json for load-infra-training.js. Runs on a PC (needs the xlsx package of the Samadhan frontend):

     node backend/samadhan/deploy/demo/extract-infra-training.js "<path>/All Tickets_<date>.xlsx" [out.json]

   Keeps only what the training desk needs. People are kept by NAME only (the export has no e-mail addresses); the
   loader gives them addresses on a reserved domain nobody can receive mail on. The output file stays out of git
   (it holds names from the vendor tool) - copy it to the server next to the loader.
*/
const path = require('path');
const fs = require('fs');
const XLSX = require(path.join(__dirname, '..', '..', '..', '..', 'embedded-apps', 'samadhan', 'node_modules', 'xlsx'));

// Default output in the temp folder, never next to this script (the file must not end up in git).
const [src, out = path.join(require('os').tmpdir(), 'infra-training.json')] = process.argv.slice(2);
if (!src) { console.error('usage: node extract-infra-training.js "<All Tickets.xlsx>" [out.json]'); process.exit(2); }
const wb = XLSX.readFile(src, { cellDates: true });
const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: null });
const s = (v) => (v === null || v === undefined ? null : String(v).replace(/\s+/g, ' ').trim() || null);
const iso = (v) => (v instanceof Date && !Number.isNaN(v.getTime()) ? v.toISOString() : null);
const yes = (v) => /^y/i.test(String(v ?? ''));
const num = (v) => (v === null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
const tickets = [];
for (const r of rows) {
    const ref = s(r['Ticket ID']);
    if (!ref || !s(r['Category'])) continue;
    tickets.push({
        ref,
        contact: s(r['Contact Name']),
        subject: s(r['Short Description']) || '(no subject)',
        site: s(r['Site Name']), city: s(r['Site City']), state: s(r['Site State']),
        category: s(r['Category']), subCategory: s(r['Sub Category']), item: s(r['Item']),
        priority: s(r['Priority']), status: s(r['Status']), severity: s(r['Severity']), channel: s(r['Channel']), vip: yes(r['VIP']),
        group: s(r['Assignment Group']), assignedTo: s(r['Assigned To']),
        createdAt: iso(r['Created Date']), createdBy: s(r['Created By']), modifiedAt: iso(r['Modified Date']),
        dueAt: iso(r['Target Resolved Date']), resolvedAt: iso(r['Resolved Date']), resolvedBy: s(r['Resolved By']), closedAt: iso(r['Closed Date']),
        resolutionMethod: s(r['Resolution Method']), resolutionCriteria: s(r['Resolution Criteria']), causedBy: s(r['Caused By']),
        resolutionComments: s(r['Resolution Comments']),
        responseViolated: yes(r['Response SLA Violated']), resolutionViolated: yes(r['Resolution SLA Violated']),
        responseMins: num(r['Age of Response in min']), resolutionMins: num(r['Age of Resolution in min']),
        asset: s(r['Asset Name']),
    });
}
fs.writeFileSync(out, JSON.stringify({ source: path.basename(src), extractedAt: new Date().toISOString(), tickets }));
console.log(`${tickets.length} tickets -> ${out}`);
