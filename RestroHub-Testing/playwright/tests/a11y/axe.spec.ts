import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../../src/support/fixtures';
import { ROUTES } from '../../src/pages/AdminScreens';
import { openPage } from '../../src/support/settle';

// Flow 6.13. axe-core (WCAG 2.0/2.1 A and AA) on every major page in both themes; fails on
// serious or critical violations. KNOWN lists findings already recorded: those pages run as
// expected failures so a fix shows up as "unexpected pass".
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const F1 = 'F6.13-1 critical: buttons with no accessible name (header profile, close/eye/menu icon buttons)';
const F2 = 'F6.13-2 critical: the header branch <select> has no accessible name; website builder has 9 unnamed selects and 19 unlabelled colour inputs';
const F3 = 'F6.13-3 serious: low colour contrast (sidebar section captions on every admin page; dark theme login button and captions)';
const F4 = 'F6.13-4 serious: landing cards are buttons that contain interactive content (nested-interactive); preview iframe has aria-prohibited-attr';
// Every admin page carries F2 and F3 (shell), so all of them are known failures in both themes.
const ADMIN_KNOWN = `${F2}; ${F3}`;
const KNOWN: Record<string, string> = {
  '/register': F1,
  '/': F4,
  '/admin/dashboard': `${F1}; ${ADMIN_KNOWN}`,
  '/admin/menus': `${F1}; ${ADMIN_KNOWN}`,
  '/admin/orders': ADMIN_KNOWN,
  '/admin/kds': ADMIN_KNOWN,
  '/admin/store/branches': `${F1}; ${ADMIN_KNOWN}`,
  '/admin/marketing/website': `${F4}; ${ADMIN_KNOWN}`,
  '/admin/upi-links': ADMIN_KNOWN,
  '/admin/profile': `${F1}; ${ADMIN_KNOWN}`,
  '/admin/help-support': ADMIN_KNOWN,
};
// Light theme passes on these; dark theme adds a contrast failure.
const KNOWN_DARK_ONLY: Record<string, string> = { '/login': F3, '/forgot-password': F3 };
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
        const known = KNOWN[path] ?? (scheme === 'dark' ? KNOWN_DARK_ONLY[path] : undefined);
        if (known) test.fail(true, known);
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
        // when a known issue is fixed this test shows "unexpected pass": delete its KNOWN entry
        expect(found).toEqual([]);
      });
    }
  }
});
