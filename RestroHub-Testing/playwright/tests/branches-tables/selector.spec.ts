import { test, expect } from '../../src/support/fixtures';
import { BranchesPage } from '../../src/pages/BranchesPage';
import { TablesPage } from '../../src/pages/TablesPage';
import { DashboardPage } from '../../src/pages/DashboardPage';
import { OrdersPage } from '../../src/pages/OrdersPage';
import { MenusPage } from '../../src/pages/MenusPage';
import { LoginPage } from '../../src/pages/LoginPage';
import { seedOrder } from '../../src/support/db';
import { tag, ensureCatalog, tenantInfo, FOOD_A } from '../orders/shared';
import { openPage, reloadPage } from '../../src/support/settle';
import type { Page } from '@playwright/test';

// @sensitive: one test types the tenant B owner's password
test.use({ trace: 'off', video: 'off' });

// Flow 6.4, the branch selector in the admin header (Header.jsx + BranchContext). The choice is
// kept in localStorage and every branch-scoped page reads it.
test.describe('branch selector @p0 @flow-6.4', () => {
  test.beforeEach(() => test.setTimeout(90_000)); // creating branches and tables is slow when workers share the API
  // The header selector only lists the first 10 branches (F6.4-6), so each test removes the
  // branches it made (this file's prefix only; files run in parallel on the same tenant).
  test.afterEach(async ({ asRole }) => {
    test.setTimeout(240_000);
    await new BranchesPage(await asRole('ADMIN')).deleteAll(new RegExp(`autotest-${process.env.RH_RUN_ID}-sel-`));
  });

  test.beforeAll(async ({ browser, baseURL }) => {
    await ensureCatalog(browser, baseURL, tenantInfo());
  });

  const select = (page: Page) => page.getByRole('banner').getByRole('combobox');

  /** Branch A with a table and two orders, branch B empty; the dashboard is open with nothing chosen yet. */
  async function pair(page: Page, label: string) {
    const b = new BranchesPage(page);
    const a = await b.create(tag(`${label}-a`));
    const other = await b.create(tag(`${label}-b`));
    await new TablesPage(page).add(a, 5);
    for (let i = 0; i < 2; i++) seedOrder({ branchId: a, tableNumber: 5, foodName: FOOD_A, customer: tag(`${label}-o${i}`), minutesAgo: 1 });
    await openPage(page, '/admin/dashboard');
    return { a, other, nameA: tag(`${label}-a`), nameB: tag(`${label}-b`) };
  }

  test('switching branch changes the dashboard figures @smoke', async ({ asRole }) => {
    test.setTimeout(90_000);
    const page = await asRole('ADMIN');
    const { a, other } = await pair(page, 'sel-dash');
    const dash = new DashboardPage(page);
    await select(page).selectOption(String(a));
    await expect(dash.value("Today's Orders")).toHaveText('2');
    await select(page).selectOption(String(other));
    await expect(dash.value("Today's Orders")).toHaveText('0');
    await select(page).selectOption(String(a));
    await expect(dash.value("Today's Orders")).toHaveText('2');
  });

  test('switching branch changes the orders list', async ({ asRole }) => {
    test.setTimeout(90_000);
    const page = await asRole('ADMIN');
    const { a, other } = await pair(page, 'sel-ord');
    const orders = new OrdersPage(page);
    await select(page).selectOption(String(a));
    await orders.goto();
    await expect(orders.card(tag('sel-ord-o0'))).toHaveCount(1);
    await select(page).selectOption(String(other));
    await expect(orders.card(tag('sel-ord-o0'))).toHaveCount(0);
    await expect(orders.emptyState()).toBeVisible();
  });

  test('switching branch changes the menus and the tables page', async ({ asRole }) => {
    test.setTimeout(120_000);
    const page = await asRole('ADMIN');
    const { a, other } = await pair(page, 'sel-mt');
    const menus = new MenusPage(page);
    await menus.goto();
    await select(page).selectOption(String(a));
    await menus.tab('Menus');
    const menuName = tag('sel-menu');
    await menus.createMenu(menuName);
    await select(page).selectOption(String(other));
    await menus.tab('Menus');
    await expect(menus.createMenuButton()).toBeVisible(); // this branch has no menu yet
    await expect(menus.menuCard(menuName)).toHaveCount(0);
    await select(page).selectOption(String(a));
    await menus.tab('Menus');
    await expect(menus.menuCard(menuName)).toBeVisible();

    // tables: the selected branch wins over the branch in the address
    const tables = new TablesPage(page);
    await select(page).selectOption(String(a));
    await tables.goto(other);
    await expect(page.getByText(`Branch #${a}`)).toBeVisible();
    await expect(tables.card(5)).toBeVisible();
    await select(page).selectOption(String(other));
    await expect(page.getByText(`Branch #${other}`)).toBeVisible();
    await expect(tables.card(5)).toHaveCount(0);
  });

  test('the choice survives a refresh and moving to another page', async ({ asRole }) => {
    test.setTimeout(90_000);
    const page = await asRole('ADMIN');
    const { a } = await pair(page, 'sel-keep');
    await select(page).selectOption(String(a));
    await reloadPage(page);
    await expect(select(page)).toHaveValue(String(a));
    await openPage(page, '/admin/orders');
    await expect(select(page)).toHaveValue(String(a));
    await expect(new OrdersPage(page).card(tag('sel-keep-o0'))).toHaveCount(1);
  });

  test('deleting the selected branch drops the selector back to All Branches', async ({ asRole }) => {
    test.setTimeout(90_000);
    const page = await asRole('ADMIN');
    const b = new BranchesPage(page);
    const name = tag('sel-gone');
    const id = await b.create(name);
    await openPage(page, '/admin/dashboard');
    await select(page).selectOption(String(id));
    await b.goto();
    page.once('dialog', (d) => d.accept());
    await b.menu(name, 'Delete Branch');
    await expect(b.headings(name)).toHaveCount(0);
    await reloadPage(page);
    await expect(select(page)).toHaveValue('all');
    await expect(page.getByRole('main')).not.toContainText(/NaN|undefined/);
  });

  test('a very long branch name is cut inside the selector and does not push the header', async ({ asRole }) => {
    test.setTimeout(90_000);
    const page = await asRole('ADMIN');
    const name = tag('sel-long') + '-' + 'W'.repeat(60); // exactly the 100 characters the form allows
    const id = await new BranchesPage(page).create(name);
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await openPage(page, '/admin/dashboard');
      await select(page).selectOption(String(id));
      const box = (await select(page).boundingBox())!;
      const maxWidth = width >= 640 ? 192 : 120; // max-w-[12rem] / max-w-[7.5rem]
      expect(box.width, `selector width at ${width}px`).toBeLessThanOrEqual(maxWidth + 1);
      // nothing sits on top of it: the next control in the header starts at or after its right edge
      const banner = page.getByRole('banner');
      const others = await banner.getByRole('button').evaluateAll(
        (els, sel) => els.map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0 && r.left >= sel.left).map((r) => r.left),
        { left: box.x },
      );
      for (const left of others) expect(left, 'a header button overlaps the selector').toBeGreaterThanOrEqual(box.x + box.width - 1);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `page overflow at ${width}px`).toBeLessThanOrEqual(0);
      // the full name is still reachable (as the option text)
      await expect(select(page).locator('option:checked')).toHaveText(name);
    }
  });

  test('an owner with one branch gets a selector that names it, not an empty one', async ({ page, tenantB, consoleGuard }) => {
    test.setTimeout(90_000);
    const login = new LoginPage(page);
    await login.goto();
    await login.login(tenantB.users.ADMIN!.email, tenantB.users.ADMIN!.password);
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    const sel = select(page);
    await expect(sel.locator('option', { hasText: tenantB.branchName })).toHaveCount(1);
    const labels = (await sel.locator('option').allInnerTexts()).map((t) => t.trim());
    expect(labels.every(Boolean), 'no blank option').toBe(true);
    // whatever is selected, the dashboard shows figures rather than an empty state
    await expect(new DashboardPage(page).value("Today's Orders")).toBeVisible();
    await sel.selectOption({ label: tenantB.branchName });
    await expect(new DashboardPage(page).value("Today's Orders")).toBeVisible();
    consoleGuard.length = 0;
  });

  test('every branch of the restaurant is offered by the selector @expected-fail', async ({ asRole }) => {
    // F6.4-6: BranchContext asks for /branches/restaurant/<id> without a page size, so the server
    // answers with its default page of 10 (sorted by name). From the 11th branch on, the owner cannot
    // pick it in the header, so its dashboard, orders and menus are unreachable.
    test.fail(true, 'F6.4-6: header branch selector lists only the first 10 branches');
    test.setTimeout(480_000);
    const page = await asRole('ADMIN');
    const b = new BranchesPage(page);
    await b.goto();
    const activeCount = () => page.getByText('Active', { exact: true }).count();
    let have = await activeCount();
    for (let i = 0; have < 12; i++, have++) await b.create(tag(`sel-many${i}`));
    await openPage(page, '/admin/dashboard');
    await b.goto();
    const listed = await activeCount();
    await openPage(page, '/admin/dashboard');
    await expect(select(page).locator('option')).toHaveCount(listed + 1, { timeout: 3000 }); // + "All Branches"
  });
});
