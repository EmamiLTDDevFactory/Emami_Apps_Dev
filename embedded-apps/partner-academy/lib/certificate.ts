/** System-generated certificate (no signatory, as decided for lms-r17), drawn with jsPDF and downloaded. */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

async function dataUrl(path: string): Promise<string | null> {
  try {
    const res = await fetch(path);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => resolve(null);
      r.readAsDataURL(blob);
    });
  } catch { return null; }
}

export type CertData = {
  id: string; name: string; course: string; organisation: string; completedOn: string; score: number | null; portalName: string; orgName: string; note?: string; verifyUrl: string;
};
type Doc = InstanceType<typeof import('jspdf').jsPDF>;
const safe = (s: string) => s.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_').slice(0, 60);

/** Draws one certificate on the current page of doc. */
function draw(doc: Doc, c: CertData, logo: string | null) {
  const W = 297; const H = 210;

  // background + frame
  doc.setFillColor(250, 250, 255); doc.rect(0, 0, W, H, 'F');
  doc.setFillColor(45, 43, 120); doc.rect(0, 0, W, 16, 'F');
  doc.setFillColor(249, 115, 22); doc.rect(0, 16, W * 0.4, 1.6, 'F');
  doc.setFillColor(109, 75, 216); doc.rect(W * 0.4, 16, W * 0.6, 1.6, 'F');
  doc.setDrawColor(67, 56, 202); doc.setLineWidth(0.8); doc.rect(9, 24, W - 18, H - 33);
  doc.setDrawColor(199, 196, 240); doc.setLineWidth(0.3); doc.rect(12, 27, W - 24, H - 39);
  // corner ornaments
  doc.setDrawColor(249, 115, 22); doc.setLineWidth(1.2);
  for (const [x, y, dx, dy] of [[12, 27, 1, 1], [W - 12, 27, -1, 1], [12, H - 12, 1, -1], [W - 12, H - 12, -1, -1]]) {
    doc.line(x, y, x + 14 * dx, y); doc.line(x, y, x, y + 14 * dy);
  }

  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
  doc.text(c.portalName.toUpperCase(), 14, 10.5);
  doc.setFont('helvetica', 'normal'); doc.text(c.orgName, W - 14, 10.5, { align: 'right' });

  if (logo) doc.addImage(logo, 'PNG', W / 2 - 22, 30, 44, 29);

  doc.setTextColor(22, 27, 58); doc.setFont('helvetica', 'bold'); doc.setFontSize(30);
  doc.text('Certificate of Completion', W / 2, 72, { align: 'center' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(12); doc.setTextColor(100, 108, 134);
  doc.text('This is to certify that', W / 2, 84, { align: 'center' });

  doc.setFont('helvetica', 'bold'); doc.setFontSize(26); doc.setTextColor(67, 56, 202);
  doc.text(c.name, W / 2, 99, { align: 'center' });
  const nw = Math.min(170, doc.getTextWidth(c.name) + 30);
  doc.setDrawColor(249, 115, 22); doc.setLineWidth(0.6); doc.line(W / 2 - nw / 2, 103, W / 2 + nw / 2, 103);

  doc.setFont('helvetica', 'normal'); doc.setFontSize(12); doc.setTextColor(100, 108, 134);
  if (c.organisation) doc.text(`of ${c.organisation}`, W / 2, 111, { align: 'center' });
  doc.text('has successfully completed the course', W / 2, c.organisation ? 120 : 113, { align: 'center' });
  doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(22, 27, 58);
  const lines = doc.splitTextToSize(c.course, 220) as string[];
  doc.text(lines, W / 2, c.organisation ? 132 : 125, { align: 'center' });
  const after = (c.organisation ? 132 : 125) + lines.length * 8;
  if (c.score !== null && c.score !== undefined) {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11.5); doc.setTextColor(100, 108, 134);
    doc.text(`with a score of ${Math.round(c.score)}%`, W / 2, after, { align: 'center' });
  }

  // footer: issuer | id | date
  const fy = H - 30;
  doc.setDrawColor(226, 231, 243); doc.setLineWidth(0.3); doc.line(24, fy - 6, W - 24, fy - 6);
  doc.setFontSize(9); doc.setTextColor(100, 108, 134); doc.setFont('helvetica', 'normal');
  doc.text('Issued by', 26, fy); doc.text('Certificate ID', W / 2, fy, { align: 'center' }); doc.text('Date of completion', W - 26, fy, { align: 'right' });
  doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(22, 27, 58);
  doc.text(c.portalName, 26, fy + 6); doc.text(c.id, W / 2, fy + 6, { align: 'center' }); doc.text(c.completedOn, W - 26, fy + 6, { align: 'right' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(100, 108, 134);
  doc.text(c.orgName, 26, fy + 11);
  if (c.note) doc.text(c.note, W / 2, fy + 11, { align: 'center' });
  doc.setFontSize(8);
  doc.text(`This is a system-generated certificate and does not require a signature. Verify at ${c.verifyUrl}`, W / 2, H - 15, { align: 'center' });

}

async function newDoc() {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const logo = await dataUrl(`${BASE}/emami-group-logo.png`);
  return { doc, logo };
}

export async function downloadCertificate(c: CertData) {
  const { doc, logo } = await newDoc();
  draw(doc, c, logo);
  doc.setProperties({ title: `${c.course} - ${c.name}`, subject: 'Certificate of Completion', author: c.orgName, creator: c.portalName });
  doc.save(`Certificate_${safe(c.course)}_${safe(c.name)}.pdf`);
}

/** Several certificates as one PDF, one page each (bulk download in the admin console). */
export async function downloadCertificates(list: CertData[], fileName: string) {
  if (!list.length) return;
  if (list.length === 1) return downloadCertificate(list[0]);
  const { doc, logo } = await newDoc();
  list.forEach((c, i) => { if (i) doc.addPage('a4', 'landscape'); draw(doc, c, logo); });
  doc.setProperties({ title: fileName, subject: 'Certificates of Completion', author: list[0].orgName, creator: list[0].portalName });
  doc.save(`${safe(fileName)}.pdf`);
}
