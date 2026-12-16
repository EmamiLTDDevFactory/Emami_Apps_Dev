// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import ExcelJS from "exceljs";
import {
    buildAuditReport,
    exportAuditExcel,
    exportAuditPdf,
    auditReportFileName,
} from "./auditReportExport";

const audit = {
    id: 7,
    auditNo: "AUD/DO/26/09/0007",
    auditCategory: "Depot",
    depot: "Kolkata",
    auditor: "A. Auditor",
    auditDate: "2026-09-29T00:00:00.000Z",
    status: "Closed",
    generalInfo: { depotName: "Kolkata", fssaiLicNo: "123", dateOfVisitAudit: "2026-09-29" },
    auditorSignatureSubmitted: false,
    checklist: [
        { id: 1, category: "Building / Premises", section: "S", parameter: "Clean?", status: "Compliance", maxScore: 3, actualScore: 3 },
        { id: 2, category: "Building / Premises", section: "S", parameter: "Rodent free?", status: "Non Compliance", maxScore: 3, actualScore: 1, observation: "=HYPERLINK(\"x\")" },
        { id: 3, category: "Safety", section: "S", parameter: "Fire NOC", status: "NA", maxScore: 3, actualScore: null },
    ],
};
const capas = [
    { id: 1, auditId: 7, capaNo: "CAPA/F01/09/26/0001", observationArea: "Building / Premises", parameter: "Rodent free?", observation: "Rats", status: "Closed" },
    { id: 2, auditId: 8, capaNo: "other", status: "Open" },
];

let blobs;
beforeEach(() => {
    blobs = [];
    window.URL.createObjectURL = vi.fn((b) => { blobs.push(b); return "blob:x"; });
    window.URL.revokeObjectURL = vi.fn();
});

describe("audit report export", () => {
    it("builds the report data", () => {
        const r = buildAuditReport(audit, capas);
        expect(r.counts).toMatchObject({ compliant: 1, nonCompliant: 1, na: 1, total: 3 });
        expect(r.findings).toHaveLength(1);
        expect(r.questions[1].findingNo).toBe("AUD/DO/26/09/0007/F01");
        expect(r.compliance).toBeCloseTo(66.67, 1);
        expect(auditReportFileName(audit, "pdf")).toBe("AUD_DO_26_09_0007_Audit_Report.pdf");
    });

    it("writes a readable xlsx with formula-safe cells", async () => {
        await exportAuditExcel(audit, capas);
        const buf = Buffer.from(await blobs[0].arrayBuffer());
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.load(buf);
        expect(wb.worksheets.map((w) => w.name)).toEqual(["Scoring Explanation", "Checklist", "Summary", "CAPA Tracker"]);
        const cl = wb.getWorksheet("Checklist");
        let found = null;
        cl.eachRow((row) => row.eachCell((c) => { if (String(c.value).includes("HYPERLINK")) found = c.value; }));
        expect(found).toBe("'=HYPERLINK(\"x\")");
        // element table: 2 elements + total, summed by formula
        expect(cl.getCell("D3").value).toBe("Building / Premises");
        expect(cl.getCell("F3").value.formula).toMatch(/^SUM\(F\d+:F\d+\)$/);
        expect(cl.getCell("F3").value.result).toBe(6);
        expect(cl.getCell("G3").value.result).toBe(4);
        expect(wb.getWorksheet("Summary").getCell("C10").value).toBe("No Certification");
        const ct = wb.getWorksheet("CAPA Tracker");
        expect(ct.getCell("C3").value).toBe("Rodent free?");
    });

    it("writes a PDF", async () => {
        await exportAuditPdf(audit, capas);
        const head = Buffer.from(await blobs[0].arrayBuffer()).subarray(0, 5).toString();
        expect(head).toBe("%PDF-");
    });
});
