import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import * as XLSX from 'xlsx';

// Settings (admin): exclusion rules picked from the CDS results, budget upload round-trip from the template, mapping.
// Desktop only (the same screens are covered at 360 px for layout by the screen tour below).
const BASE = '/apps/publicity-expenses/';
const SHOTS = process.env.E2E_SHOTS || '';

async function signIn(page: Page, token = process.env.E2E_TOKEN || '', email = 'e2e.user@emamigroup.com') {
  expect(token, 'token printed by e2e/mock-server.js').not.toBe('');
  await page.goto(`${BASE}?fy=2026&p=7`);
  await page.evaluate(([t, e]) => { localStorage.setItem('emami_apps_session_token', t); localStorage.setItem('emami_apps_user_email', e); }, [token, email]);
}
const crore = (s: string) => Number(s.replace(/[^\d.]/g, ''));
// Capture the workbooks the page builds: a real browser download leaves Playwright + system Edge with a TargetClosedError
// at teardown (2026-11-23), although the file itself is fine. The Blob is taken where the page creates its URL (a fetch
// of the blob: URL would be refused by the production CSP).
async function captureFiles(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __file?: { name: string; b64: string } };
    const blobs = new Map<string, Blob>();
    const create = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (b: Blob | MediaSource) => { const u = create(b); if (b instanceof Blob) blobs.set(u, b); return u; };
    HTMLAnchorElement.prototype.click = function click(this: HTMLAnchorElement) {
      const blob = blobs.get(this.href);
      if (!this.download || !blob) return;
      const name = this.download;
      blob.arrayBuffer().then((buf) => {
        let s = ''; new Uint8Array(buf).forEach((b) => { s += String.fromCharCode(b); });
        w.__file = { name, b64: btoa(s) };
      });
    };
  });
}
async function takeFile(page: Page) {
  await page.waitForFunction(() => !!(window as unknown as { __file?: unknown }).__file, null, { timeout: 30_000 });
  const f = await page.evaluate(() => { const w = window as unknown as { __file: { name: string; b64: string } }; const x = w.__file; delete (w as { __file?: unknown }).__file; return x; });
  return { name: f.name, wb: XLSX.read(Buffer.from(f.b64, 'base64'), { type: 'buffer' }) };
}
const writeXlsx = (file: string, sheets: [string, unknown[][]][]) => {
  const wb = XLSX.utils.book_new();
  for (const [n, rows] of sheets) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), n);
  fs.writeFileSync(file, XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
};

test('a viewer has no Settings; an admin has', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile-360', 'role check is layout independent');
  await signIn(page, process.env.E2E_VIEWER_TOKEN, 'e2e.viewer@emamigroup.com');
  await page.goto(`${BASE}?v=overview&fy=2026&p=7`);
  await expect(page.getByText('Total A&P spend').first()).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole('button', { name: /Settings/ })).toHaveCount(0);
  await signIn(page);
  await page.goto(`${BASE}?v=overview&fy=2026&p=7`);
  await expect(page.getByRole('button', { name: /Settings/ })).toBeVisible({ timeout: 60_000 });
});

test('exclusion rule picked from the data removes its amount everywhere; "show without" brings it back', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile-360', 'desktop flow');
  await signIn(page);
  // Baseline = the report without any rule (x=0), so rules left by other runs do not matter.
  await page.goto(`${BASE}?v=overview&fy=2026&p=7&u=crore&x=0`);
  const kpi = page.getByText(/^₹ [\d.,]+ Cr$/).first();
  await expect(kpi).toBeVisible({ timeout: 60_000 });
  const before = crore(await kpi.innerText());
  await page.getByRole('button', { name: 'Apply exclusions' }).click();

  await page.getByRole('button', { name: /Settings/ }).click();
  await page.getByRole('button', { name: 'Add rule' }).click();
  const drawer = page.locator('[role=dialog]');
  await expect(drawer.getByText('New rule')).toBeVisible();
  await drawer.getByLabel('Dimension').selectOption('GL');
  // Pick the two largest G/L accounts from the list built from the CDS results.
  const firstRows = drawer.locator('tbody tr');
  await expect(firstRows.first()).toBeVisible({ timeout: 30_000 });
  await firstRows.nth(0).click();
  await firstRows.nth(1).click();
  await expect(drawer.getByText(/this rule on its own removes/)).toBeVisible({ timeout: 15_000 });
  await drawer.getByLabel('Reason').fill('E2E: corporate campaign, not product A&P');
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/d-rule-editor.png` });
  await drawer.getByRole('button', { name: 'Add rule' }).click();
  const added = page.getByText(/Rule #\d+ added/);
  await expect(added).toBeVisible({ timeout: 15_000 });
  const id = Number(/#(\d+)/.exec(await added.innerText())![1]);
  await expect(page.getByText('In force').first()).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/d-exclusions.png`, fullPage: true });

  await page.getByRole('button', { name: /Overview/ }).click();
  await expect(page.getByTestId('exclusion-banner')).toContainText(/\d+ exclusion rules? in force remove/);
  await page.getByTestId('exclusion-banner').getByRole('button', { name: 'Which rules?' }).click();
  await expect(page.getByTestId('exclusion-banner')).toContainText(`#${id}`);
  await expect.poll(async () => crore(await page.getByText(/^₹ [\d.,]+ Cr$/).first().innerText()), { timeout: 30_000 }).toBeLessThan(before - 1);
  await page.getByRole('button', { name: 'Show without' }).click();
  await expect(page.getByText('without').first()).toBeVisible();
  await expect.poll(async () => crore(await page.getByText(/^₹ [\d.,]+ Cr$/).first().innerText()), { timeout: 30_000 }).toBe(before);
  await page.getByRole('button', { name: 'Apply exclusions' }).click();
  await expect(page.getByTestId('exclusion-banner')).toBeVisible({ timeout: 30_000 });

  // Clean up: delete the rule again.
  await page.getByTestId('exclusion-banner').getByRole('button', { name: 'Manage' }).click();
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: `Delete rule ${id}`, exact: true }).click();
  await expect(page.getByText(`Rule #${id} deleted`)).toBeVisible({ timeout: 15_000 });
});

test('budget upload: template -> fill -> check -> save as a version -> report uses it', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile-360', 'desktop flow');
  await signIn(page);
  await page.goto(`${BASE}?v=settings&fy=2026&p=7`);
  await page.getByRole('tab', { name: /Budget upload/ }).click();
  const adv = page.getByTestId('budget-advanced');
  await adv.locator('summary').click({ timeout: 60_000 });
  await expect(adv.getByText('Upload a budget - code-based template')).toBeVisible();
  await adv.getByRole('tab', { name: /RB · revised/ }).click();
  await captureFiles(page);
  await adv.getByRole('button', { name: /Template \(RB/ }).click();
  const file = await takeFile(page);
  expect(file.name).toMatch(/-RB-lakh\.xlsx$/);
  const dir = test.info().outputPath();
  fs.mkdirSync(dir, { recursive: true });

  // Fill 30 lines: annual 12 lakh each, the first one phased by month.
  const wb = file.wb;
  expect(wb.SheetNames).toEqual(['Budget', 'Read me']);
  const ws = wb.Sheets.Budget;
  const rows = XLSX.utils.sheet_to_json<(string | number | null)[]>(ws, { header: 1, defval: null });
  const head = rows[0] as string[];
  expect(head[0]).toBe('Fiscal year');
  expect(rows[1][0]).toBe(2026);
  const ai = head.indexOf('Annual'); const apr = head.indexOf('Apr');
  for (let i = 1; i <= 30; i++) rows[i][ai] = 12;
  for (let m = 0; m < 12; m++) rows[1][apr + m] = m === 6 ? 2 : 10 / 11;
  const out = path.join(dir, 'publicity-expenses-budget-FY27-RB-lakh-filled.xlsx');
  const wb2 = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb2, XLSX.utils.aoa_to_sheet(rows), 'Budget');
  fs.writeFileSync(out, XLSX.write(wb2, { type: 'buffer', bookType: 'xlsx' }));

  await adv.getByLabel('Budget file', { exact: true }).setInputFiles(out);
  const check = page.getByTestId('budget-check');
  await expect(check).toContainText('30 budget lines', { timeout: 30_000 });
  await expect(check).toContainText('ready to save');
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/d-budget-check.png`, fullPage: true });
  await adv.getByLabel('Version note').fill('E2E RB');
  await page.getByRole('button', { name: /Save as RB FY'27 v\d+/ }).click();
  await expect(page.getByText(/RB FY'27 version \d+ saved and active/)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Budget: mock')).toHaveCount(0);

  await page.getByRole('button', { name: /Budget vs actual/ }).click();
  await expect(page.getByText('mock figures')).toHaveCount(0);
  await expect(page.getByText(/Utilisation/).first()).toBeVisible();
  // PY budget: FY'26 not uploaded -> dummy, said on the screen; the KPI compares RB with the PY RB of the same periods.
  await expect(page.getByTestId('py-budget-dummy')).toBeVisible();
  await expect(page.getByText(/RB budget vs/)).toBeVisible();
  // Versioning: the uploaded RB is the budget in force; no OB column next to it.
  await expect(page.getByText('Budget in force', { exact: true })).toBeVisible();
  await expect(page.getByText(/Revised budget - replaces the OB/)).toBeVisible();
  await expect(page.getByRole('columnheader', { name: /^OB / })).toHaveCount(0);
});

test('simple budget: IT links brand names, users upload their sheets in Rs crore, an unknown brand is linked in the check', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile-360', 'desktop flow');
  await signIn(page);
  await page.goto(`${BASE}?v=settings&fy=2026&p=7`);
  await page.getByRole('tab', { name: /Budget upload/ }).click();
  const simple = page.getByTestId('budget-simple');
  await expect(simple).toBeVisible({ timeout: 60_000 });
  const dir = test.info().outputPath();
  fs.mkdirSync(dir, { recursive: true });

  // IT: download the IT file (its second sheet lists the SAP report rows), link two brand names, mark a total row, upload.
  const adv = page.getByTestId('budget-advanced');
  await adv.locator('summary').click();
  await captureFiles(page);
  await adv.getByTestId('budget-brands-download').click();
  const it = await takeFile(page);
  expect(it.wb.SheetNames).toEqual(['Brand link', 'SAP report rows']);
  const ref = XLSX.utils.sheet_to_json<string[]>(it.wb.Sheets['SAP report rows'], { header: 1, defval: '' }).slice(3).filter((r) => r[0]);
  expect(ref.length).toBeGreaterThan(5);
  const [k1, k2] = [ref[0][0], ref[1][0]];
  const itFile = path.join(dir, 'budget-brand-names-IT.xlsx');
  writeXlsx(itFile, [['Brand link', [['For IT'], [], [], ['Brand name', 'Use as', 'Reporting key', 'SAP product (info)', 'Brand family (info)', 'Note'],
    ['E2E Brand One', 'Brand', k1], ['E2E RANGE TOTAL', 'Total row', ''], ['E2E Brand New', 'Brand', '']]]]);
  await adv.getByLabel('Brand names file').setInputFiles(itFile);
  await expect(page.getByText(/3 names - 1 linked \(0 new products\), 1 total rows/)).toBeVisible({ timeout: 15_000 });
  await page.getByTestId('budget-brands-save').click();
  await expect(page.getByText(/Brand-name list saved: 3 names/)).toBeVisible();
  // On screen: a launch SAP does not have yet is added as a new product (no file, no IT).
  await adv.getByTestId('budget-brands-edit').click();
  const editor = page.getByTestId('budget-brands-editor');
  await editor.getByLabel('Find a brand name').fill('E2E Launch');
  await editor.getByTestId('budget-brands-add').click();
  await expect(editor.getByLabel('Link for E2E Launch')).toHaveValue('__new');
  if (SHOTS) await editor.screenshot({ path: `${SHOTS}/g3-brand-editor.png` });
  await editor.getByTestId('budget-brands-check').click();
  await expect(page.getByTestId('budget-brands-confirm')).toContainText('4 names - 2 linked (1 new products)');
  await page.getByTestId('budget-brands-save').click();
  await expect(page.getByText(/Brand-name list saved: 4 names/)).toBeVisible();
  await adv.locator('summary').click();

  // Users: the template is one sheet per head, brand names + 12 months, Rs crore.
  if (SHOTS) await simple.screenshot({ path: `${SHOTS}/g1-simple-card.png` });
  await simple.getByRole('button', { name: /Template FY'27 OB/ }).click();
  const tpl = await takeFile(page);
  expect(tpl.name).toMatch(/-OB-Rs-crore\.xlsx$/);
  expect(tpl.wb.SheetNames).toEqual(['Start here', 'ATL', 'Film', 'BTL Research', 'BTL Others', 'Visibility MT', 'Visibility E-com', 'Model', 'Creative']);
  const atl = XLSX.utils.sheet_to_json<unknown[]>(tpl.wb.Sheets.ATL, { header: 1, defval: null });
  expect(atl[1].slice(0, 2)).toEqual(['Brand', 'Apr-26']);
  expect(atl.slice(2).map((r) => r[0])).toEqual(['E2E Brand One', 'E2E Brand New', 'E2E Launch']);

  const m = (...v: number[]) => [...v, ...Array(12 - v.length).fill(null)];
  const users = path.join(dir, 'budget-simple-users.xlsx');
  writeXlsx(users, [
    ['Start here', [['Marketing budget'], [], ['Fiscal year', '2026-27'], ['Budget', 'RB (revised budget)'], ['Amounts in', 'Rs crore']]],
    ['ATL', [['ATL budget'], ['Brand', ...atl[1].slice(1) as string[]], ['E2E Brand One', ...m(1, 1)], ['E2E RANGE TOTAL', ...m(9)], ['E2E Brand New', ...m(0.5)], ['E2E Launch', ...m(0.3)]]],
    ['BTL Others', [['BTL Others budget'], ['Brand', ...atl[1].slice(1) as string[]], ['  e2e brand one ', ...m(0.25, -0.25)]]],
  ]);
  await simple.getByLabel('Simple budget file').setInputFiles(users);
  const check = page.getByTestId('budget-simple-check');
  await expect(check).toContainText('RB FY\'27', { timeout: 30_000 });
  await expect(check).toContainText('sheets ATL, BTL Others');
  await expect(check).toContainText(/total row/);
  await expect(check).toContainText('Negative amounts made positive: BTL Others, e2e brand one (May)');
  await expect(check).not.toContainText('NEW-E2E-LAUNCH');
  // The RB saved by the test above stays for the heads not in this file (each team uploads only its sheets).
  await expect(check).toContainText(/Kept from the active RB v\d+ \(not in this file\): .*Creative/);
  const lines = async () => Number((await check.textContent())?.match(/(\d+) budget lines/)?.[1]);
  const before = await lines();
  const unlinked = page.getByTestId('budget-unlinked');
  await expect(unlinked).toContainText('E2E Brand New');
  await expect(unlinked).toContainText('Rs 0.5 crore not loaded');
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/d-budget-simple-check.png`, fullPage: true });
  if (SHOTS) await page.getByTestId('budget-unlinked').screenshot({ path: `${SHOTS}/g2-link-once.png` });

  // Link the new brand once, the file is checked again: 3 lines, Rs 2.5 crore = 250 lakh.
  await unlinked.getByLabel('SAP product for E2E Brand New').selectOption(k2);
  await unlinked.getByRole('button', { name: /Save links and check again/ }).click();
  await expect(page.getByText(/1 brand name\(s\) linked/)).toBeVisible({ timeout: 15_000 });
  await expect.poll(lines).toBe(before + 1);
  await expect(page.getByTestId('budget-unlinked')).toHaveCount(0);
  if (SHOTS) await check.screenshot({ path: `${SHOTS}/g2-check-ready.png` });
  await page.getByTestId('budget-simple-save').click();
  await expect(page.getByText(/RB FY'27 version \d+ saved and active/)).toBeVisible({ timeout: 15_000 });

  // SAP now has the launch: link it on screen; its loaded budget moves to the SAP row (new version, shown first).
  await adv.locator('summary').click();
  await adv.getByTestId('budget-brands-edit').click();
  await editor.getByRole('tab', { name: 'New products' }).click();
  await editor.getByLabel('Link for E2E Launch').selectOption(k1);
  await editor.getByTestId('budget-brands-check').click();
  const confirmBox = page.getByTestId('budget-brands-confirm');
  await expect(confirmBox).toContainText(/E2E Launch: NEW-E2E-LAUNCH → /);
  await expect(confirmBox).toContainText(/Move the budget already loaded with them: RB FY'27 v\d+ \(1 line,/);
  if (SHOTS) await confirmBox.screenshot({ path: `${SHOTS}/g4-relink-confirm.png` });
  await page.getByTestId('budget-brands-save').click();
  await expect(page.getByText(/Loaded budget moved with the changed links: new version RB FY'27 v\d+/)).toBeVisible({ timeout: 15_000 });
});

test('mapping: a header group can change spend class', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile-360', 'desktop flow');
  await signIn(page);
  await page.goto(`${BASE}?v=settings&fy=2026&p=7`);
  await page.getByRole('tab', { name: /Mappings/ }).click();
  await expect(page.getByText('Report-header groups')).toBeVisible({ timeout: 60_000 });
  await page.getByRole('radiogroup', { name: 'Creative spend class' }).getByRole('radio', { name: 'BTL' }).click();
  await expect(page.getByText('Unsaved changes').first()).toBeVisible();
  await page.getByRole('button', { name: 'Save mapping' }).first().click();
  await expect(page.getByText('Mapping saved')).toBeVisible({ timeout: 15_000 });
  // Put it back.
  await page.getByRole('radiogroup', { name: 'Creative spend class' }).getByRole('radio', { name: 'ATL' }).click();
  await page.getByRole('button', { name: 'Save mapping' }).first().click();
  await expect(page.getByText('Mapping saved')).toBeVisible({ timeout: 15_000 });
  await page.getByRole('tab', { name: /Audit log/ }).click();
  await expect(page.getByText('Mapping saved').first()).toBeVisible({ timeout: 15_000 });
});
