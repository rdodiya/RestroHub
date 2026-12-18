import { test, expect, forgetExpected4xx } from '../../src/support/fixtures';
import { AdminScreens } from '../../src/pages/AdminScreens';
import { watchResponses } from '../../src/support/tenantWatch';

// Tenant A owner (ADMIN state) against tenant B's restaurant, branch and owner. Only what the
// browser itself shows and receives is observed; no direct API calls.
test.describe('owner A never sees tenant B @p0 @flow-6.10', () => {
  const OWN_PAGES = ['/admin/dashboard', '/admin/menus', '/admin/orders', '/admin/kds', '/admin/store/branches', '/admin/profile'];

  test('lists, selectors and pages carry only tenant A data @smoke', async ({ asRole, tenant, tenantB, consoleGuard }) => {
    const page = await asRole('ADMIN');
    const screens = new AdminScreens(page);
    const markers = [tenantB.restaurantName, tenantB.branchName, tenantB.users.ADMIN!.email];
    const watch = watchResponses(page, markers);
    for (const path of [...OWN_PAGES, `/admin/store/branches/${tenant.branchId}/tables`]) {
      await screens.goto(path);
      const body = await page.locator('body').innerText();
      for (const m of markers) expect(body, `${path} shows ${m}`).not.toContain(m);
    }
    // the branch list holds exactly the owner's branch; the header selector offers only it
    await screens.goto('/admin/store/branches');
    await expect(screens.heading(tenant.branchName)).toBeVisible();
    // other specs create (and delete) branches in tenant A in parallel, so not "exactly one": A's main
    // branch is listed and nothing of B is
    await expect(page.getByRole('heading', { level: 4, name: tenantB.restaurantName })).toHaveCount(0);
    const options = await screens.branchSelector().locator('option').allInnerTexts();
    expect(options).toContain(tenant.branchName);
    expect(options.filter((o) => o.includes(tenantB.restaurantName))).toEqual([]);
    await watch.settled();
    expect(watch.leaks, 'responses the browser received').toEqual([]);
    forgetExpected4xx(consoleGuard);
  });

  test('a saved selection of tenant B\'s branch is dropped, not applied', async ({ asRole, tenantB, consoleGuard }) => {
    const page = await asRole('ADMIN');
    await page.addInitScript((id) => localStorage.setItem('selectedBranchId', id), String(tenantB.branchId));
    const screens = new AdminScreens(page);
    const watch = watchResponses(page, [tenantB.branchName, tenantB.restaurantName]);
    await screens.goto('/admin/orders');
    await expect(screens.branchSelector()).toHaveValue('all');
    await watch.settled();
    expect(watch.leaks).toEqual([]);
    forgetExpected4xx(consoleGuard);
  });

  test('typing tenant B\'s branch id into the tables URL shows no B data', async ({ asRole, tenantB, consoleGuard }) => {
    const page = await asRole('ADMIN');
    const screens = new AdminScreens(page);
    const markers = [tenantB.restaurantName, tenantB.branchName, tenantB.users.ADMIN!.email];
    const watch = watchResponses(page, markers);
    await screens.goto(`/admin/store/branches/${tenantB.branchId}/tables`);
    await watch.settled();
    const body = await page.locator('body').innerText();
    for (const m of markers) expect(body).not.toContain(m);
    expect(watch.leaks).toEqual([]);
    // whatever the page asked about branch B was refused (403/404), never served (2xx)
    const aboutB = watch.statuses.filter((s) => new RegExp(`/${tenantB.branchId}(\\D|$)`).test(s.url));
    expect(aboutB.length, 'the page asked about branch B at all').toBeGreaterThan(0);
    for (const s of aboutB) expect([403, 404], `${s.url} answered ${s.status}`).toContain(s.status);
    // and no table cards are drawn for it
    await expect(page.getByRole('button', { name: 'Edit', exact: true })).toHaveCount(0);
    forgetExpected4xx(consoleGuard);
  });

  test('with A\'s branch selected, B\'s tables URL still serves nothing from B', async ({ asRole, tenant, tenantB, consoleGuard }) => {
    // The admin Tables page reads the branch from the URL only while "All Branches" is selected;
    // with A's branch selected it must keep showing A's tables, not B's.
    const page = await asRole('ADMIN');
    await page.addInitScript((id) => localStorage.setItem('selectedBranchId', id), String(tenant.branchId));
    const watch = watchResponses(page, [tenantB.branchName, tenantB.restaurantName]);
    await new AdminScreens(page).goto(`/admin/store/branches/${tenantB.branchId}/tables`);
    await watch.settled();
    expect(watch.leaks).toEqual([]);
    expect(watch.statuses.filter((s) => s.url.includes(`/${tenantB.branchId}`) && s.status < 300)).toEqual([]);
    forgetExpected4xx(consoleGuard);
  });

  test('a new restaurant\'s menu list holds none of another restaurant\'s items', async ({ asRole, consoleGuard }) => {
    // F6.10-1: categories and foods have no tenant owner yet (CLAUDE.md), so every restaurant
    // sees the same catalog. Expected: owner A, who created nothing, sees an empty menu.
    test.fail(true, 'F6.10-1: foods and categories are shared across restaurants (no tenant owner)');
    const page = await asRole('ADMIN');
    await new AdminScreens(page).goto('/admin/menus');
    await expect(page.getByRole('main').getByRole('button', { name: 'Edit', exact: true })).toHaveCount(0);
    forgetExpected4xx(consoleGuard);
  });

  test.fixme('owner sees no other tenant\'s users in any list', async () => {
    // no UI; covered by Track B API tests: owners have no user list screen (role management is
    // super admin only); the body and response scans above cover B's owner email on every page.
  });
});
