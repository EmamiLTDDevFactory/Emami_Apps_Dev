// Export of one audit's report to Excel (.xlsx) or PDF.
//
// Built entirely in the browser from the audit record (+ its CAPAs) that the app
// already loaded — nothing is sent to the server and nothing is written back.
// The heavy libraries (exceljs, jspdf) are loaded on first use so they don't
// weigh down the normal pages.

import dayjs from "dayjs";
import { formatDate } from "./dateUtils";
import {
    calculateCategoryCompliance,
    calculateCompliance,
} from "./complianceUtils";
import { getCertification } from "./certificationUtils";
import { STATUTORY_LICENCE_FIELDS } from "./generalInfoFields";
import { getFindingNo, findingKey } from "./findingUtils";
import { getChecklistEvidences } from "./storage";

const STATUS_LABEL = {
    Compliance: "Compliant",
    "Non Compliance": "Non-Compliant",
    NA: "Not Applicable",
};

const GENERAL_INFO_ROWS = [
    ["Depot Name", "depotName"],
    ["Depot In-charge", "depotIncharge"],
    ["Godown Address", "godownAddress"],
    ["Office Address", "officeAddress"],
    ["Visited / Audited By", "visitedAuditedBy"],
    ["Date of Visit / Audit", "dateOfVisitAudit", true],
    ["Purpose of Visit / Audit", "purposeOfVisitAudit"],
    ["Layout & Display", "layoutDisplay"],
    ["Statutory Licences (free text)", "statutoryLicences"],
    ["Insurance Coverage", "insuranceCoverage"],
];

const text = (value) =>
    value === null || value === undefined || value === "" ? "" : String(value);

// A cell that starts with = + - @ is run as a formula by Excel (CSV/formula
// injection) — user-typed observations must stay plain text.
const safeCell = (value) => {
    const s = text(value);
    return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
};

const fileSafe = (value) =>
    text(value).replace(/[^A-Za-z0-9._-]+/g, "_").replace(/^_+|_+$/g, "");

export const auditReportFileName = (audit, ext) =>
    `${fileSafe(audit?.auditNo) || `audit_${audit?.id}`}_Audit_Report.${ext}`;

const isImageData = (value) =>
    /^data:image\/(png|jpeg|jpg);base64,/i.test(text(value));

const generalInfoValue = (audit, key, isDate) => {
    const value = audit?.generalInfo?.[key];
    return isDate ? (value ? formatDate(value) : "") : text(value);
};

// Everything both exports need, in one plain structure.
export const buildAuditReport = (audit, capas = []) => {
    const checklist = Array.isArray(audit?.checklist) ? audit.checklist : [];
    const compliance = Number(
        audit?.compliance ?? calculateCompliance(checklist)
    );
    const cert = getCertification(compliance);
    const categories = calculateCategoryCompliance(checklist);

    const myCapas = (capas || []).filter(
        (c) =>
            String(c.auditId) === String(audit?.id) &&
            c.status !== "Cancelled"
    );
    const findingByKey = {};
    myCapas.forEach((c) => {
        findingByKey[findingKey(c.observationArea, c.parameter)] =
            getFindingNo(c, audit?.auditNo);
    });

    const questions = checklist.map((item, index) => ({
        no: index + 1,
        category: text(item.category),
        section: text(item.section),
        parameter: text(item.parameter),
        status: STATUS_LABEL[item.status] || text(item.status) || "Not answered",
        maxScore: item.status === "NA" ? "" : Number(item.maxScore || 0),
        actualScore:
            item.status === "NA" || item.actualScore === null
                ? ""
                : Number(item.actualScore),
        observation: text(item.observation),
        actionPlan: text(item.actionPlan),
        responsibility: text(item.responsibility),
        targetDate: item.targetDate ? formatDate(item.targetDate) : "",
        findingNo:
            text(item.findingNo) ||
            findingByKey[findingKey(item.category, item.parameter)] ||
            "",
        evidence: getChecklistEvidences(item)
            .map((f) => f.fileName || f.name)
            .filter(Boolean)
            .join(", "),
    }));

    const findings = myCapas.map((c) => ({
        findingNo: getFindingNo(c, audit?.auditNo),
        capaNo: text(c.capaNo),
        category: text(c.observationArea),
        parameter: text(c.parameter),
        observation: text(c.observation),
        rootCause: text(c.rootCause),
        preventiveAction: text(c.preventiveAction),
        targetDate: c.targetDate ? formatDate(c.targetDate) : "",
        submittedDate: c.submittedDate ? formatDate(c.submittedDate) : "",
        status: text(c.status),
        evidence: (Array.isArray(c.evidenceFiles) ? c.evidenceFiles : [])
            .filter((f) => !f.removed)
            .map((f) => f.fileName)
            .filter(Boolean)
            .join(", "),
    }));

    const summary = [
        ["Audit No.", text(audit?.auditNo)],
        ["Audit Category", text(audit?.auditCategory)],
        ["Audit Type", text(audit?.auditType)],
        ["Depot", text(audit?.depot)],
        ["Auditor", text(audit?.auditor)],
        ["Audit Date", audit?.auditDate ? formatDate(audit.auditDate) : ""],
        ["Due Date", audit?.dueDate ? formatDate(audit.dueDate) : ""],
        ["Status", text(audit?.status)],
        ["Compliance", `${compliance.toFixed(2)}%`],
        ["Certification", cert.certification],
    ];

    const generalInfo = [
        ...GENERAL_INFO_ROWS.map(([label, key, isDate]) => [
            label,
            generalInfoValue(audit, key, isDate),
        ]),
        ...STATUTORY_LICENCE_FIELDS.map((f) => [
            f.label,
            generalInfoValue(audit, f.key, f.date),
        ]),
    ].filter(([, value]) => value !== "");

    const counts = {
        compliant: questions.filter((q) => q.status === "Compliant").length,
        nonCompliant: questions.filter((q) => q.status === "Non-Compliant").length,
        na: questions.filter((q) => q.status === "Not Applicable").length,
        total: questions.length,
    };

    const signatures = [
        {
            role: "Auditor",
            name: text(audit?.auditor),
            image: audit?.auditorSignatureSubmitted
                ? text(audit?.auditorSignature)
                : "",
            date: audit?.auditorSignatureDate
                ? formatDate(audit.auditorSignatureDate)
                : "",
        },
        {
            role: "Depot In-charge",
            name: text(audit?.depotInchargeName),
            image: audit?.depotSignatureSubmitted
                ? text(audit?.depotSignature)
                : "",
            date: audit?.depotSignatureDate
                ? formatDate(audit.depotSignatureDate)
                : "",
        },
    ];

    // Questions grouped by element, first-seen order (the Excel checklist layout).
    const groups = [];
    questions.forEach((q) => {
        const name = q.category || "Others";
        let g = groups.find((x) => x.name === name);
        if (!g) {
            g = { name, items: [] };
            groups.push(g);
        }
        g.items.push(q);
    });

    // CAPA Tracker: questions scoring below 2 (same rule the app uses to raise
    // findings), with the depot's preventive action from the matching CAPA.
    const capaByKey = {};
    myCapas.forEach((c) => {
        capaByKey[findingKey(c.observationArea, c.parameter)] = c;
    });
    const tracker = checklist
        .filter(
            (item) =>
                item.status !== "NA" &&
                item.actualScore !== null &&
                item.actualScore !== undefined &&
                item.actualScore !== "" &&
                Number(item.actualScore) < 2
        )
        .map((item, i) => {
            const capa = capaByKey[findingKey(item.category, item.parameter)];
            const target = item.targetDate || capa?.targetDate;
            return {
                no: i + 1,
                section: text(item.section),
                parameter: text(item.parameter),
                observation: text(item.observation),
                actionPlan: text(item.actionPlan),
                preventiveAction: text(capa?.preventiveAction),
                targetDate: target ? formatDate(target) : "",
            };
        });

    return {
        groups,
        tracker,
        title: `Audit Report - ${text(audit?.auditNo)}`,
        generatedOn: dayjs().format("DD/MM/YYYY HH:mm"),
        summary,
        generalInfo,
        categories,
        counts,
        questions,
        findings,
        signatures,
        compliance,
        certification: cert.certification,
    };
};

const save = (blob, fileName) => {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
};

// ------------------------------- Excel --------------------------------------
// Layout follows the CQA "Depot Audit" workbook: Scoring Explanation,
// Checklist, Summary and CAPA Tracker sheets.

const FONT = "Geneva";
const thin = { style: "thin", color: { argb: "FF000000" } };
const medium = { style: "medium", color: { argb: "FF000000" } };
const BOX = { top: thin, left: thin, bottom: thin, right: thin };
const BOX_M = { top: medium, left: medium, bottom: medium, right: medium };
const fill = (argb) => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
const GREY = fill("FFD9D9D9");
const BLUE = fill("FFBDD7EE");

const SCORE_LABELS = [
    ["NA", "Not Applicable or\nNot Audited", "Areas/ points not relevant to particular facility", "NA"],
    ["0", "System \nNon-Existent", "No process/system for Warehouse's Quality Management",
        "System not implemented  \nNo procedures for said warehouse norms \nEvidence of key warehouse norms are being compromised\nNon compliance of key A category systems which can be unsafe or illegal\nNo evidence of Good Warehousing Practices/ culture"],
    ["1", "System \nImprovement \nNeeded", "The warehousing norms are in place but it is not properly documented or executed.",
        "Partial implementation or minor non-conformances found\nProcedures exist, but not followed regularly\nMinor non-conformances or lapses observed\nAbsence/ delay in acting on the non conformances observed."],
    ["2", "System \nAcceptable", "All \"must- to- have warehousing norms\"  are included in the warehouse system. Execution meets Emami requirements.",
        "All warehousing norms fully implemented \nThere is a high probability that warehouse will maintain desired FG quality ."],
    ["3", "System \nOutstanding", "Warehousing reflects industry best practice . Planning and execution are thorough and exceed Emami requirements.",
        "It is certain that the warehouse will produce exemplary results."],
];

// Same bands as getCertification() so the sheet never disagrees with the app.
const CERT_BANDS = [
    ["Platinum", "95 %", "to", "100 %", "FF92D050"],
    ["Gold", "90 %", "to", "94.99 %", "FFFFD966"],
    ["Silver", "80 %", "to", "89.99 %", "FFD9D9D9"],
    ["Bronze", "70 %", "to", "79.99 %", "FFF4B183"],
];

const dashDate = (value) => (value ? dayjs(value).format("DD-MM-YYYY") : "");

const licencesText = (audit) => {
    const gi = audit?.generalInfo || {};
    const parts = [];
    if (text(gi.statutoryLicences)) parts.push(text(gi.statutoryLicences));
    STATUTORY_LICENCE_FIELDS.forEach((f) => {
        const v = f.date ? (gi[f.key] ? dashDate(gi[f.key]) : "") : text(gi[f.key]);
        if (v) parts.push(`${f.label}: ${v}`);
    });
    return parts.join(", ");
};

const loadLogo = async () => {
    try {
        const logoUrl = (await import("../assets/emami-logo.jpg")).default;
        const res = await fetch(logoUrl);
        if (!res.ok) return null;
        return await res.arrayBuffer();
    } catch (_) {
        return null; // logo is decoration only — never block the export
    }
};

export const exportAuditExcel = async (audit, capas = []) => {
    const report = buildAuditReport(audit, capas);
    const gi = audit?.generalInfo || {};
    const ExcelJS = (await import("exceljs")).default;

    const wb = new ExcelJS.Workbook();
    wb.creator = "Emami Audit & CAPA";
    wb.created = new Date();

    const style = (cell, o = {}) => {
        cell.font = {
            name: o.font || FONT,
            size: o.size || 14,
            bold: !!o.bold,
            color: o.color ? { argb: o.color } : undefined,
        };
        cell.alignment = {
            horizontal: o.h || "left",
            vertical: "middle",
            wrapText: o.wrap !== false,
        };
        if (o.fill) cell.fill = o.fill;
        if (o.border !== false) cell.border = o.border || BOX;
        if (o.nf) cell.numFmt = o.nf;
    };
    // Write value + style across a merged range.
    const put = (ws, range, value, o) => {
        if (range.includes(":")) ws.mergeCells(range);
        const cell = ws.getCell(range.split(":")[0]);
        cell.value = value;
        style(cell, o);
        if (range.includes(":")) {
            const [a, b] = range.split(":");
            const c1 = ws.getCell(a);
            const c2 = ws.getCell(b);
            for (let r = c1.row; r <= c2.row; r += 1) {
                for (let c = c1.col; c <= c2.col; c += 1) {
                    const x = ws.getCell(r, c);
                    if (o?.fill) x.fill = o.fill;
                    if (o?.border !== false) x.border = o?.border || BOX;
                }
            }
        }
        return cell;
    };

    // ===== 1. Scoring Explanation =====
    const sc = wb.addWorksheet("Scoring Explanation");
    [2, 22, 10, 5, 12, 76, 87].forEach((w, i) => { sc.getColumn(i + 1).width = w; });
    put(sc, "B1:G1", "Scoring Explanation", { bold: true, h: "center", fill: BLUE, border: BOX_M });
    sc.getRow(1).height = 30;
    put(sc, "B2:G2", "Emami - Warehouse Quality Systems Audit Checklist", { bold: true, h: "center", fill: BLUE, border: BOX_M });
    sc.getRow(2).height = 45;

    put(sc, "B4", "Certification Type", { bold: true, fill: GREY });
    put(sc, "C4:E4", "Score", { bold: true, h: "center", fill: GREY });
    let r = 5;
    CERT_BANDS.forEach(([name, lo, to, hi, color]) => {
        put(sc, `B${r}`, name, { fill: fill(color) });
        put(sc, `C${r}`, lo, { h: "center" });
        put(sc, `D${r}`, to, { h: "center" });
        put(sc, `E${r}`, hi, { h: "center" });
        r += 1;
    });
    put(sc, `B${r}`, "No Certificate");
    put(sc, `C${r}:E${r}`, "< 70 %", { h: "center" });
    r += 2;

    put(sc, `B${r}:G${r}`, "Explanation of  Audit Rating Values", { bold: true, border: false });
    r += 1;
    put(sc, `B${r}`, "Points", { bold: true, fill: GREY });
    put(sc, `C${r}:E${r}`, "Label", { bold: true, fill: GREY });
    put(sc, `F${r}`, "Description", { bold: true, fill: GREY });
    put(sc, `G${r}`, "Extended Description", { bold: true, fill: GREY });
    sc.getRow(r).height = 38;
    r += 1;
    const heights = [32, 88, 70, 44, 36];
    SCORE_LABELS.forEach(([pts, label, desc, ext], i) => {
        put(sc, `B${r}`, pts, { h: "center" });
        put(sc, `C${r}:E${r}`, label, { bold: true });
        put(sc, `F${r}`, desc);
        put(sc, `G${r}`, ext);
        sc.getRow(r).height = heights[i];
        r += 1;
    });

    // ===== 2. Checklist =====
    const cl = wb.addWorksheet("Checklist", {
        views: [{ zoomScale: 70, zoomScaleNormal: 70 }],
        pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    });
    [33, 97, 85, 54, 19, 19, 22, 18].forEach((w, i) => { cl.getColumn(i + 1).width = w; });

    const nGroups = report.groups.length;
    const totalRow = 3 + nGroups;
    const infoStart = totalRow + 1;

    // Question rows come after the General Information block (9 lines + header).
    const infoLines = [
        ["Name of Depot", text(gi.depotName) || text(audit?.depot)],
        ["Name & Phone no. of Depot Incharge", text(gi.depotIncharge)],
        ["Godown Address", text(gi.godownAddress)],
        ["Office Address", text(gi.officeAddress)],
        ["Visited/Audited By", text(gi.visitedAuditedBy) || text(audit?.auditor)],
        ["Date of Visit/Audit", dashDate(gi.dateOfVisitAudit || audit?.auditDate)],
        ["Purpose of Visit/Audit", text(gi.purposeOfVisitAudit)],
        ["Lay out display", text(gi.layoutDisplay)],
        ["Display of statutory licences e.g. State registration. , C f", licencesText(audit)],
        ["Copy of insurance coverage of building & Goods", text(gi.insuranceCoverage)],
    ];
    let row = infoStart + 1 + infoLines.length;

    // Lay out the question blocks first so the element table can sum them.
    const blocks = report.groups.map((g) => {
        const header = row;
        const first = row + 1;
        const last = row + g.items.length;
        row = last + 1;
        return { g, header, first, last };
    });

    // Header + element summary
    put(cl, "B2:C2", "Emami Limited", { bold: true, h: "center", border: BOX_M });
    put(cl, "D2:E2", "ELEMENTS", { bold: true, border: BOX_M });
    put(cl, "F2", "MAX. POINTS", { bold: true, border: BOX_M });
    put(cl, "G2", "ACTUAL POINTS", { bold: true, border: BOX_M });
    put(cl, "H2", "%  Average", { bold: true, border: BOX_M });
    cl.getRow(2).height = 40;
    put(cl, `B3:C${totalRow}`, "DEPOT AUDIT CHECK LIST", { bold: true, h: "center", size: 20 });
    blocks.forEach((b, i) => {
        const rr = 3 + i;
        const max = b.g.items.reduce((t, q) => t + (q.maxScore === "" ? 0 : q.maxScore), 0);
        const act = b.g.items.reduce((t, q) => t + (q.actualScore === "" ? 0 : q.actualScore), 0);
        put(cl, `D${rr}:E${rr}`, b.g.name, { bold: true });
        put(cl, `F${rr}`, { formula: `SUM(F${b.first}:F${b.last})`, result: max }, { h: "center" });
        put(cl, `G${rr}`, { formula: `SUM(G${b.first}:G${b.last})`, result: act }, { h: "center" });
        put(cl, `H${rr}`, { formula: `IFERROR(G${rr}*100/F${rr},0)`, result: max ? (act * 100) / max : 0 }, { h: "center", nf: "0.0" });
        cl.getRow(rr).height = 28;
    });
    const tMax = report.categories.totalMaxPoints;
    const tAct = report.categories.totalActualPoints;
    put(cl, `D${totalRow}:E${totalRow}`, "TOTAL", { bold: true });
    put(cl, `F${totalRow}`, { formula: `SUM(F3:F${totalRow - 1})`, result: tMax }, { bold: true, h: "center" });
    put(cl, `G${totalRow}`, { formula: `SUM(G3:G${totalRow - 1})`, result: tAct }, { bold: true, h: "center" });
    put(cl, `H${totalRow}`, { formula: `IFERROR(G${totalRow}/F${totalRow},0)`, result: tMax ? tAct / tMax : 0 }, { bold: true, h: "center", nf: "0.00%" });
    cl.getRow(totalRow).height = 28;

    // Logo in the top-left block
    cl.mergeCells(`A2:A${totalRow}`);
    const logo = await loadLogo();
    if (logo) {
        const id = wb.addImage({ buffer: logo, extension: "jpeg" });
        cl.addImage(id, { tl: { col: 0.15, row: 1.4 }, ext: { width: 200, height: 90 } });
    }
    for (let rr = 2; rr <= totalRow; rr += 1) cl.getCell(`A${rr}`).border = BOX;

    // General Information
    put(cl, `A${infoStart}:H${infoStart}`, "General Information", { bold: true, border: BOX_M });
    infoLines.forEach(([label, value], i) => {
        const rr = infoStart + 1 + i;
        put(cl, `A${rr}:H${rr}`, `${label}: ${safeCell(value)}`, { border: BOX });
        if (label.startsWith("Display of statutory") || label.includes("Address")) {
            cl.getRow(rr).height = 38;
        }
    });

    // Question blocks
    blocks.forEach((b) => {
        ["", "Points to be checked/verified ", "Comments/ Recommendation", "Action Plan", "Responsibilty", "Maximum Points", "Actual Score", "Target"]
            .forEach((label, i) => {
                const cell = cl.getCell(b.header, i + 1);
                cell.value = i === 0 ? b.g.name : label;
                style(cell, { bold: true, fill: GREY, h: i >= 5 ? "center" : "left" });
            });
        cl.getRow(b.header).height = 30;

        b.g.items.forEach((q, i) => {
            const rr = b.first + i;
            const isNA = q.status === "Not Applicable";
            const vals = [
                safeCell(q.section),
                safeCell(q.parameter),
                safeCell(q.observation) || (isNA ? "NA" : ""),
                safeCell(q.actionPlan) || "NA",
                safeCell(q.responsibility) || "NA",
                q.maxScore,
                q.actualScore,
                q.targetDate,
            ];
            vals.forEach((v, c) => {
                const cell = cl.getCell(rr, c + 1);
                cell.value = v === "" ? null : v;
                style(cell, { h: c >= 5 ? "center" : "left", font: c >= 5 ? "Calibri" : FONT });
            });
            const score = cl.getCell(rr, 7);
            if (!isNA && q.actualScore !== "" && Number(q.actualScore) < 2) {
                score.font = { name: "Calibri", size: 14, bold: true, color: { argb: "FFC00000" } };
            }
        });
    });

    // Signatures
    row += 1;
    const sigImage = (sig, rr) => {
        if (!isImageData(sig.image)) return;
        try {
            const ext = /jpe?g/i.test(sig.image.slice(0, 20)) ? "jpeg" : "png";
            const id = wb.addImage({ base64: sig.image, extension: ext });
            cl.addImage(id, { tl: { col: 1.05, row: rr - 0.9 }, ext: { width: 180, height: 56 } });
        } catch (_) {
            /* unreadable signature image — leave the cell empty */
        }
    };
    report.signatures.forEach((sig) => {
        const label = sig.role === "Auditor" ? "Name of Auditor" : "Name of Depot Incharge";
        put(cl, `A${row}`, label, { bold: true, font: "Times New Roman" });
        put(cl, `B${row}`, safeCell(sig.name), { font: "Times New Roman" });
        row += 1;
        put(cl, `A${row}`, "Signature", { bold: true, font: "Times New Roman" });
        put(cl, `B${row}`, sig.image ? "" : "Not signed", { font: "Times New Roman" });
        cl.getRow(row).height = 62;
        sigImage(sig, row);
        row += 2;
    });

    // ===== 3. Summary =====
    const sm = wb.addWorksheet("Summary", { pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    [8, 57, 17, 19, 27, 16].forEach((w, i) => { sm.getColumn(i + 1).width = w; });
    put(sm, "A2:E2", "CFA - Quality Assurance Capability Index report (QACI)", { bold: true, h: "center", size: 16, fill: BLUE, border: BOX_M });
    sm.getRow(2).height = 36;
    const kvRows = [
        ["Name of the Auditor", text(gi.visitedAuditedBy) || text(audit?.auditor)],
        ["Date of Audit", dashDate(gi.dateOfVisitAudit || audit?.auditDate)],
        ["Name of Depot", text(gi.depotName) || text(audit?.depot)],
        ["Address", text(gi.godownAddress) || text(gi.officeAddress)],
        ["Contact Person,s Name/s", text(gi.depotIncharge)],
    ];
    kvRows.forEach(([k, v], i) => {
        const rr = 4 + i;
        put(sm, `A${rr}:B${rr}`, k, { bold: true });
        put(sm, `C${rr}:E${rr}`, safeCell(v));
        if (k === "Address") sm.getRow(rr).height = 44;
    });
    put(sm, "A9:B9", "Score Achieved %", { bold: true });
    put(sm, "C9:E9", { formula: `IFERROR(D${14 + nGroups}/C${14 + nGroups},0)`, result: tMax ? tAct / tMax : 0 }, { h: "left", nf: "0.00%" });
    put(sm, "A10:B10", "Grade/Certification", { bold: true });
    put(sm, "C10:E10", report.certification === "No Certificate" ? "No Certification" : report.certification, { bold: true });
    put(sm, "A11:E11", "Score Card", { bold: true, h: "center", fill: GREY });
    ["S No", "Area", "Max Score", "Achieved", "% Score acheived"].forEach((h, i) => {
        const cell = sm.getCell(13, i + 1);
        cell.value = h;
        style(cell, { bold: true, h: "center", fill: GREY });
    });
    report.categories.rows.forEach((cat, i) => {
        const rr = 14 + i;
        put(sm, `A${rr}`, i + 1, { h: "center" });
        put(sm, `B${rr}`, safeCell(cat.category));
        put(sm, `C${rr}`, cat.maxPoints, { h: "center" });
        put(sm, `D${rr}`, cat.actualPoints, { h: "center" });
        put(sm, `E${rr}`, { formula: `IFERROR((D${rr}*100)/C${rr},0)`, result: Number(cat.compliance) }, { h: "center", nf: "0.0" });
    });
    const sTot = 14 + nGroups;
    put(sm, `A${sTot}:B${sTot}`, "Total Score", { bold: true });
    put(sm, `C${sTot}`, { formula: `SUM(C14:C${sTot - 1})`, result: tMax }, { bold: true, h: "center" });
    put(sm, `D${sTot}`, { formula: `SUM(D14:D${sTot - 1})`, result: tAct }, { bold: true, h: "center" });
    put(sm, `E${sTot}`, { formula: `IFERROR(D${sTot}/C${sTot},0)`, result: tMax ? tAct / tMax : 0 }, { bold: true, h: "center", nf: "0.00%" });

    // ===== 4. CAPA Tracker =====
    const ct = wb.addWorksheet("CAPA Tracker", { pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    [7, 34, 55, 44, 66, 26, 17].forEach((w, i) => { ct.getColumn(i + 1).width = w; });
    put(ct, "A1:G1", "CAPA TRACKER", { bold: true, h: "center", size: 16, fill: BLUE, border: BOX_M });
    ct.getRow(1).height = 32;
    ["S.no", "Particular", "Points to be checked/verified", "Comments/ Recommendation", "Action Plan", "Preventive action by depot end", "Target date"]
        .forEach((h, i) => {
            const cell = ct.getCell(2, i + 1);
            cell.value = h;
            style(cell, { bold: true, h: i === 0 ? "center" : "left", fill: GREY });
        });
    ct.getRow(2).height = 30;
    report.tracker.forEach((t, i) => {
        const rr = 3 + i;
        [t.no, safeCell(t.section), safeCell(t.parameter), safeCell(t.observation), safeCell(t.actionPlan), safeCell(t.preventiveAction), t.targetDate]
            .forEach((v, c) => {
                const cell = ct.getCell(rr, c + 1);
                cell.value = v === "" ? null : v;
                style(cell, { h: c === 0 ? "center" : "left" });
            });
    });
    if (report.tracker.length === 0) {
        put(ct, "A3:G3", "No findings (no question scored below 2) for this audit.", { h: "center" });
    }
    ct.views = [{ state: "frozen", ySplit: 2 }];

    const buffer = await wb.xlsx.writeBuffer();
    save(
        new Blob([buffer], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
        auditReportFileName(audit, "xlsx")
    );
};

// -------------------------------- PDF ---------------------------------------

export const exportAuditPdf = async (audit, capas = []) => {
    const report = buildAuditReport(audit, capas);
    const { jsPDF } = await import("jspdf");
    const autoTable = (await import("jspdf-autotable")).default;

    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const M = 30;
    const NAVY = [31, 78, 121];

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text(report.title, M, 36);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(`Generated on ${report.generatedOn}`, M, 50);
    doc.setTextColor(0);

    const tableBase = {
        margin: { left: M, right: M, bottom: 34 },
        styles: { fontSize: 8, cellPadding: 3, overflow: "linebreak", valign: "top" },
        headStyles: { fillColor: NAVY, textColor: 255 },
        theme: "grid",
    };
    const heading = (label, y) => {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.text(label, M, y);
    };
    const nextY = (gap = 18) => doc.lastAutoTable.finalY + gap;

    // Audit details + result, side by side as one two-column table.
    heading("Audit Details", 70);
    autoTable(doc, {
        ...tableBase,
        startY: 76,
        body: report.summary.map(([k, v]) => [k, v]),
        columnStyles: { 0: { fontStyle: "bold", cellWidth: 150, fillColor: [242, 245, 249] } },
        tableWidth: (pageW - 2 * M) / 2 - 10,
    });
    const leftEnd = doc.lastAutoTable.finalY;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Element Compliance", pageW / 2 + 5, 70);
    autoTable(doc, {
        ...tableBase,
        startY: 76,
        margin: { left: pageW / 2 + 5, right: M, bottom: 34 },
        head: [["Element", "Max", "Actual", "%"]],
        body: [
            ...report.categories.rows.map((x) => [
                x.category,
                x.maxPoints,
                x.actualPoints,
                x.compliance,
            ]),
            [
                "Total",
                report.categories.totalMaxPoints,
                report.categories.totalActualPoints,
                report.categories.totalCompliance,
            ],
        ],
        didParseCell: (d) => {
            if (d.row.index === report.categories.rows.length && d.section === "body") {
                d.cell.styles.fontStyle = "bold";
            }
        },
    });
    const rightEnd = doc.lastAutoTable.finalY;
    let y = Math.max(leftEnd, rightEnd) + 18;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(
        `Compliant: ${report.counts.compliant}    Non-Compliant: ${report.counts.nonCompliant}    Not Applicable: ${report.counts.na}    Total: ${report.counts.total}`,
        M,
        y
    );
    y += 16;

    if (report.generalInfo.length) {
        heading("General Information", y);
        autoTable(doc, {
            ...tableBase,
            startY: y + 6,
            body: report.generalInfo,
            columnStyles: { 0: { fontStyle: "bold", cellWidth: 200, fillColor: [242, 245, 249] } },
        });
        y = nextY();
    }

    doc.addPage();
    heading("Checklist", 40);
    autoTable(doc, {
        ...tableBase,
        startY: 46,
        head: [[
            "#", "Element / Section", "Question", "Result", "Score",
            "Observation", "Action Plan", "Responsibility", "Target", "Finding No.",
        ]],
        body: report.questions.map((q) => [
            q.no,
            `${q.category}${q.section ? `\n${q.section}` : ""}`,
            q.parameter,
            q.status,
            q.maxScore === "" ? "-" : `${q.actualScore === "" ? "-" : q.actualScore}/${q.maxScore}`,
            q.observation,
            q.actionPlan,
            q.responsibility,
            q.targetDate,
            q.findingNo,
        ]),
        styles: { ...tableBase.styles, fontSize: 7 },
        columnStyles: {
            0: { cellWidth: 22 },
            1: { cellWidth: 85 },
            2: { cellWidth: 150 },
            3: { cellWidth: 55 },
            4: { cellWidth: 36 },
            7: { cellWidth: 60 },
            8: { cellWidth: 46 },
            9: { cellWidth: 78 },
        },
        didParseCell: (d) => {
            if (d.section === "body" && d.column.index === 3) {
                if (d.cell.raw === "Non-Compliant") {
                    d.cell.styles.textColor = [192, 0, 0];
                    d.cell.styles.fontStyle = "bold";
                } else if (d.cell.raw === "Compliant") {
                    d.cell.styles.textColor = [46, 125, 50];
                }
            }
        },
    });

    heading("Findings & CAPA", nextY(24));
    if (report.findings.length === 0) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.text("No findings / CAPAs for this audit.", M, nextY(24) + 14);
    } else {
        autoTable(doc, {
            ...tableBase,
            startY: nextY(24) + 6,
            head: [[
                "Finding No.", "CAPA No.", "Observation", "Root Cause / Corrective Action",
                "Preventive Action", "Target", "Status",
            ]],
            body: report.findings.map((x) => [
                x.findingNo, x.capaNo, x.observation, x.rootCause,
                x.preventiveAction, x.targetDate, x.status,
            ]),
            styles: { ...tableBase.styles, fontSize: 7 },
        });
    }

    // Signatures
    let sy = nextY(24);
    if (sy + 90 > pageH - 34) {
        doc.addPage();
        sy = 50;
    }
    heading("Signatures", sy);
    report.signatures.forEach((sig, i) => {
        const x = M + i * 260;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.text(sig.role, x, sy + 18);
        doc.setFont("helvetica", "normal");
        doc.text(sig.name || "-", x, sy + 30);
        if (isImageData(sig.image)) {
            try {
                doc.addImage(
                    sig.image,
                    /jpe?g/i.test(sig.image.slice(0, 20)) ? "JPEG" : "PNG",
                    x, sy + 36, 120, 38
                );
            } catch (_) {
                /* unreadable signature image — leave it blank */
            }
            doc.text(`Signed on ${sig.date || "-"}`, x, sy + 86);
        } else {
            doc.text("Not signed", x, sy + 50);
        }
    });

    // Footer on every page
    const pages = doc.getNumberOfPages();
    for (let p = 1; p <= pages; p += 1) {
        doc.setPage(p);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(120);
        doc.text(`${text(audit?.auditNo)} - ${text(audit?.depot)}`, M, pageH - 16);
        doc.text(`Page ${p} of ${pages}`, pageW - M, pageH - 16, { align: "right" });
    }

    save(doc.output("blob"), auditReportFileName(audit, "pdf"));
};
