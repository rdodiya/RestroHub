import { test, expect } from '../../src/support/fixtures';
import { ROUTES } from '../../src/pages/AdminScreens';
import { openPage } from '../../src/support/settle';

// Flow 6.11. One test per viewport walks the key pages and collects every offender, so a failure
// lists all pages at that width. Admin pages are opened as the owner (ADMIN), public ones logged out.
const SIZES = [
  { w: 320, h: 640 }, { w: 360, h: 740 }, { w: 390, h: 844 }, { w: 768, h: 1024 },
  { w: 1024, h: 768 }, { w: 1280, h: 800 }, { w: 1920, h: 1080 },
  // landscape for the four smallest
  { w: 640, h: 320 }, { w: 740, h: 360 }, { w: 844, h: 390 }, { w: 1024, h: 768, tag: 'landscape' },
];
const PUBLIC = ['/login', '/register', '/forgot-password', '/'];
const ADMIN = ROUTES.filter((r) => r.allowed.includes('ADMIN') && !r.path.includes(':'));

const overflow = (page: import('@playwright/test').Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test.describe('responsive @p1 @regression @flow-6.11', () => {
  test.beforeEach(() => test.setTimeout(120_000));
  for (const s of SIZES) {
    test(`no horizontal overflow at ${s.w}x${s.h}${s.tag ? ` ${s.tag}` : ''}`, async ({ browser, baseURL }) => {
      const ctx = await browser.newContext({ baseURL, viewport: { width: s.w, height: s.h }, storageState: '.auth/ADMIN.json' });
      const page = await ctx.newPage();
      const bad: string[] = [];
      for (const p of [...PUBLIC, ...ADMIN.map((r) => r.path)]) {
        await openPage(page, p);
        const extra = await overflow(page);
        if (extra > 1) bad.push(`${p} (+${extra}px)`);
      }
      await ctx.close();
      expect(bad, 'pages wider than the viewport').toEqual([]);
    });
  }

  test('200% text zoom does not overflow the login and dashboard', async ({ asRole }) => {
    const page = await asRole('ADMIN');
    await page.setViewportSize({ width: 1280, height: 800 });
    const bad: string[] = [];
    for (const p of ['/admin/dashboard', '/admin/orders']) {
      await openPage(page, p);
      await page.addStyleTag({ content: 'html{font-size:200% !important}' });
      if ((await overflow(page)) > 1) bad.push(p);
    }
    expect(bad).toEqual([]);
  });

  test('touch targets on a phone are at least 44px @expected-fail', async ({ browser, baseURL }) => {
    // F6.11-1 low: inline links ("Sign Up" on /login 56x18, "View All" on the dashboard 74x20) and the
    // 16px "Remember me" checkbox are below 44px; buttons and fields are fine.
    test.fail(true, 'F6.11-1: inline links and the remember-me checkbox are under 44px on a phone');
    const ctx = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, storageState: '.auth/ADMIN.json' });
    const page = await ctx.newPage();
    const bad: string[] = [];
    for (const p of ['/login', '/admin/dashboard', '/admin/menus', '/admin/orders', '/admin/store/branches']) {
      await openPage(page, p);
      const small = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('button, a[href], input:not([type=hidden]), select')]
          .filter((e) => {
            const r = e.getBoundingClientRect();
            const st = getComputedStyle(e);
            return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && (r.height < 44 || r.width < 44);
          })
          .slice(0, 5)
          .map((e) => `${e.tagName.toLowerCase()} "${(e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 20)}" ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`));
      for (const s of small) bad.push(`${p}: ${s}`);
    }
    await ctx.close();
    expect(bad, 'controls under 44px').toEqual([]);
  });

  test('the admin sidebar opens and closes on a phone', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, storageState: '.auth/ADMIN.json' });
    const page = await ctx.newPage();
    await openPage(page, '/admin/dashboard');
    const nav = page.getByRole('complementary');
    const before = await nav.boundingBox();
    // closed on a phone: off screen or collapsed
    expect(!before || before.x + before.width <= 1 || before.width < 100).toBeTruthy();
    await page.getByRole('banner').getByRole('button').first().click();
    await expect(nav.getByRole('link').first()).toBeInViewport();
    await ctx.close();
  });
});
