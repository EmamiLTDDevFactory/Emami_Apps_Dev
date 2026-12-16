import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

// Net sales value (Spend vs sales page, MIS report NSV columns, NSV drill-down) and brand access (Settings > Brand access,
// enforced by the server) against the mock backend.
const BASE = '/apps/publicity-expenses/';
const Q = 'fy=2026&pp=1-7';

async function signIn(page: Page, who: 'admin' | 'viewer') {
  const token = who === 'admin' ? process.env.E2E_TOKEN || '' : process.env.E2E_VIEWER_TOKEN || '';
  expect(token, 'E2E_TOKEN / E2E_VIEWER_TOKEN (printed by e2e/mock-server.js)').not.toBe('');
  await page.goto(`${BASE}?${Q}`);
  await page.evaluate(([t, e]) => { localStorage.setItem('emami_apps_session_token', t); localStorage.setItem('emami_apps_user_email', e); }, [token, who === 'admin' ? 'e2e.user@emamigroup.com' : 'e2e.viewer@emamigroup.com']);
}

test('Spend vs sales: KPIs, table, and the NSV drill-down adds up to the figure clicked', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile-360', 'desktop flow');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await signIn(page, 'admin');
  await page.goto(`${BASE}?v=sales&${Q}`);
  await expect(page.getByText('A&P % of NSV').first()).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('sales-table')).toBeVisible();
  await expect(page.getByTestId('nsv-channels')).toContainText('Mock channel 10');
  await expect(page.getByTestId('unalloc-reasons')).toContainText('not in ZPROD_HIERARCHY');
  await page.getByRole('button', { name: /Net sales value · /i }).click();
  await expect(page.getByTestId('nsv-drill-check')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('nsv-drill-basis')).toContainText('SE16N');
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});

test('MIS report: Show NSV adds the columns; the TOTAL NSV drills to lines that add up', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile-360', 'desktop flow');
  await signIn(page, 'admin');
  await page.goto(`${BASE}?v=report&${Q}`);
  await expect(page.getByTestId('mis-grid')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('[data-col="nsv"]')).toHaveCount(0);
  await page.getByTestId('nsv-toggle').click();
  await expect(page.locator('[data-col="nsv"]').first()).toBeVisible();
  await expect(page.locator('[data-col="nsv-ratio"]').first()).toContainText('%');
  await page.locator('button[data-drill-nsv="grand"]').first().click();
  await expect(page.getByTestId('nsv-drill-check')).toBeVisible({ timeout: 30_000 });
});

test('Brand access: an admin limits the viewer to one brand family; the viewer sees only it; reset to all brands', async ({ page, browser }, info) => {
  test.skip(info.project.name === 'mobile-360', 'desktop flow');
  await signIn(page, 'admin');
  await page.goto(`${BASE}?v=settings&${Q}`);
  await page.getByRole('tab', { name: /Brand access/ }).or(page.getByRole('button', { name: /Brand access/ })).first().click();
  await expect(page.getByTestId('access-table')).toBeVisible({ timeout: 60_000 });
  const row = page.getByTestId('access-table').locator('tr', { hasText: 'e2e.viewer@emamigroup.com' });
  await row.getByRole('button', { name: 'Edit' }).click();
  const drawer = page.getByTestId('access-edit');
  await drawer.getByRole('button', { name: 'Chosen brands only' }).or(drawer.getByRole('tab', { name: 'Chosen brands only' })).first().click();
  await drawer.locator('button[aria-haspopup="listbox"]', { hasText: 'Family' }).click();
  const first = page.getByRole('listbox', { name: 'Family' }).getByRole('option').first();
  const family = ((await first.textContent()) || '').split(' · ')[0].trim();
  await first.click();
  await expect(drawer.getByTestId('access-preview')).toContainText('1 brand family');
  await drawer.getByRole('button', { name: 'Save access' }).click();
  await expect(page.getByText(`e2e.viewer@emamigroup.com now sees only: ${family}`)).toBeVisible();

  // The viewer: badge, and the brand table holds that family only.
  const ctx = await browser.newContext();
  const vp = await ctx.newPage();
  await signIn(vp, 'viewer');
  await vp.goto(`${BASE}?v=brands&${Q}`);
  await expect(vp.getByTestId('scope-badge')).toContainText(family, { timeout: 60_000 });
  await expect(vp.getByText('Portfolio table · 1 brand families')).toBeVisible();
  await ctx.close();

  // Back to all brands.
  await row.getByRole('button', { name: 'Edit' }).click();
  await drawer.getByRole('button', { name: 'All brands' }).or(drawer.getByRole('tab', { name: 'All brands' })).first().click();
  await drawer.getByRole('button', { name: 'Save access' }).click();
  await expect(page.getByText('e2e.viewer@emamigroup.com now sees all brands.')).toBeVisible();
});

test('Sales org filter: EM01 + EM02 by default, so=all = every org; several sales orgs picked narrow net sales on Spend vs sales; the URL keeps them', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile-360', 'desktop flow');
  await signIn(page, 'admin');
  await page.goto(`${BASE}?v=sales&${Q}`);
  await expect(page.getByTestId('sales-table')).toBeVisible({ timeout: 60_000 });
  // Opens on EM01 + EM02 by default.
  await expect(page.getByTestId('selection-line')).toContainText('net sales of sales org EM01, EM02');
  await expect(page).toHaveURL(/so=EM01(%7C|\|)EM02/);
  await page.goto(`${BASE}?v=sales&${Q}&so=all`);
  await expect(page.getByTestId('sales-table')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('sales-org-note')).toHaveCount(0);
  await page.locator('button[aria-haspopup="listbox"]', { hasText: 'Sales org' }).click();
  const opts = page.getByRole('listbox', { name: 'Sales org' }).getByRole('option');
  expect(await opts.count()).toBeGreaterThan(1);
  await opts.nth(0).click();
  await opts.nth(1).click();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('sales-org-note')).toBeVisible();
  await expect(page.getByTestId('selection-line')).toContainText('net sales of sales org');
  await expect(page).toHaveURL(/so=[A-Z0-9]+%7C[A-Z0-9]+|so=[A-Z0-9]+\|[A-Z0-9]+/);
});

test('Excluded G/L: with chosen brands, the viewer spend (Spend vs sales too) leaves the G/L out; reset to all brands', async ({ page, browser }, info) => {
  test.skip(info.project.name === 'mobile-360', 'desktop flow');
  await signIn(page, 'admin');
  await page.goto(`${BASE}?v=settings&${Q}`);
  await page.getByRole('tab', { name: /Brand access/ }).or(page.getByRole('button', { name: /Brand access/ })).first().click();
  await expect(page.getByTestId('access-table')).toBeVisible({ timeout: 60_000 });
  const row = page.getByTestId('access-table').locator('tr', { hasText: 'e2e.viewer@emamigroup.com' });
  await row.getByRole('button', { name: 'Edit' }).click();
  const drawer = page.getByTestId('access-edit');
  await expect(drawer.getByTestId('access-gl-edit')).toHaveCount(0); // all brands: no G/L exclusion
  await drawer.getByRole('button', { name: 'Chosen brands only' }).or(drawer.getByRole('tab', { name: 'Chosen brands only' })).first().click();
  await drawer.locator('button[aria-haspopup="listbox"]', { hasText: 'Family' }).click();
  await page.getByRole('listbox', { name: 'Family' }).getByRole('option').first().click();
  await drawer.getByText('The user will see').click(); // closes the list (Escape would close the drawer)
  await drawer.locator('button[aria-haspopup="listbox"]', { hasText: 'Exclude G/L' }).click();
  const first = page.getByRole('listbox', { name: 'Exclude G/L' }).getByRole('option').first();
  const gl = ((await first.textContent()) || '').split(' · ')[0].trim();
  await first.click();
  await drawer.getByText('The user will see').click(); // closes the list (Escape would close the drawer)
  await drawer.getByRole('button', { name: 'Save access' }).click();
  await expect(page.getByText(`Spend without G/L ${gl}.`)).toBeVisible();
  await expect(row.getByTestId('access-gls')).toContainText(gl);

  const ctx = await browser.newContext();
  const vp = await ctx.newPage();
  await signIn(vp, 'viewer');
  await vp.goto(`${BASE}?v=sales&${Q}`);
  await expect(vp.getByTestId('gl-excluded-line')).toBeVisible({ timeout: 60_000 });
  await ctx.close();

  await row.getByRole('button', { name: 'Edit' }).click();
  await drawer.getByRole('button', { name: 'All brands' }).or(drawer.getByRole('tab', { name: 'All brands' })).first().click();
  await drawer.getByRole('button', { name: 'Save access' }).click();
  await expect(page.getByText('e2e.viewer@emamigroup.com now sees all brands.')).toBeVisible();
  await expect(row.getByTestId('access-gls')).toHaveCount(0);
});

test('Brand access Excel: template downloads prefilled; same file back = nothing to change; edited file saves after the check', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile-360', 'desktop flow');
  const XLSX = await import('xlsx');
  await signIn(page, 'admin');
  await page.goto(`${BASE}?v=settings&${Q}`);
  await page.getByRole('tab', { name: /Brand access/ }).or(page.getByRole('button', { name: /Brand access/ })).first().click();
  await expect(page.getByTestId('access-table')).toBeVisible({ timeout: 60_000 });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTestId('access-template').click()]);
  const file = await dl.path();
  const wb = XLSX.read(readFileSync(file), { type: 'buffer' });
  expect(wb.SheetNames).toEqual(['Brand access', 'Lists', 'Read me']);
  const rows = XLSX.utils.sheet_to_json<(string | null)[]>(wb.Sheets['Brand access'], { header: 1, defval: null });
  expect(rows[3]?.[0]).toBe('Email');
  const vi = rows.findIndex((r) => r?.[0] === 'e2e.viewer@emamigroup.com');
  expect(vi).toBeGreaterThan(3);

  // The same file back: checked, nothing to change.
  await page.getByTestId('access-upload-open').click();
  await page.getByLabel('Brand access file').setInputFiles(file);
  await expect(page.getByTestId('access-upload-summary')).toContainText('nothing to change', { timeout: 30_000 });
  await page.getByRole('button', { name: 'Cancel' }).click();

  // Viewer -> one brand family (first value of the Lists sheet), saved after the check.
  const lists = XLSX.utils.sheet_to_json<(string | null)[]>(wb.Sheets.Lists, { header: 1, defval: null });
  const family = String(lists[3]?.[2] ?? '');
  expect(family).not.toBe('');
  rows[vi][1] = 'Chosen brands'; rows[vi][3] = family;
  const out = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(out, XLSX.utils.aoa_to_sheet(rows), 'Brand access');
  const edited = info.outputPath('brand-access-edited.xlsx');
  mkdirSync(dirname(edited), { recursive: true });
  writeFileSync(edited, XLSX.write(out, { type: 'buffer', bookType: 'xlsx' }));
  await page.getByTestId('access-upload-open').click();
  await page.getByLabel('Brand access file').setInputFiles(edited);
  await expect(page.getByTestId('access-upload-summary')).toContainText('1 new', { timeout: 30_000 });
  await page.getByRole('button', { name: 'Save 1 change' }).click();
  await expect(page.getByText(/Brand access saved from brand-access-edited\.xlsx: 1 new/)).toBeVisible();
  const row = page.getByTestId('access-table').locator('tr', { hasText: 'e2e.viewer@emamigroup.com' });
  await expect(row).toContainText(family);

  // Back to all brands.
  await row.getByRole('button', { name: 'Edit' }).click();
  const drawer = page.getByTestId('access-edit');
  await drawer.getByRole('button', { name: 'All brands' }).or(drawer.getByRole('tab', { name: 'All brands' })).first().click();
  await drawer.getByRole('button', { name: 'Save access' }).click();
  await expect(page.getByText('e2e.viewer@emamigroup.com now sees all brands.')).toBeVisible();
});
