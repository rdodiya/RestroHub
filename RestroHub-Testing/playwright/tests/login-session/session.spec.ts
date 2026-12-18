import { test, expect, forgetExpected4xx } from '../../src/support/fixtures';
import { LoginPage } from '../../src/pages/LoginPage';
import { AdminShell } from '../../src/pages/AdminShell';

// @sensitive: a password is typed in the fresh-login tests
test.use({ trace: 'off', video: 'off' });

test.describe('session and route guards @p0 @sensitive @flow-6.1', () => {
  test.beforeEach(() => test.setTimeout(150_000)); // fresh logins queue behind the API rate limit

  test('protected URL while logged out redirects to /login', async ({ page }) => {
    await page.goto('/admin/orders');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('complementary')).toHaveCount(0);
  });

  // Finding F6.1-1: Login.jsx always navigates to the role home; ProtectedRoute drops the
  // original location (Navigate to="/login" without state) so nothing can return the user.
  test('after login the user returns to the page they asked for @expected-fail', async ({ page, tenant }) => {
    test.fail(true, 'F6.1-1: no return-to; login always goes to the role home page');
    await page.goto('/admin/orders');
    await expect(page).toHaveURL(/\/login$/);
    const login = new LoginPage(page);
    await login.login(tenant.users.ADMIN!.email, tenant.users.ADMIN!.password);
    await expect(page).toHaveURL(/\/admin\/orders$/);
  });

  test('logout, then browser Back shows no protected content', async ({ page, tenant }) => {
    const { email, password } = tenant.users.ADMIN!;
    const login = new LoginPage(page);
    await login.goto();
    await login.login(email, password, { remember: true });
    await login.expectLoggedInAs('ADMIN');
    const shell = new AdminShell(page);
    await shell.expectLoaded();
    await shell.logout(email);
    await page.goBack();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('complementary')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('accessToken'))).toBeNull();
  });

  test('token removed from localStorage: the next action goes to /login', async ({ asRole, consoleGuard }) => {
    const page = await asRole('ADMIN');
    await page.goto('/admin/dashboard');
    const shell = new AdminShell(page);
    await shell.expectLoaded();
    await page.evaluate(() => localStorage.removeItem('accessToken'));
    await shell.openFromSidebar('Orders');
    await expect(page).toHaveURL(/\/login$/);
    await page.waitForLoadState('networkidle'); // let in-flight polling calls finish before filtering
    forgetExpected4xx(consoleGuard); // the dashboard's own polling ran tokenless before the click
  });

  // Finding F6.1-5: a tokenless API call is answered 403 (not 401), so the api.js interceptor never
  // logs the user out; the open page just keeps failing until they navigate.
  test('losing the token on a live page sends the user to /login without navigating @expected-fail', async ({ asRole, consoleGuard }) => {
    test.fail(true, 'F6.1-5: tokenless API calls get 403, not 401, so there is no automatic redirect');
    const page = await asRole('ADMIN');
    await page.goto('/admin/dashboard');
    await new AdminShell(page).expectLoaded();
    await page.evaluate(() => localStorage.removeItem('accessToken'));
    await expect(page).toHaveURL(/\/login$/, { timeout: 15_000 });
    forgetExpected4xx(consoleGuard);
  });

  // Finding F6.1-2: ProtectedRoute and the 401 interceptor both send the user to /login silently.
  test('losing the session explains why on /login @expected-fail', async ({ asRole, consoleGuard }) => {
    test.fail(true, 'F6.1-2: session loss redirects to /login with no message');
    const page = await asRole('ADMIN');
    await page.goto('/admin/dashboard');
    const shell = new AdminShell(page);
    await shell.expectLoaded();
    await page.evaluate(() => localStorage.removeItem('accessToken'));
    await shell.openFromSidebar('Orders');
    await expect(page).toHaveURL(/\/login$/);
    forgetExpected4xx(consoleGuard);
    await expect(page.getByText(/session|signed out|log in again|sign in again|expired/i)).toBeVisible();
  });

  test('two tabs: logout in one, next action in the other lands on /login', async ({ page, tenant, context }) => {
    const { email, password } = tenant.users.ADMIN!;
    const login = new LoginPage(page);
    await login.goto();
    await login.login(email, password, { remember: true });
    await login.expectLoggedInAs('ADMIN');
    const tab2 = await context.newPage();
    await tab2.goto('/admin/dashboard');
    const shell2 = new AdminShell(tab2);
    await shell2.expectLoaded();
    await new AdminShell(page).logout(email);
    await shell2.openFromSidebar('Orders');
    await expect(tab2).toHaveURL(/\/login$/);
  });

  test('STAFF opening /admin/role-management is refused with no data flash', async ({ asRole }) => {
    const page = await asRole('STAFF');
    const dataCalls: string[] = [];
    page.on('request', (r) => /role-assignments|registration-requests/.test(r.url()) && dataCalls.push(r.url()));
    await page.goto('/admin/role-management');
    await expect(page).toHaveURL(/\/admin\/kds$/);
    await expect(page.getByRole('heading', { name: 'User Role Management' })).toHaveCount(0);
    expect(dataCalls, 'role data must not be requested for STAFF').toEqual([]);
  });
});
