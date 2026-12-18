import { test, expect } from '@playwright/test';
import { LoginPage } from '../../src/pages/LoginPage';
import { liveStep } from '../../src/support/live';

// @sensitive: a password is typed, so never record trace/video
test.use({ trace: 'off', video: 'off' });

test.describe('super admin login @smoke @p0 @sensitive', () => {
  test('logs in with env credentials and lands in the admin area', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await liveStep(page, 'login form shown');
    await login.login(process.env.RH_SA_EMAIL!, process.env.RH_SA_PASSWORD!);
    await login.expectLoggedInAs('SUPER_ADMIN');
  });

  test('wrong password shows an error and stays on /login', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(process.env.RH_SA_EMAIL!, 'definitely-not-the-password');
    await expect(login.errorMessage()).toHaveText('Invalid username or password');
    await expect(page).toHaveURL(/\/login$/);
  });
});
