import { test, expect, forgetExpected4xx, type Role } from '../../src/support/fixtures';
import { BranchesPage } from '../../src/pages/BranchesPage';
import { AdminScreens, HOME, ROUTES } from '../../src/pages/AdminScreens';

// Route x role matrix from utils/auth.js ROUTE_ACCESS, checked against PRD 2.2/2.3:
// MANAGER = menus/tables/financials, no settings/UPI/website/plan/roles; STAFF = kitchen + orders.
const LIMITED: Extract<Role, 'MANAGER' | 'STAFF'>[] = ['MANAGER', 'STAFF'];

test.describe('forced URLs per role @p0 @flow-6.10', () => {
  for (const role of LIMITED) {
    for (const r of ROUTES) {
      const allowed = r.allowed.includes(role);
      test(`${role} typing ${r.path} is ${allowed ? 'let in' : 'sent home'}${role === 'STAFF' && r.label === 'menus' ? ' @smoke' : ''}`, async ({ asRole, tenant, consoleGuard }) => {
        const page = await asRole(role);
        const path = r.path.replace(':branchId', String(tenant.branchId));
        await new AdminScreens(page).goto(path);
        if (allowed) {
          await expect(page).toHaveURL(new RegExp(`${path}$`));
          await expect(page.getByRole('heading', { name: r.marker }).first()).toBeVisible();
        } else {
          await expect(page).toHaveURL(new RegExp(`${HOME[role]}$`));
          await expect(page.getByRole('heading', { name: r.marker })).toHaveCount(0);
        }
        forgetExpected4xx(consoleGuard);
      });
    }
  }
});

test.describe('controls per role @p0 @flow-6.10', () => {
  test('MANAGER sidebar: operations only, no UPI, plans, roles or website', async ({ asRole, consoleGuard }) => {
    const page = await asRole('MANAGER');
    const s = new AdminScreens(page);
    await s.goto('/admin/dashboard');
    await expect(s.sidebarLink('Menus')).toBeVisible();
    await expect(s.sidebarLink('Orders')).toBeVisible();
    for (const name of ['UPI Links', 'Subscriptions', 'Registration Requests', 'User Roles', 'Website']) {
      await expect(s.sidebarLink(name), name).toHaveCount(0);
    }
    await expect(page.getByRole('complementary').getByText('Marketing')).toHaveCount(0);
    forgetExpected4xx(consoleGuard);
  });

  test('MANAGER can write menus and tables', async ({ asRole, tenant, consoleGuard }) => {
    const page = await asRole('MANAGER');
    const s = new AdminScreens(page);
    await s.goto('/admin/menus');
    for (const b of [s.createMenu(), s.addItem(), s.addCategory()]) await expect(b).toBeVisible();
    await s.goto(`/admin/store/branches/${tenant.branchId}/tables`);
    await expect(s.addTable()).toBeVisible();
    forgetExpected4xx(consoleGuard);
  });

  test('MANAGER sees dashboard money figures (VIEW_FINANCIALS)', async ({ asRole, consoleGuard }) => {
    const page = await asRole('MANAGER');
    await new AdminScreens(page).goto('/admin/dashboard');
    await expect(page.getByRole('heading', { name: 'Gross Order Value Trend' })).toBeVisible();
    forgetExpected4xx(consoleGuard);
  });

  test('MANAGER has no Add Branch control (branches are restaurant settings)', async ({ asRole, consoleGuard }) => {
    // F6.10-2: PRD 2.3 gives branches to RESTAURANT_SETTINGS (owner only); the page offers
    // "Add Branch" to MANAGER (utils/auth.js lets MANAGER open /admin/store).
    test.fail(true, 'F6.10-2: MANAGER sees Add Branch although branch settings are owner-only (PRD 2.3)');
    const page = await asRole('MANAGER');
    const s = new AdminScreens(page);
    await s.goto('/admin/store/branches');
    await expect(s.addBranch()).toHaveCount(0);
    forgetExpected4xx(consoleGuard);
  });

  test('MANAGER cannot create a branch: the server refuses', async ({ asRole, consoleGuard }) => {
    const page = await asRole('MANAGER');
    const status = await new BranchesPage(page).tryCreate(`autotest-${process.env.RH_RUN_ID}-mgr-branch`);
    expect(status).toBe(403);
    // the page logs the refusal a moment after the response
    await expect.poll(() => consoleGuard.some((m) => /Save failed.*403/s.test(m))).toBe(true);
    forgetExpected4xx(consoleGuard);
  });

  test('STAFF sidebar: kitchen and orders only', async ({ asRole, consoleGuard }) => {
    const page = await asRole('STAFF');
    const s = new AdminScreens(page);
    await s.goto('/admin/kds');
    await expect(s.sidebarLinks()).toHaveText(['Kitchen Display', 'Orders']);
    forgetExpected4xx(consoleGuard);
  });

  test('STAFF sees kitchen and orders but has no menu item controls @smoke', async ({ asRole, consoleGuard }) => {
    const page = await asRole('STAFF');
    const s = new AdminScreens(page);
    await s.goto('/admin/kds');
    await expect(s.heading('Kitchen Display System')).toBeVisible();
    for (const col of ['PENDING', 'PREPARING', 'READY']) await expect(s.heading(col)).toBeVisible();
    await s.goto('/admin/orders');
    await expect(s.heading('Orders')).toBeVisible();
    for (const b of [s.addItem(), s.createMenu(), s.addCategory(), s.addTable(), s.addBranch()]) await expect(b).toHaveCount(0);
    // forced menus URL: sent to the kitchen, never the editor
    await s.goto('/admin/menus');
    await expect(page).toHaveURL(/\/admin\/kds$/);
    await expect(s.addItem()).toHaveCount(0);
    await expect(s.foodEditButtons()).toHaveCount(0);
    forgetExpected4xx(consoleGuard);
  });

  test.fixme('STAFF sees no money fields on orders', async () => {
    // needs an order to look at: orders are only placed from the public menu (task 7) and the
    // seeded catalog is not tenant A's. The server also strips amounts (PRD 2.3); no UI; covered by Track B API tests.
  });
});
