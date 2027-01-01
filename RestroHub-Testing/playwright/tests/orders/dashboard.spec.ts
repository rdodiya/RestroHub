import { test, expect } from '../../src/support/fixtures';
import { BranchesPage } from '../../src/pages/BranchesPage';
import { TablesPage } from '../../src/pages/TablesPage';
import { DashboardPage } from '../../src/pages/DashboardPage';
import { seedOrder } from '../../src/support/db';
import { tag, ensureCatalog, tenantInfo, FOOD_A, PRICE_A } from './shared';
import type { Page } from '@playwright/test';

// Flow 6.6, dashboard stat cards. Each test owns a fresh branch (made through the owner UI), so
// the figures are exact: the branch has only the orders this test inserted. The UI cannot make an
// order on a branch other than the owner's default one, so the rows come from seedOrder (db.ts).
test.describe('dashboard stats @p0 @flow-6.6', () => {
  test.beforeAll(async ({ browser, baseURL }) => {
    await ensureCatalog(browser, baseURL, tenantInfo());
  });

  async function freshBranch(page: Page, label: string, orders: number) {
    const branchId = await new BranchesPage(page).create(tag(label));
    if (orders) await new TablesPage(page).add(branchId, 5);
    for (let i = 0; i < orders; i++) seedOrder({ branchId, tableNumber: 5, foodName: FOOD_A, customer: tag(`${label}-o${i}`), minutesAgo: 1 });
    await page.goto('/admin/dashboard', { waitUntil: 'networkidle' });
    await page.getByRole('banner').getByRole('combobox').selectOption(String(branchId));
    return { branchId, dash: new DashboardPage(page) };
  }

  test('cards show the day figures of the selected branch @smoke', async ({ asRole }) => {
    const page = await asRole('ADMIN');
    const { dash } = await freshBranch(page, 'dash-vals', 3);
    await expect(dash.value("Today's Orders")).toHaveText('3');
    await expect(dash.value('Gross Order Value')).toHaveText(`₹${3 * PRICE_A}`);
    await expect(dash.value('Pending')).toHaveText('3');
    await expect(page.locator('main')).not.toContainText(/NaN|undefined|Infinity/);
  });

  test('the average order value card is shown', async ({ asRole }) => {
    // F6.6-7: the API sends the figure as avgOrderValue, StatsSection reads averageOrderValue, so
    // the card is filtered out as "missing" and the owner never sees it.
    test.fail(true, 'F6.6-7: Average Order Value card never renders (avgOrderValue vs averageOrderValue)');
    const page = await asRole('ADMIN');
    const { dash } = await freshBranch(page, 'dash-avg', 2);
    await expect(dash.value("Today's Orders")).toHaveText('2');
    await expect(dash.value('Average Order Value')).toHaveText(`₹${PRICE_A}`, { timeout: 3000 });
  });

  test('a branch with no orders shows zeros, not blanks or NaN', async ({ asRole }) => {
    const page = await asRole('ADMIN');
    const { dash } = await freshBranch(page, 'dash-zero', 0);
    await expect(dash.value("Today's Orders")).toHaveText('0');
    await expect(dash.value('Gross Order Value')).toHaveText('₹0');
    await expect(dash.value('Pending')).toHaveText('0');
    await expect(page.locator('main')).not.toContainText(/NaN|undefined|Infinity|null/);
  });

  test('the live orders feed lists the orders of the branch whose figures are shown', async ({ asRole }) => {
    // F6.6-5: StatsSection and Orders use the selected branch, LiveOrders reads the owner's default
    // branch (fetchRestaurantId), so after switching branch the cards and the feed describe different branches.
    test.fail(true, 'F6.6-5: Live Orders Feed ignores the selected branch');
    const page = await asRole('ADMIN');
    const { dash } = await freshBranch(page, 'dash-feed', 1);
    await expect(dash.value("Today's Orders")).toHaveText('1');
    await expect(dash.feedCard(tag('dash-feed-o0'))).toBeVisible({ timeout: 5000 });
  });

  test('on a phone the stat cards sit two to a row with no sideways scroll', async ({ asRole }) => {
    const page = await asRole('ADMIN');
    await page.setViewportSize({ width: 390, height: 844 });
    const { dash } = await freshBranch(page, 'dash-mobile', 1);
    await expect(dash.value("Today's Orders")).toHaveText('1');
    const boxes = await Promise.all(["Today's Orders", 'Gross Order Value', 'Pending'].map((n) => dash.statCard(n).boundingBox()));
    const [a, b, c] = boxes as NonNullable<(typeof boxes)[number]>[];
    expect(Math.abs(a.y - b.y), 'first two cards share a row').toBeLessThan(2);
    expect(b.x).toBeGreaterThan(a.x + a.width - 2);
    expect(c.y, 'third card wraps to the next row').toBeGreaterThan(a.y + a.height - 2);
    expect(b.x + b.width).toBeLessThanOrEqual(390);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
