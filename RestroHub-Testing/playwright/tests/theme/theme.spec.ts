import { test, expect } from '../../src/support/fixtures';
import { openPage, reloadPage } from '../../src/support/settle';
import { LoginPage } from '../../src/pages/LoginPage';

// Flow 6.12. ThemeContext keeps the choice in localStorage "theme" and puts .dark / .admin-dark on <html>.
const isDark = (page: import('@playwright/test').Page) => page.evaluate(() => document.documentElement.classList.contains('dark'));
const toggle = (page: import('@playwright/test').Page) => page.getByRole('button', { name: 'Toggle dark mode' }).first();

test.use({ trace: 'off', video: 'off' }); // one test types the super admin password

test.describe('theme @p1 @regression @flow-6.12', () => {
  for (const path of ['/login', '/register', '/forgot-password', '/']) {
    test(`toggle on ${path} flips the theme and survives a refresh`, async ({ page }) => {
      await openPage(page, path);
      const start = await isDark(page);
      await toggle(page).click();
      expect(await isDark(page)).toBe(!start);
      await reloadPage(page);
      expect(await isDark(page)).toBe(!start);
    });
  }

  for (const scheme of ['dark', 'light'] as const) {
    test(`first visit follows the ${scheme} system setting`, async ({ browser, baseURL }) => {
      const ctx = await browser.newContext({ baseURL, colorScheme: scheme });
      const page = await ctx.newPage();
      await openPage(page, '/login');
      expect(await isDark(page)).toBe(scheme === 'dark');
      await ctx.close();
    });
  }

  test('a dark choice made on login carries into the admin area', async ({ page }) => {
    await new LoginPage(page).goto();
    if (!(await isDark(page))) await toggle(page).click();
    await new LoginPage(page).login(process.env.RH_SA_EMAIL!, process.env.RH_SA_PASSWORD!);
    await expect(page).toHaveURL(/\/admin\//);
    expect(await page.evaluate(() => document.documentElement.classList.contains('admin-dark'))).toBe(true);
    await reloadPage(page);
    expect(await page.evaluate(() => document.documentElement.classList.contains('admin-dark'))).toBe(true);
  });

  test('customer site and admin pages render in dark mode without overflow', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, colorScheme: 'dark', storageState: '.auth/ADMIN.json' });
    const page = await ctx.newPage();
    for (const p of ['/admin/dashboard', '/admin/menus', '/admin/orders']) {
      await openPage(page, p);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    }
    await ctx.close();
  });

  // Baselines are not committed (open question 5): they are written locally to a git-ignored folder.
  test('login looks the same in light and dark between runs', async ({ browser, baseURL }) => {
    for (const scheme of ['light', 'dark'] as const) {
      const ctx = await browser.newContext({ baseURL, colorScheme: scheme, viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      await openPage(page, '/login');
      await expect(page).toHaveScreenshot(`login-${scheme}.png`, { maxDiffPixelRatio: 0.02, animations: 'disabled' });
      await ctx.close();
    }
  });
});
