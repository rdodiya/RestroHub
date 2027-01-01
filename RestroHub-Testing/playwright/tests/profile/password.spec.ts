import { expect, forgetExpected4xx } from '../../src/support/fixtures';
import { LoginPage } from '../../src/pages/LoginPage';
import { AdminShell } from '../../src/pages/AdminShell';
import { ProfilePage } from '../../src/pages/ProfilePage';
import { test, createUser, testEmail } from './shared';
import type { Page } from '@playwright/test';
import { tenantInfo } from '../orders/shared';
import { authGate } from '../../src/support/authGate';

// @sensitive: passwords are typed
test.use({ trace: 'off', video: 'off' });
test.describe.configure({ mode: 'serial' });

const WHO = 'pwuser';
const NEW_PW = `Zq9!${process.env.RH_RUN_ID}x`;
let pw = process.env.RH_TEST_USER_PASSWORD!; // the user's current password, tracked because a test may change it
const CHANGE = (r: import('@playwright/test').Response) => r.request().method() === 'PUT' && r.url().endsWith('/change-password');

// Flow 6.2, Security tab. A disposable account (created in beforeAll), never a bootstrap user.
test.describe('change password @p0 @sensitive @flow-6.2', () => {
  test.beforeAll(async ({ browser }, testInfo) => {
    testInfo.setTimeout(240_000);
    await createUser(browser, tenantInfo(), WHO);
  });

  async function open(asUser: (w: string) => Promise<Page>) {
    const page = await asUser(WHO);
    const profile = new ProfilePage(page);
    await profile.goto();
    await profile.openSecurity();
    return { page, profile };
  }
  /** Submit and wait for the server's answer; remembers the new password when it was accepted. */
  async function submit(page: Page, profile: ProfilePage, cur: string, next: string, confirm = next) {
    const answered = page.waitForResponse(CHANGE);
    await profile.submitPassword(cur, next, confirm);
    const r = await answered;
    if (r.ok()) pw = next;
    return r;
  }

  test('a wrong current password is refused with a clear message and nothing changes @smoke', async ({ asUser, consoleGuard }) => {
    const { page, profile } = await open(asUser);
    await submit(page, profile, 'Wrong-Current-1!', NEW_PW);
    await expect(profile.pwError('Current Password')).toHaveText(/Current password is incorrect/);
    await expect(page.getByText('Password updated successfully!')).toHaveCount(0);
    await expect(page).toHaveURL(/\/admin\/profile$/); // not logged out by a 400
    consoleGuard.length = 0; // the refused request is logged by the browser and the form
  });

  test('a confirmation that differs is refused inline without a request', async ({ asUser }) => {
    const { page, profile } = await open(asUser);
    const calls: string[] = [];
    page.on('request', (r) => r.url().endsWith('/change-password') && calls.push(r.url()));
    await profile.submitPassword(pw, NEW_PW, `${NEW_PW}-other`);
    await expect(profile.pwError('Confirm New Password')).toHaveText('Passwords do not match');
    expect(calls).toEqual([]);
  });

  test('a new password under 8 characters is refused inline', async ({ asUser }) => {
    const { profile } = await open(asUser);
    await profile.submitPassword(pw, 'Aa1!x');
    await expect(profile.pwError('New Password')).toHaveText('Min 8 characters');
  });

  test('the strength bar follows what is typed', async ({ asUser }) => {
    const { profile } = await open(asUser);
    await profile.pwField('New Password').fill('abc');
    await expect(profile.strength()).toHaveText('Strength: Too short');
    await profile.pwField('New Password').fill('abcdefgh');
    await expect(profile.strength()).toHaveText('Strength: Weak');
    await profile.pwField('New Password').fill('Abcdefg1!');
    await expect(profile.strength()).toHaveText('Strength: Strong');
  });

  test('a new password that breaks the stated requirements is refused @expected-fail', async ({ asUser, consoleGuard }) => {
    // F6.2-1: the card says "uppercase, number and special character" (registration enforces it) but
    // the form and the server only check length >= 8, so "alllowercase" is accepted.
    test.fail(true, 'F6.2-1: change password accepts a password with no uppercase, number or special character');
    const { page, profile } = await open(asUser);
    await submit(page, profile, pw, 'alllowercase');
    await expect(profile.pwError('New Password')).toBeVisible({ timeout: 3000 }); // a refusal shows a message
    consoleGuard.length = 0;
  });

  test('a new password equal to the current one is refused @expected-fail', async ({ asUser, consoleGuard }) => {
    // F6.2-2: nothing compares new with current, so the "change" succeeds with the same password.
    test.fail(true, 'F6.2-2: new password identical to the current one is accepted');
    const { page, profile } = await open(asUser);
    await submit(page, profile, pw, pw);
    await expect(profile.pwError('New Password')).toBeVisible({ timeout: 3000 });
    consoleGuard.length = 0;
  });

  test('typing keeps the focus in each field (no remount per keystroke)', async ({ asUser }) => {
    const { profile } = await open(asUser);
    for (const label of ['Current Password', 'New Password', 'Confirm New Password'] as const) {
      const field = profile.pwField(label);
      await field.click();
      await field.pressSequentially('Abcdef12!x');
      await expect(field).toBeFocused();
      await expect(field).toHaveValue('Abcdef12!x');
    }
  });

  test('each field has its own show and hide toggle', async ({ asUser }) => {
    const { profile } = await open(asUser);
    const labels = ['Current Password', 'New Password', 'Confirm New Password'] as const;
    for (const l of labels) await profile.pwField(l).fill('Abcdef12!x');
    for (const l of labels) await expect(profile.pwField(l)).toHaveAttribute('type', 'password');
    for (const l of labels) {
      await profile.pwToggle(l).click();
      await expect(profile.pwField(l)).toHaveAttribute('type', 'text');
      for (const other of labels.filter((x) => x !== l)) await expect(profile.pwField(other)).toHaveAttribute('type', 'password');
      await profile.pwToggle(l).click();
      await expect(profile.pwField(l)).toHaveAttribute('type', 'password');
    }
  });

  test('success: the old password stops working and the new one logs in', async ({ page, asUser, consoleGuard }) => {
    test.setTimeout(180_000); // two logins and a logout queue behind the auth rate limit
    const { page: owner, profile } = await open(asUser);
    const before = pw;
    await submit(owner, profile, pw, NEW_PW);
    await expect(profile.toast('Password changed successfully!')).toBeVisible();
    await expect(owner.getByText('Password updated successfully!')).toBeVisible();
    for (const l of ['Current Password', 'New Password', 'Confirm New Password'] as const) await expect(profile.pwField(l)).toHaveValue('');
    await expect(owner).toHaveURL(/\/admin\/profile$/);

    // fresh browser: old password refused, new one accepted
    const email = testEmail(WHO);
    const login = new LoginPage(page);
    await login.goto();
    await login.login(email, before);
    await expect(login.errorMessage()).toHaveText('Invalid username or password');
    await expect(page).toHaveURL(/\/login$/);
    await login.password().fill(NEW_PW);
    await authGate();
    await login.submit().click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await new AdminShell(page).expectLoaded();
    forgetExpected4xx(consoleGuard);
  });
});
