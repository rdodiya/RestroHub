import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../../src/support/fixtures';
import { ROUTES } from '../../src/pages/AdminScreens';
import { openPage } from '../../src/support/settle';

// Flow 6.13. axe-core (WCAG 2.0/2.1 A and AA) on every major page in both themes; fails on
// serious or critical violations. KNOWN lists findings already recorded: those pages run as
// expected failures so a fix shows up as "unexpected pass".
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const KNOWN: Record<string, string> = {
  // path -> finding
};
const PUBLIC = ['/login', '/register', '/forgot-password', '/'];
const ADMIN = ROUTES.filter((r) => r.allowed.includes('ADMIN') && !r.path.includes(':'));

async function serious(page: import('@playwright/test').Page) {
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  return r.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id} (${v.impact}) x${v.nodes.length}: ${v.nodes[0]?.target.join(' ')}`);
}

test.describe('accessibility @p1 @regression @flow-6.13', () => {
  test.beforeEach(() => test.setTimeout(90_000));
  for (const scheme of ['light', 'dark'] as const) {
    for (const path of PUBLIC) {
      test(`${path} has no serious axe violations (${scheme})`, async ({ browser, baseURL }) => {
        const ctx = await browser.newContext({ baseURL, colorScheme: scheme });
        const page = await ctx.newPage();
        await openPage(page, path);
        const found = await serious(page);
        await ctx.close();
        if (KNOWN[path]) test.fail(true, KNOWN[path]);
        expect(found).toEqual([]);
      });
    }
    for (const r of ADMIN) {
      test(`${r.path} has no serious axe violations (${scheme})`, async ({ browser, baseURL }) => {
        const ctx = await browser.newContext({ baseURL, colorScheme: scheme, storageState: '.auth/ADMIN.json' });
        const page = await ctx.newPage();
        await openPage(page, r.path);
        await expect(page.getByText(r.marker).first()).toBeVisible();
        const found = await serious(page);
        await ctx.close();
        if (KNOWN[r.path]) test.fail(true, KNOWN[r.path]);
        expect(found).toEqual([]);
      });
    }
  }
});
