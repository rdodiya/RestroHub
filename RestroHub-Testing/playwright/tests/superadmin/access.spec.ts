import { test, expect, forgetExpected4xx, type Role } from '../../src/support/fixtures';
import { apiAs } from '../../src/support/apiAs';

const SCREENS = [
  { path: '/admin/registration-requests', heading: 'Registration Requests', api: '/secure/api/v1/admin/registration-requests' },
  { path: '/admin/role-management', heading: 'User Role Management', api: '/secure/api/v1/admin/role-assignments' },
  { path: '/admin/subscriptions', heading: 'Subscription Management', api: '/secure/api/v1/admin/subscriptions/plans' },
];
const ROLES: Exclude<Role, 'SUPER_ADMIN'>[] = ['ADMIN', 'MANAGER', 'STAFF'];

test.describe('super admin screens are closed to everyone else @p0 @flow-6.3', () => {
  for (const role of ROLES) {
    for (const s of SCREENS) {
      test(`${role} typing ${s.path} is sent away with no data${role === 'ADMIN' ? ' @smoke' : ''}`, async ({ asRole, consoleGuard }) => {
        const page = await asRole(role);
        const served: string[] = [];
        page.on('response', (r) => r.url().includes('/secure/api/v1/admin/') && r.ok() && served.push(r.url()));
        await page.goto(s.path, { waitUntil: 'networkidle' });
        await expect(page).not.toHaveURL(new RegExp(`${s.path}$`));
        await expect(page.getByRole('heading', { name: s.heading })).toHaveCount(0);
        expect(served, 'admin data must not be served to this role').toEqual([]);
        forgetExpected4xx(consoleGuard);
      });
    }

    test(`${role} sees no sidebar link to them and the API refuses the calls`, async ({ asRole, consoleGuard }) => {
      const page = await asRole(role);
      await page.goto(role === 'STAFF' ? '/admin/kds' : '/admin/dashboard', { waitUntil: 'networkidle' });
      const nav = page.getByRole('complementary');
      await expect(nav).toBeVisible();
      for (const name of ['Subscriptions', 'Registration Requests', 'Role Management', 'User Role Management']) {
        await expect(nav.getByRole('link', { name })).toHaveCount(0);
      }
      for (const s of SCREENS) {
        const res = await apiAs(page, 'GET', s.api);
        expect(res.status, `${role} GET ${s.api}`).toBe(403);
      }
      const post = await apiAs(page, 'POST', '/secure/api/v1/admin/registration-requests/1/approve', {});
      expect(post.status).toBe(403);
      forgetExpected4xx(consoleGuard);
    });
  }
});
