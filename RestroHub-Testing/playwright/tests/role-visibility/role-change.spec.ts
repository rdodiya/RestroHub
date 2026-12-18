import { test, expect, forgetExpected4xx, statePath } from '../../src/support/fixtures';
import { AdminScreens } from '../../src/pages/AdminScreens';
import { LoginPage } from '../../src/pages/LoginPage';
import { RolesPage } from '../../src/pages/RolesPage';
import { RegistrationsPage } from '../../src/pages/RegistrationsPage';
import { AdminShell } from '../../src/pages/AdminShell';
import { signUpVerified, testEmail } from '../../src/support/signup';

// @sensitive: passwords are typed during sign-up and login
test.use({ trace: 'off', video: 'off' });

test('role change by super admin applies at the user\'s next login @p0 @sensitive @flow-6.10', async ({ browser, asRole, tenant, consoleGuard }) => {
  test.setTimeout(240_000); // sign-up and two logins queue behind the auth rate limit
  const who = 'rolechange';
  const email = testEmail(who);
  const password = process.env.RH_TEST_USER_PASSWORD!;
  const origin = new URL(process.env.RH_WEB_URL!).origin;

  // joins tenant A as STAFF through the normal sign-up and approval
  await signUpVerified(browser, who, tenant.restaurantName);
  const sa = await asRole('SUPER_ADMIN');
  await new RegistrationsPage(sa).approve(email, 'STAFF');

  const ctx = await browser.newContext({ baseURL: origin });
  const page = await ctx.newPage();
  try {
    let login = new LoginPage(page);
    await login.goto();
    await login.login(email, password);
    await expect(page).toHaveURL(/\/admin\/kds$/);
    const screens = new AdminScreens(page);
    await expect(screens.sidebarLinks()).toHaveText(['Kitchen Display', 'Orders']);

    // super admin: add Manager, take Staff away (the screen has no edit control)
    const roles = new RolesPage(sa);
    await roles.goto();
    await roles.assign(email, tenant.restaurantName, 'Manager');
    await expect(roles.toast('Role assigned successfully!')).toBeVisible();
    await roles.revoke(email, 'Staff');
    await expect(roles.toast('Role assignment revoked successfully')).toBeVisible();

    // next login: the new role shows
    await new AdminShell(page).logout(email);
    login = new LoginPage(page);
    await login.login(email, password);
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await expect(screens.sidebarLink('Menus')).toBeVisible();
    await screens.goto('/admin/menus');
    await expect(screens.addItem()).toBeVisible();
    forgetExpected4xx(consoleGuard);
  } finally {
    await ctx.close();
  }
});
