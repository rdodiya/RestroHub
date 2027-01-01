import { test, expect, forgetExpected4xx } from '../../src/support/fixtures';
import type { Tenant } from '../../src/support/fixtures';
import { WebsitePage } from '../../src/pages/WebsitePage';
import { CustomerMenuPage } from '../../src/pages/CustomerMenuPage';
import { ensureSite, tenantInfo, FOOD_A, PRICE_A } from '../public-ordering/shared';
import { openPage } from '../../src/support/settle';

// Flow 6.8, the live preview under /admin/marketing/website (WebsitePreview.jsx): an iframe of the
// public page /Restrohub/<slug>/<branchId>?preview=1. The public page does nothing special for
// ?preview=1, so the "preview cart" is the ordinary diner cart inside the iframe. The site is the one
// tests/public-ordering publishes for tenant A (ensureSite).
let t: Tenant;
test.use({ trace: 'off', video: 'off' });

test.describe('website preview @p0 @flow-6.8', () => {
  test.beforeAll(async ({ browser, baseURL }) => {
    test.setTimeout(420_000);
    await ensureSite(browser, baseURL);
    t = tenantInfo();
  });
  test.beforeEach(() => test.setTimeout(90_000));
  // an owner with no plan answers 404 on the plan lookup (Free behaviour, see tests/subscription)
  test.afterEach(({ consoleGuard }) => forgetExpected4xx(consoleGuard));

  async function open(asRole: (r: 'ADMIN') => Promise<import('@playwright/test').Page>) {
    const page = await asRole('ADMIN');
    await page.addInitScript((b) => localStorage.setItem('selectedBranchId', String(b)), t.branchId);
    const w = new WebsitePage(page);
    await openPage(page, '/admin/marketing/website');
    await expect(w.iframe()).toBeVisible({ timeout: 30_000 });
    return { page, w };
  }

  test('the preview shows the restaurant site for the selected branch', async ({ asRole }) => {
    const { w } = await open(asRole);
    await expect(w.addressBar()).toContainText(`/Restrohub/${t.restaurantName}/`);
    await expect(w.addressBar()).toContainText('?preview=1');
    const diner = new CustomerMenuPage(await w.frame());
    await expect(diner.item(FOOD_A)).toContainText(`₹${PRICE_A.toFixed(2)}`);
    await expect(w.openLiveSite()).toHaveAttribute('target', '_blank');
    await expect(w.openLiveSite()).toHaveAttribute('href', /\/Restrohub\/.+\?preview=1$/);
  });

  test('device toggles resize the iframe', async ({ asRole }) => {
    const { w } = await open(asRole);
    const desktop = await w.iframeWidth();
    await w.device('Tablet').click();
    await expect(w.viewportBadge()).toHaveText('Viewport: tablet');
    await expect.poll(() => w.iframeWidth()).toBeLessThan(desktop - 20);
    const tablet = await w.iframeWidth();
    await w.device('Mobile').click();
    await expect(w.viewportBadge()).toHaveText('Viewport: mobile');
    await expect.poll(async () => Math.round(await w.iframeWidth() / 5) * 5).toBe(375); // 373 + 2px border
    expect(tablet).toBeGreaterThan(380);
    await w.device('Desktop').click();
    await expect(w.viewportBadge()).toHaveText('Viewport: desktop');
    await expect.poll(() => w.iframeWidth()).toBe(desktop);
  });

  test('the mobile preview still shows the menu', async ({ asRole }) => {
    const { w } = await open(asRole);
    await w.device('Mobile').click();
    await expect.poll(async () => Math.round(await w.iframeWidth() / 5) * 5).toBe(375); // 373 + 2px border
    const diner = new CustomerMenuPage(await w.frame());
    await expect(diner.item(FOOD_A)).toBeVisible();
  });

  test.fixme('section links scroll the preview to their section', async ({ asRole }) => {
    const { page, w } = await open(asRole);
    const frame = await w.frame();
    const diner = new CustomerMenuPage(frame);
    await expect(diner.item(FOOD_A)).toBeVisible();
    const scrollY = () => (frame as unknown as import('@playwright/test').Frame).evaluate(() => window.scrollY);
    expect(await scrollY()).toBe(0);
    await frame.getByRole('link', { name: 'Contact', exact: true }).first().click();
    await expect.poll(scrollY).toBeGreaterThan(100);
    // the admin page itself does not move: the hash stays inside the iframe
    await expect(page).not.toHaveURL(/#contact/);
  });

  test.fixme('clicking the logo scrolls the preview to the top and stays in the preview', async ({ asRole }) => {
    const { page, w } = await open(asRole);
    const frame = await w.frame();
    const f = frame as unknown as import('@playwright/test').Frame;
    await frame.getByRole('link', { name: 'Contact', exact: true }).first().click();
    await expect.poll(() => f.evaluate(() => window.scrollY)).toBeGreaterThan(100);
    await frame.locator('a.nav-logo').click();
    await expect.poll(() => f.evaluate(() => window.scrollY)).toBe(0);
    expect(f.url()).toContain('/Restrohub/'); // not sent to "/" (the landing page)
    expect(page.url()).toContain('/admin/marketing/website');
    await expect(w.iframe()).toBeVisible();
  });

  test('preview cart: add, increase, decrease to zero, empty', async ({ asRole }) => {
    const { w } = await open(asRole);
    const diner = new CustomerMenuPage(await w.frame());
    await expect(diner.cartBar()).toHaveCount(0); // empty cart: no cart bar
    await diner.add(FOOD_A);
    await expect(diner.cartBar()).toContainText('1 item added');
    await diner.openCart();
    await expect(diner.qty(FOOD_A)).toHaveText('1');
    await diner.plus(FOOD_A).click();
    await expect(diner.qty(FOOD_A)).toHaveText('2');
    await expect(diner.subtotal()).toContainText((PRICE_A * 2).toFixed(2));
    await diner.minus(FOOD_A).click();
    await expect(diner.qty(FOOD_A)).toHaveText('1');
    await diner.minus(FOOD_A).click(); // to zero: line is removed
    await expect(diner.line(FOOD_A)).toHaveCount(0);
    await expect(diner.placeButton()).toHaveCount(0);
  });

  test('preview cart survives a reload of the preview', async ({ asRole }) => {
    test.fail(true, 'F6.8-1: the diner cart lives in React state only, so reloading the preview (or the page) empties it');
    const { w } = await open(asRole);
    const diner = new CustomerMenuPage(await w.frame());
    await diner.add(FOOD_A);
    await expect(diner.cartBar()).toContainText('1 item added');
    await w.reload().click();
    const again = new CustomerMenuPage(await w.frame());
    await expect(again.item(FOOD_A)).toBeVisible();
    await expect(again.cartBar()).toContainText('1 item added');
  });

  test('a preview cart is not shared with the next preview', async ({ asRole }) => {
    const { w } = await open(asRole);
    const diner = new CustomerMenuPage(await w.frame());
    await diner.add(FOOD_A);
    await expect(diner.cartBar()).toBeVisible();
    await w.reload().click();
    const again = new CustomerMenuPage(await w.frame());
    await expect(again.item(FOOD_A)).toBeVisible();
    // whichever way F6.8-1 is decided, the owner's preview must not place an order by itself
    await expect(again.confirmation()).toHaveCount(0);
  });

  // ---- gaps: the UI has no such control ----
  test.fixme('publish and unpublish the site from the builder', async () => {
    // Website.jsx / WebsiteHeader.jsx offer Save only; is_published is never read or written by the frontend
    // (rg isPublished|published in RestroHub-FrontEnd/src finds nothing). Publishing is DB-assisted in tests.
  });

  test.fixme('leaving the builder with unsaved changes asks for confirmation', async () => {
    // No beforeunload handler or router blocker exists in the website builder; unsaved template/theme/section edits are dropped silently.
  });
});
