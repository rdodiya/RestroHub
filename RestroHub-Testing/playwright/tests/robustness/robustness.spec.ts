import { test, expect } from '../../src/support/fixtures';
import { openPage } from '../../src/support/settle';

// Flow 6.14, environment robustness. Cross-browser and phone runs reuse the @smoke set through the
// extra projects in playwright.config.ts (RH_MOBILE=1 for the phones).
test.describe('robustness @p2 @regression @flow-6.14', () => {
  test('blocked localStorage shows something usable, not a blank page @expected-fail', async ({ browser, baseURL }) => {
    // F6.14-1 medium: ThemeContext reads localStorage during render with no try/catch, so a browser
    // that blocks storage (strict privacy mode) gets a completely blank page and no message.
    test.fail(true, 'F6.14-1: blocked localStorage crashes the app to a blank page');
    const ctx = await browser.newContext({ baseURL });
    await ctx.addInitScript(() => {
      const deny = () => { throw new DOMException('denied', 'SecurityError'); };
      Object.defineProperty(window, 'localStorage', { get: deny });
      Object.defineProperty(window, 'sessionStorage', { get: deny });
    });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/login');
    await page.waitForLoadState('load');
    await expect(page.locator('body')).toContainText(/\S/, { timeout: 10_000 });
    await expect(page.getByPlaceholder('Enter email or username'), 'login form should still render').toBeVisible();
    await ctx.close();
  });

  // UNVERIFIED (test.fixme): the dev server (Vite) serves hundreds of unbundled modules, so at 400 kbps
  // the page does not finish loading in 90 s. Meaningful only against a production build (npm run build + preview).
  test.fixme('a slow 3G connection still loads the login page', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'CDP throttling is Chromium only');
    test.setTimeout(120_000);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: (400 * 1024) / 8, uploadThroughput: (400 * 1024) / 8 });
    await page.goto('/login', { waitUntil: 'load', timeout: 90_000 });
    await expect(page.getByPlaceholder('Enter email or username')).toBeVisible({ timeout: 60_000 });
  });

  test('suspending and resuming the tab keeps the admin session', async ({ asRole }) => {
    const page = await asRole('ADMIN');
    await openPage(page, '/admin/dashboard');
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined); // refetch on resume
    await expect(page).not.toHaveURL(/\/login/);
    await expect(page.getByText('Quick Actions')).toBeVisible();
  });
});
