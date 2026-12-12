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
