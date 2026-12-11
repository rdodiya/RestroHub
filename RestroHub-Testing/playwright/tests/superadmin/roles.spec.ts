import { test, expect, forgetExpected4xx, statePath } from '../../src/support/fixtures';
import { RolesPage } from '../../src/pages/RolesPage';
import { RegistrationsPage } from '../../src/pages/RegistrationsPage';
import { apiAs } from '../../src/support/apiAs';
import { signUpVerified, testRestaurant, testEmail } from '../../src/support/signup';

// @sensitive: passwords are typed during sign-up
test.use({ trace: 'off', video: 'off' });
test.describe.configure({ mode: 'serial' });

const OWNER = 'sa-roleowner'; // approved: owns the restaurant and holds its only ADMIN assignment
const USER = 'sa-roleuser';   // plain user, no assignment yet
const restaurant = () => testRestaurant('6b-roles');
const ADMIN = 'Admin (Restaurant Owner)';

test.describe('role management @p0 @sensitive @flow-6.3', () => {
  test.beforeAll(async ({ browser }, testInfo) => {
    testInfo.setTimeout(240_000); // sign-ups queue behind the API rate limit
    await signUpVerified(browser, OWNER, restaurant());
    await signUpVerified(browser, USER, testRestaurant('6b-roles-user'));
    const sa = await browser.newPage({ baseURL: new URL(process.env.RH_WEB_URL!).origin, storageState: statePath('SUPER_ADMIN') });
    await new RegistrationsPage(sa).approve(testEmail(OWNER));
    await sa.close();
  });
  test.beforeEach(() => test.setTimeout(90_000));

  test('assigning Admin shows a row with that role @smoke', async ({ asRole }) => {
    const roles = new RolesPage(await asRole('SUPER_ADMIN'));
    await roles.goto();
    await expect(roles.rows(testEmail(USER))).toHaveCount(0);
    await roles.assign(testEmail(USER), restaurant(), ADMIN);
    await expect(roles.toast('Role assigned successfully!')).toBeVisible();
    const row = roles.rows(testEmail(USER));
    await expect(row).toHaveCount(1);
    await expect(row).toContainText(restaurant());
    await expect(row).toContainText(ADMIN);
    await roles.goto(); // persisted, not just local state
    await expect(roles.rows(testEmail(USER))).toHaveCount(1);
  });

  test('every assignable role can be assigned', async ({ asRole }) => {
    const page = await asRole('SUPER_ADMIN');
    const roles = new RolesPage(page);
    await roles.goto();
    for (const role of ['Manager', 'Staff'] as const) {
      await roles.assign(testEmail(USER), restaurant(), role);
      await expect(roles.rows(testEmail(USER)).filter({ hasText: role })).toHaveCount(1);
    }
    await expect(roles.rows(testEmail(USER))).toHaveCount(3);
    // the role dropdown offers exactly the three assignable roles
    const opts = await page.locator('select[name="roleId"] option').allTextContents();
    expect(opts).toEqual(['Choose Role...', ADMIN, 'Manager', 'Staff']);
  });

  test('assigning the same role again is refused and adds no row', async ({ asRole, consoleGuard }) => {
    const roles = new RolesPage(await asRole('SUPER_ADMIN'));
    await roles.goto();
    await roles.assign(testEmail(USER), restaurant(), 'Staff');
    await expect(roles.toast('User already has this role for this restaurant')).toBeVisible();
    await expect(roles.rows(testEmail(USER))).toHaveCount(3);
    forgetExpected4xx(consoleGuard);
  });

  test('submitting an empty form sends nothing', async ({ asRole }) => {
    const page = await asRole('SUPER_ADMIN');
    const roles = new RolesPage(page);
    await roles.goto();
    const posts: string[] = [];
    page.on('request', (r) => r.method() === 'POST' && posts.push(r.url()));
    await page.getByRole('button', { name: 'Assign Role' }).click();
    await expect(page.locator('select[name="userId"]:invalid')).toHaveCount(1);
    expect(posts).toEqual([]);
  });

  test('change a role: give the new one, then revoke the old one', async ({ asRole }) => {
    const roles = new RolesPage(await asRole('SUPER_ADMIN'));
    await roles.goto();
    await roles.revoke(testEmail(USER), 'Staff');
    await expect(roles.toast('Role assignment revoked successfully')).toBeVisible();
    await expect(roles.rows(testEmail(USER))).toHaveCount(2);
    await expect(roles.rows(testEmail(USER)).filter({ hasText: 'Staff' })).toHaveCount(0);
  });

  test('revoke asks first: "No, Keep" keeps the row, "Yes, Revoke" removes the rest', async ({ asRole }) => {
    const page = await asRole('SUPER_ADMIN');
    const roles = new RolesPage(page);
    await roles.goto();
    await roles.rows(testEmail(USER)).first().getByRole('button', { name: 'Revoke assignment' }).click();
    await expect(page.getByRole('heading', { name: 'Revoke Role Assignment?' })).toBeVisible();
    await page.getByRole('button', { name: 'No, Keep' }).click();
    await expect(roles.rows(testEmail(USER))).toHaveCount(2);
    await roles.revoke(testEmail(USER), 'Manager');
    await roles.revoke(testEmail(USER), 'Admin');
    await expect(roles.rows(testEmail(USER))).toHaveCount(0);
    await roles.goto();
    await expect(roles.rows(testEmail(USER))).toHaveCount(0);
  });

  test('a user id that does not exist is refused by the API and creates nothing', async ({ asRole, consoleGuard }) => {
    const page = await asRole('SUPER_ADMIN');
    const roles = new RolesPage(page);
    await roles.goto();
    const list = await apiAs(page, 'GET', '/secure/api/v1/admin/role-assignments');
    const sample = list.body.find((a: { restaurantName: string }) => a.restaurantName === restaurant());
    const res = await apiAs(page, 'POST', '/secure/api/v1/admin/role-assignments',
      { userId: 987654321, restaurantId: sample.restaurantId, roleId: sample.roleId });
    expect(res.status).toBe(404);
    expect(JSON.stringify(res.body)).toMatch(/User not found/);
    expect(JSON.stringify(res.body)).not.toMatch(/Exception|at com\./);
    const after = await apiAs(page, 'GET', '/secure/api/v1/admin/role-assignments');
    expect(after.body).toHaveLength(list.body.length);
    forgetExpected4xx(consoleGuard);
  });

  test('search and filters narrow the list; nothing found shows the empty message', async ({ asRole }) => {
    const roles = new RolesPage(await asRole('SUPER_ADMIN'));
    await roles.goto();
    await roles.assign(testEmail(USER), restaurant(), 'Manager');
    await expect(roles.rows(testEmail(USER))).toHaveCount(1);
    await roles.assign(testEmail(USER), restaurant(), 'Staff');
    await expect(roles.rows(testEmail(USER))).toHaveCount(2);

    await roles.searchBox().fill(testEmail(USER).toUpperCase()); // case-insensitive
    await expect(roles.allRows()).toHaveCount(2);
    for (const row of await roles.allRows().all()) await expect(row).toContainText(testEmail(USER));

    await roles.searchBox().fill('autotest-nobody-zz');
    await expect(roles.allRows()).toHaveCount(0);
    await expect(roles.emptyMessage()).toBeVisible();

    await roles.searchBox().fill('');
    await roles.restaurantFilter().selectOption({ label: restaurant() });
    await expect(roles.allRows().first()).toBeVisible();
    for (const row of await roles.allRows().all()) await expect(row).toContainText(restaurant());

    await roles.roleFilter().selectOption({ label: 'Staff' });
    await expect(roles.allRows()).toHaveCount(1);
    await expect(roles.allRows().first()).toContainText(testEmail(USER));
    await expect(roles.allRows().first()).toContainText('Staff');

    await roles.roleFilter().selectOption({ label: 'All Roles' });
    await roles.restaurantFilter().selectOption({ label: 'All Restaurants' });
    await expect(roles.allRows().filter({ hasText: restaurant() }).first()).toBeVisible();
  });

  test('the three stat cards equal what the list shows', async ({ asRole }) => {
    const roles = new RolesPage(await asRole('SUPER_ADMIN'));
    await roles.goto();
    await expect(roles.allRows().first()).toBeVisible();
    const rows = await roles.allRows().evaluateAll((trs) =>
      trs.map((tr) => {
        const cells = tr.querySelectorAll('td');
        const email = cells[0].querySelectorAll('p')[1]?.textContent ?? '';
        return { email, restaurant: cells[1].textContent ?? '' };
      }));
    const n = (c: Parameters<RolesPage['stat']>[0]) => roles.stat(c).innerText().then(Number);
    expect(await n('Total Assignments')).toBe(rows.length);
    expect(await n('Users with Roles')).toBe(new Set(rows.map((r) => r.email)).size);
    expect(await n('Active Restaurants')).toBe(new Set(rows.map((r) => r.restaurant)).size);
  });

  // Finding F6.3-1: RoleAssignmentService.revoke has no guard, so a restaurant's only ADMIN can be
  // removed and the restaurant is left without an owner (nobody can manage it, only a super admin
  // assignment can repair it).
  test('revoking a restaurant\'s only Admin is refused (last-admin guard) @expected-fail', async ({ asRole }) => {
    test.fail(true, 'F6.3-1: the only Admin of a restaurant can be revoked; no last-admin guard');
    const roles = new RolesPage(await asRole('SUPER_ADMIN'));
    await roles.goto();
    await roles.revoke(testEmail(OWNER), 'Admin');
    await expect(roles.toast(/last admin|at least one admin|only admin/i)).toBeVisible();
    await expect(roles.rows(testEmail(OWNER))).toHaveCount(1);
  });
});
