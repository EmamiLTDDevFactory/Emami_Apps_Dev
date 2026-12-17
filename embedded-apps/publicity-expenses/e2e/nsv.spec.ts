import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

// Net sales value (Spend vs sales page, MIS report NSV columns, NSV drill-down) and product-wise authorization (Settings > Product access, add user,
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

/** Settings > Product access, as admin. */
async function openAccess(page: Page) {
  await signIn(page, 'admin');
  await page.goto(`${BASE}?v=settings&${Q}`);
  await page.getByRole('tab', { name: /Product access/ }).or(page.getByRole('button', { name: /Product access/ })).first().click();
  await expect(page.getByTestId('access-table')).toBeVisible({ timeout: 60_000 });
}
/** Pick the first product in the drawer; returns its name. The list is closed by a click on neutral text (Escape closes the drawer). */
async function pickProduct(page: Page) {
  const drawer = page.getByTestId('access-edit');
  await drawer.getByTestId('product-access').locator('button[aria-haspopup="listbox"]').click();
  const first = page.getByRole('listbox', { name: 'Product' }).getByRole('option').first();
  const product = ((await first.textContent()) || '').split(' · ')[0].trim();
  await first.click();
  await drawer.getByText('The user will see').click();
  return product;
}
async function backToAll(page: Page, email: string) {
  const row = page.getByTestId('access-table').locator('tr', { hasText: email });
  await row.getByRole('button', { name: 'Edit' }).click();
  const drawer = page.getByTestId('access-edit');
  await drawer.getByRole('button', { name: 'All products' }).or(drawer.getByRole('tab', { name: 'All products' })).first().click();
  await drawer.getByRole('button', { name: 'Save access' }).click();
  await expect(page.getByText(`${email} now sees all products.`)).toBeVisible();
}

test('Product access: the admin picks a product, its category / brand family / type come with it; the viewer sees only it; reset', async ({ page, browser }, info) => {
  test.skip(info.project.name === 'mobile-360', 'desktop flow');
  await openAccess(page);
  const row = page.getByTestId('access-table').locator('tr', { hasText: 'e2e.viewer@emamigroup.com' });
  await row.getByRole('button', { name: 'Edit' }).click();
  const drawer = page.getByTestId('access-edit');
  await drawer.getByRole('button', { name: 'Chosen products only' }).or(drawer.getByRole('tab', { name: 'Chosen products only' })).first().click();
  const product = await pickProduct(page);
  const derived = drawer.getByTestId('access-derived');
  await expect(derived).toContainText(product);
  const cells = derived.locator('tbody tr').first().locator('td');
  for (const k of [1, 2, 3]) await expect(cells.nth(k)).not.toHaveText('–'); // ITEM_CAT, PRD_RNG, PRD_TYP assigned automatically
  await expect(drawer.getByTestId('access-preview')).toContainText('1 product in 1 brand family');
  await drawer.getByRole('button', { name: 'Save access' }).click();
  await expect(page.getByText(`e2e.viewer@emamigroup.com now sees only: ${product}`)).toBeVisible();

  // The viewer: badge, and the product table holds that product only.
  const ctx = await browser.newContext();
  const vp = await ctx.newPage();
  await signIn(vp, 'viewer');
  await vp.goto(`${BASE}?v=brands&${Q}`);
  await expect(vp.getByTestId('scope-badge')).toContainText(product.slice(0, 12), { timeout: 60_000 });
  await expect(vp.getByText('Portfolio table · 1 products')).toBeVisible();
  await ctx.close();
  await backToAll(page, 'e2e.viewer@emamigroup.com');
});

test('Excluded G/L: with chosen products, the viewer spend (Spend vs sales too) leaves the G/L out; reset to all products', async ({ page, browser }, info) => {
  test.skip(info.project.name === 'mobile-360', 'desktop flow');
  await openAccess(page);
  const row = page.getByTestId('access-table').locator('tr', { hasText: 'e2e.viewer@emamigroup.com' });
  await row.getByRole('button', { name: 'Edit' }).click();
  const drawer = page.getByTestId('access-edit');
  await expect(drawer.getByTestId('access-gl-edit')).toHaveCount(0); // all products: no G/L exclusion
  await drawer.getByRole('button', { name: 'Chosen products only' }).or(drawer.getByRole('tab', { name: 'Chosen products only' })).first().click();
  await pickProduct(page);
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
  await backToAll(page, 'e2e.viewer@emamigroup.com');
  await expect(row.getByTestId('access-gls')).toHaveCount(0);
});

test('Add user: a new company address gets the app (role User, new login) with one product in one step', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile-360', 'desktop flow');
  await openAccess(page);
  const email = `e2e.new${Date.now() % 100000}@emamigroup.com`;
  await page.getByTestId('access-add-user').click();
  const drawer = page.getByTestId('access-edit');
  await drawer.getByLabel('New user e-mail').fill(email);
  await drawer.getByLabel('First name').fill('Test');
  await drawer.getByLabel('Last name').fill('New');
  const product = await pickProduct(page);
  await expect(drawer.getByTestId('access-derived')).toContainText(product);
  await drawer.getByRole('button', { name: 'Add user', exact: true }).click();
  await expect(page.getByText(`${email} added to Marketing Spend Analysis (role User, new Emami Apps login)`)).toBeVisible({ timeout: 30_000 });
  const row = page.getByTestId('access-table').locator('tr', { hasText: email });
  await expect(row).toContainText(product);
  await expect(row).toContainText('User');
  // Adding the same person again is refused in the form.
  await page.getByTestId('access-add-user').click();
  await drawer.getByLabel('New user e-mail').fill(email);
  await expect(drawer.getByText('This person already has the app')).toBeVisible();
  await drawer.getByRole('button', { name: 'Cancel' }).click();
});

test('Product access Excel: template downloads prefilled; same file back = nothing to change; edited file saves after the check', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile-360', 'desktop flow');
  const XLSX = await import('xlsx');
  await openAccess(page);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTestId('access-template').click()]);
  const file = await dl.path();
  const wb = XLSX.read(readFileSync(file), { type: 'buffer' });
  expect(wb.SheetNames).toEqual(['Product access', 'Lists', 'Read me']);
  const rows = XLSX.utils.sheet_to_json<(string | null)[]>(wb.Sheets['Product access'], { header: 1, defval: null });
  expect(rows[3]?.slice(0, 3)).toEqual(['Email', 'Access', 'Products']);
  const vi = rows.findIndex((r) => r?.[0] === 'e2e.viewer@emamigroup.com');
  expect(vi).toBeGreaterThan(3);

  // The same file back: checked, nothing to change.
  await page.getByTestId('access-upload-open').click();
  await page.getByLabel('Product access file').setInputFiles(file);
  await expect(page.getByTestId('access-upload-summary')).toContainText('nothing to change', { timeout: 30_000 });
  await page.getByRole('button', { name: 'Cancel' }).click();

  // Viewer -> one product (first of the Lists sheet, with its category / family / type there), saved after the check.
  const lists = XLSX.utils.sheet_to_json<(string | null)[]>(wb.Sheets.Lists, { header: 1, defval: null });
  expect(lists[2]?.slice(0, 4)).toEqual(['Product (PRODUCT)', 'Its category (ITEM_CAT)', 'Its brand family (PRD_RNG)', 'Its product type (PRD_TYP)']);
  const product = String(lists[3]?.[0] ?? '');
  expect(product).not.toBe('');
  expect(String(lists[3]?.[2] ?? '')).not.toBe('');
  rows[vi][1] = 'Chosen products'; rows[vi][2] = product.toLowerCase(); // case does not matter
  const out = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(out, XLSX.utils.aoa_to_sheet(rows), 'Product access');
  const edited = info.outputPath('product-access-edited.xlsx');
  mkdirSync(dirname(edited), { recursive: true });
  writeFileSync(edited, XLSX.write(out, { type: 'buffer', bookType: 'xlsx' }));
  await page.getByTestId('access-upload-open').click();
  await page.getByLabel('Product access file').setInputFiles(edited);
  await expect(page.getByTestId('access-upload-summary')).toContainText('1 new access', { timeout: 30_000 });
  await page.getByRole('button', { name: 'Save 1 change' }).click();
  await expect(page.getByText(/Product access saved from product-access-edited\.xlsx: 0 new users, 1 new access/)).toBeVisible();
  const row = page.getByTestId('access-table').locator('tr', { hasText: 'e2e.viewer@emamigroup.com' });
  await expect(row).toContainText(product);
  await backToAll(page, 'e2e.viewer@emamigroup.com');
});
