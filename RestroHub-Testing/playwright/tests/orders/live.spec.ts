import { test, expect } from '../../src/support/fixtures';
import { MenusPage } from '../../src/pages/MenusPage';
import { OrdersPage } from '../../src/pages/OrdersPage';
import { KdsPage } from '../../src/pages/KdsPage';
import { DashboardPage } from '../../src/pages/DashboardPage';
import { publishTestSite } from '../../src/support/db';
import { tag, ensureCatalog, tenantInfo, CAT, FOOD_A, PRICE_A } from './shared';
import type { Page } from '@playwright/test';

// Flow 6.6, live updates. A diner orders on the real public page (second browser context) and the
// staff screens must show it without a reload. The public page needs a published site and a menu
// that holds the category; the UI cannot link a category to a menu nor create a site for a new
// restaurant, so publishTestSite (db.ts) does both for this autotest restaurant.
const LIVE_TABLE = 43;
const MENU = tag('ord-menu');
let tableId: number;

test.describe('live orders @p0 @flow-6.6', () => {
  test.beforeAll(async ({ browser, baseURL }) => {
    const tenant = tenantInfo();
    const ids = await ensureCatalog(browser, baseURL, tenant);
    tableId = ids[LIVE_TABLE]!;
    const ctx = await browser.newContext({ baseURL, storageState: '.auth/ADMIN.json' });
    try {
      const page = await ctx.newPage();
      const menus = new MenusPage(page);
      await menus.goto();
      await page.getByRole('banner').getByRole('combobox').selectOption(String(tenant.branchId));
      await menus.tab('Menus');
      await page.waitForLoadState('networkidle');
      if (!(await menus.menuCard(MENU).count())) await menus.createMenu(MENU); // a restarted worker runs this hook again
    } finally {
      await ctx.close();
    }
    publishTestSite({ restaurantName: tenant.restaurantName, menuName: MENU, categoryName: CAT });
  });

  /** The diner, in a context of their own with no login. */
  async function diner(browser: import('@playwright/test').Browser, baseURL: string | undefined) {
    const ctx = await browser.newContext({ baseURL });
    const page = await ctx.newPage();
    const t = tenantInfo();
    await page.goto(`/Restrohub/${t.restaurantName}/${t.branchId}?tableId=${tableId}&table=${LIVE_TABLE}`, { waitUntil: 'networkidle' });
    return { ctx, page };
  }

  async function orderAs(page: Page, name: string, note: string) {
    await expect(page.getByText(`Table #${LIVE_TABLE}`).first()).toBeVisible();
    await page.locator('.menu-item-body').filter({ hasText: FOOD_A }).getByRole('button', { name: 'Add' }).click();
    await page.getByRole('button', { name: /item.* added/ }).click();
    const drawer = page.getByRole('dialog', { name: 'Your order' });
    await drawer.getByPlaceholder('e.g. Rahul').fill(name);
    await drawer.getByPlaceholder('Any overall instructions for your table order...').fill(note);
    await drawer.getByRole('button', { name: /^Place Order/ }).click();
    await expect(drawer.getByText(/Order #\d+ Placed!/)).toBeVisible();
  }

  test('a diner order appears on Orders and the kitchen display without a reload @smoke', async ({ asRole, browser, baseURL }) => {
    const ordersPage = await asRole('ADMIN');
    const orders = new OrdersPage(ordersPage);
    await orders.goto();
    const kdsPage = await asRole('STAFF');
    const kds = new KdsPage(kdsPage);
    await kds.goto();
    await expect(kds.liveIndicator()).toHaveText('Live Sync Active');

    const name = tag('cust-live1');
    const note = tag('live-note1');
    const { ctx, page } = await diner(browser, baseURL);
    await orderAs(page, name, note);
    await ctx.close();

    await expect(orders.card(name)).toBeVisible({ timeout: 10_000 });
    await expect(orders.card(name)).toContainText(`₹${PRICE_A}`);
    await expect(kds.ticket(note)).toBeVisible({ timeout: 10_000 });
  });

  async function dinerOrderWhileDashboardOpen(asRole: (r: 'MANAGER') => Promise<Page>, browser: import('@playwright/test').Browser, baseURL: string | undefined, label: string) {
    const dash = new DashboardPage(await asRole('MANAGER'));
    await dash.goto();
    const name = tag(label);
    const { ctx, page } = await diner(browser, baseURL);
    await orderAs(page, name, tag(`${label}-note`));
    await ctx.close();
    return { dash, name };
  }

  test('the dashboard feed picks up a diner order by itself, without a reload', async ({ asRole, browser, baseURL }) => {
    test.setTimeout(90_000);
    const { dash, name } = await dinerOrderWhileDashboardOpen(asRole, browser, baseURL, 'cust-dash1');
    await expect(dash.feedCard(name)).toBeVisible({ timeout: 45_000 }); // the feed polls every 30 s
  });

  test('the dashboard feed shows a diner order as fast as the kitchen display does', async ({ asRole, browser, baseURL }) => {
    // F6.6-8: Orders and KDS listen to the live order stream; the dashboard feed and cards only
    // poll every 30 s (nothing publishes restrohub:order-updated except Quick Actions), so a new
    // order can take half a minute to show on the screen the owner watches.
    test.fail(true, 'F6.6-8: dashboard does not use the live stream (30 s polling)');
    const { dash, name } = await dinerOrderWhileDashboardOpen(asRole, browser, baseURL, 'cust-dash2');
    await expect(dash.feedCard(name)).toBeVisible({ timeout: 10_000 });
  });

  // going offline / blocking the socket makes the page log failed calls and a closed socket; that is the case under test
  const forgetNetwork = (guard: string[]) =>
    guard.splice(0, guard.length, ...guard.filter((m) => !/ERR_INTERNET_DISCONNECTED|ERR_FAILED|Network Error|WebSocket|SockJS|Error fetching orders|Failed to load resource/.test(m)));

  test('with the network cut the kitchen display fails politely and catches up when it returns', async ({ asRole, browser, baseURL, consoleGuard }) => {
    // setOffline does not close a socket that is already open, so the visible effect is on requests.
    const kdsPage = await asRole('ADMIN');
    const kds = new KdsPage(kdsPage);
    await kds.goto();
    await kdsPage.context().setOffline(true);
    await kds.refresh().click();
    await expect(kdsPage.getByText('Failed to load active orders')).toBeVisible();
    await expect(kdsPage).toHaveURL(/\/admin\/kds$/);

    const note = tag('live-note2');
    const { ctx, page } = await diner(browser, baseURL);
    await orderAs(page, tag('cust-live2'), note);
    await ctx.close();

    await kdsPage.context().setOffline(false);
    await kds.refresh().click();
    await expect(kds.ticket(note)).toBeVisible({ timeout: 30_000 });
    forgetNetwork(consoleGuard);
  });

  test('with the live socket unavailable the kitchen display falls back to polling', async ({ asRole, browser, baseURL, consoleGuard }) => {
    const kdsPage = await asRole('ADMIN');
    await kdsPage.routeWebSocket(/\/ws\b/, (ws) => ws.close());
    await kdsPage.route(/\/restroly\/ws\//, (r) => r.abort());
    const kds = new KdsPage(kdsPage);
    await kds.goto();
    await expect(kds.liveIndicator()).toHaveText('Polling every 15s');

    const note = tag('live-note3');
    const { ctx, page } = await diner(browser, baseURL);
    await orderAs(page, tag('cust-live3'), note);
    await ctx.close();
    await expect(kds.ticket(note)).toBeVisible({ timeout: 30_000 }); // 15 s poll
    forgetNetwork(consoleGuard);
  });
});
