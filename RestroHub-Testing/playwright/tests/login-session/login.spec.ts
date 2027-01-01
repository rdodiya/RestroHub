import { test, expect, forgetExpected4xx as dropExpected4xx } from '../../src/support/fixtures';
import { LoginPage } from '../../src/pages/LoginPage';
import { AdminShell } from '../../src/pages/AdminShell';
import { stubs } from '../../src/support/stubs';
import { RegisterPage } from '../../src/pages/RegisterPage';
import { markEmailVerified, setUserFlags } from '../../src/support/db';
import { authGate } from '../../src/support/authGate';
import type { Page } from '@playwright/test';

// @sensitive: passwords are typed, so never record trace/video
test.use({ trace: 'off', video: 'off' });

const runId = process.env.RH_RUN_ID!;
// real logins queue behind the API rate limit (src/support/authGate.ts)
test.beforeEach(() => test.setTimeout(150_000));

async function stayedOnLogin(page: Page, login: LoginPage) {
  await expect(login.errorMessage().or(page.getByText(/is required/)).first()).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
  await expect(login.submit()).toBeEnabled(); // not stuck loading, no redirect loop
}

test.describe('login happy path per role @p0 @sensitive @flow-6.1', () => {
  test('super admin lands on the admin dashboard @smoke', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(process.env.RH_SA_EMAIL!, process.env.RH_SA_PASSWORD!);
    await login.expectLoggedInAs('SUPER_ADMIN');
  });

  for (const role of ['ADMIN', 'MANAGER', 'STAFF'] as const) {
    test(`${role} lands on their home page @smoke`, async ({ page, tenant }) => {
      const login = new LoginPage(page);
      await login.goto();
      await login.login(tenant.users[role]!.email, tenant.users[role]!.password);
      await login.expectLoggedInAs(role);
    });
  }
});

test.describe('login failures stay on /login @p0 @sensitive @flow-6.1', () => {
  test('wrong password shows an error @smoke', async ({ page, tenant, consoleGuard }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(tenant.users.ADMIN!.email, 'Wrong-Password-1!');
    await expect(login.errorMessage()).toHaveText('Invalid username or password');
    await stayedOnLogin(page, login);
    dropExpected4xx(consoleGuard);
  });

  test('unknown email shows the same message as a wrong password', async ({ page, consoleGuard }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(`autotest-${runId}-nobody@example.test`, 'Wrong-Password-1!');
    await expect(login.errorMessage()).toHaveText('Invalid username or password'); // no account enumeration
    await stayedOnLogin(page, login);
    dropExpected4xx(consoleGuard);
  });

  test('empty fields show inline messages and send nothing', async ({ page }) => {
    const calls: string[] = [];
    page.on('request', (r) => r.url().includes('/auth/login') && calls.push(r.url()));
    const login = new LoginPage(page);
    await login.goto();
    await login.submit().click();
    await expect(page.getByText('Email or username is required')).toBeVisible();
    await expect(page.getByText('Password is required')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
    expect(calls).toEqual([]);
  });

  test('1000-character input is refused cleanly', async ({ page, consoleGuard }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login('a'.repeat(1000) + '@example.test', 'p'.repeat(1000));
    await expect(login.errorMessage()).toBeVisible();
    await expect(login.errorMessage()).not.toContainText(/Exception|at com\./);
    await stayedOnLogin(page, login);
    dropExpected4xx(consoleGuard);
  });

  // Emails are case-insensitive (AuthServiceImpl lower-cases) and a pasted trailing space is a
  // common slip, so the correct password should still log in.
  test('upper-case email with the right password logs in', async ({ page, tenant }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(tenant.users.ADMIN!.email.toUpperCase(), tenant.users.ADMIN!.password);
    await login.expectLoggedInAs('ADMIN');
  });

  // Finding F6.1-4: neither Login.jsx nor the API trims the username, so a pasted trailing space
  // makes a correct login fail with "Invalid username or password".
  test('email with surrounding spaces with the right password logs in @expected-fail', async ({ page, tenant, consoleGuard }) => {
    test.fail(true, 'F6.1-4: padded email is rejected (username not trimmed)');
    dropExpected4xx(consoleGuard);
    const login = new LoginPage(page);
    await login.goto();
    await login.login(`  ${tenant.users.ADMIN!.email}  `, tenant.users.ADMIN!.password);
    await login.expectLoggedInAs('ADMIN');
    dropExpected4xx(consoleGuard);
  });

  for (const flag of ['deactivated', 'locked'] as const) {
    test(`${flag} user cannot log in`, async ({ page, browser, baseURL, consoleGuard }) => {
      const email = `autotest-${runId}-${flag}@example.test`;
      const password = process.env.RH_TEST_USER_PASSWORD!;
      const p = await browser.newPage({ baseURL });
      await new RegisterPage(p).register({ firstName: 'Autotest', lastName: flag, email, password, restaurantName: `autotest-${runId}-${flag}` });
      await p.close();
      markEmailVerified(email);
      setUserFlags(email, flag === 'locked' ? { locked: true } : { active: false });
      const login = new LoginPage(page);
      await login.goto();
      await login.login(email, password);
      await expect(login.errorMessage()).toBeVisible();
      await stayedOnLogin(page, login);
      dropExpected4xx(consoleGuard);
    });
  }
});

test.describe('login form behaviour @p0 @sensitive @flow-6.1', () => {
  test('show/hide password toggles the field type', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.password().fill('Secret-1!');
    await expect(login.password()).toHaveAttribute('type', 'password');
    await login.passwordToggle().click();
    await expect(login.password()).toHaveAttribute('type', 'text');
    await expect(login.passwordToggle()).toHaveAccessibleName('Hide password');
    await login.passwordToggle().click();
    await expect(login.password()).toHaveAttribute('type', 'password');
  });

  test('Enter in the password field submits the form', async ({ page, tenant }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.username().fill(tenant.users.ADMIN!.email);
    await login.password().fill(tenant.users.ADMIN!.password);
    await authGate();
    await login.password().press('Enter');
    await login.expectLoggedInAs('ADMIN');
  });
});

test.describe('Google sign-in (stubbed, never the real Google) @p0 @flow-6.1', () => {
  test('button renders and a click hands the credential to the API', async ({ page, consoleGuard }) => {
    await stubs.googleSignIn(page, 'select');
    let sent: unknown;
    await page.route('**/public/api/v1/auth/google', (r) => {
      sent = r.request().postDataJSON();
      return r.fulfill({ status: 401, json: { success: false, message: 'stub: google rejected' } });
    });
    const login = new LoginPage(page);
    await login.goto();
    await page.getByRole('button', { name: 'Sign in with Google' }).click();
    await expect(page.getByText('stub: google rejected')).toBeVisible();
    expect(sent).toEqual({ token: 'stub-credential' });
    dropExpected4xx(consoleGuard);
    await expect(page).toHaveURL(/\/login$/);
  });

  test('cancelling the chooser leaves the form usable', async ({ page }) => {
    await stubs.googleSignIn(page, 'cancel');
    const calls: string[] = [];
    page.on('request', (r) => r.url().includes('/auth/google') && calls.push(r.url()));
    const login = new LoginPage(page);
    await login.goto();
    await page.getByRole('button', { name: 'Sign in with Google' }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(login.submit()).toBeEnabled();
    await login.username().fill('still@works.test');
    await expect(login.username()).toHaveValue('still@works.test');
    expect(calls).toEqual([]);
  });
});
