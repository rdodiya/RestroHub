import { test, expect, forgetExpected4xx } from '../../src/support/fixtures';
import type { Tenant } from '../../src/support/fixtures';
import { CustomerMenuPage } from '../../src/pages/CustomerMenuPage';
import { ensureSite, forgetMissingSite, tenantInfo, tag, CAT, CAT2, FOOD_A, FOOD_B, FOOD_SOUP, FOOD_SOLD, SOUP_DESC, PRICE_A, TABLE_DINE, TABLE_GONE, type PubIds } from './shared';

// Flow 6.9, the diner opens the QR URL and browses. Everything the page shows is created through
// the owner UI in ensureSite (db helpers only link the category to the menu and publish the site).
let ids: PubIds;
let t: Tenant;
const dineQuery = () => `?tableId=${ids.dine}&table=${TABLE_DINE}`;

test.describe('public menu @p0 @flow-6.9', () => {
  test.beforeAll(async ({ browser, baseURL }) => {
    test.setTimeout(420_000);
    ids = await ensureSite(browser, baseURL);
    t = tenantInfo();
  });

  test('QR URL shows the menu of the right restaurant and table', async ({ page }) => {
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await expect(diner.banner()).toBeVisible();
    await expect(diner.tableLabel(TABLE_DINE)).toBeVisible();
    await expect(diner.categoryTab(CAT)).toBeVisible();
    await expect(diner.categoryTab(CAT2)).toBeVisible();
    await expect(diner.item(FOOD_A)).toContainText(`₹${PRICE_A.toFixed(2)}`);
    await expect(diner.item(FOOD_B)).toContainText('₹99.00');
    await expect(diner.fab()).toBeVisible(); // dine-in: waiter call is offered
  });

  test('category tabs filter the items', async ({ page }) => {
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await expect(diner.item(FOOD_A)).toBeVisible();
    await expect(diner.item(FOOD_SOUP)).toHaveCount(0);
    await diner.categoryTab(CAT2).click();
    await expect(diner.item(FOOD_SOUP)).toBeVisible();
    await expect(diner.item(FOOD_A)).toHaveCount(0);
    await diner.categoryTab(CAT).click();
    await expect(diner.item(FOOD_A)).toBeVisible();
  });

  test('item details show description and price, and add to the cart', async ({ page }) => {
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await diner.categoryTab(CAT2).click();
    await diner.openDetail(FOOD_SOUP);
    await expect(diner.detail()).toContainText(SOUP_DESC);
    await expect(diner.detail()).toContainText('₹55.00');
    await diner.detail().getByRole('button', { name: 'Add to Order' }).click();
    await expect(diner.detail()).toHaveCount(0);
    await expect(diner.cartBar()).toContainText('1 item added');
  });

  test('details close with Escape', async ({ page }) => {
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await diner.openDetail(FOOD_A);
    await page.keyboard.press('Escape');
    await expect(diner.detail()).toHaveCount(0);
  });

  test('an unavailable item shows Sold Out and cannot be added', async ({ page }) => {
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await expect(diner.item(FOOD_SOLD)).toBeVisible();
    await expect(diner.addButton(FOOD_SOLD)).toHaveCount(0);
    await diner.openDetail(FOOD_SOLD);
    await expect(diner.detail()).toContainText('Currently Unavailable');
    await expect(diner.detail().getByRole('button', { name: 'Add to Order' })).toHaveCount(0);
  });

  test('cart: add, change quantity, remove, totals follow', async ({ page }) => {
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await diner.add(FOOD_A);
    await diner.add(FOOD_B);
    await expect(diner.cartBar()).toContainText('2 items added');
    await diner.openCart();
    await expect(diner.subtotal()).toHaveText(`₹${(PRICE_A + 99).toFixed(2)}`);
    await diner.plus(FOOD_A).click();
    await expect(diner.qty(FOOD_A)).toHaveText('2');
    await expect(diner.subtotal()).toHaveText(`₹${(2 * PRICE_A + 99).toFixed(2)}`);
    await diner.minus(FOOD_A).click();
    await expect(diner.qty(FOOD_A)).toHaveText('1');
    await diner.minus(FOOD_B).click(); // at 1 the minus removes the line
    await expect(diner.line(FOOD_B)).toHaveCount(0);
    await expect(diner.subtotal()).toHaveText(`₹${PRICE_A.toFixed(2)}`);
    await diner.minus(FOOD_A).click();
    await expect(diner.drawer().getByText('Your table cart is empty')).toBeVisible();
    await expect(diner.placeButton()).toHaveCount(0); // empty cart: nothing to submit
  });

  test('the cart survives closing the drawer', async ({ page }) => {
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await diner.add(FOOD_A);
    await diner.openCart();
    await diner.closeByBackdrop();
    await expect(diner.drawer()).toHaveCount(0);
    await expect(diner.cartBar()).toContainText('1 item added');
  });

  test('the X button of the cart drawer can be clicked', async ({ page }) => {
    // F6.9-9: the site navigation (and any toast) sits above the drawer header, so the X is covered.
    test.fail(true, 'F6.9-9: cart drawer X is covered by the site navigation bar and cannot be clicked');
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await diner.add(FOOD_A);
    await diner.openCart();
    await diner.closeX().click({ timeout: 5_000 });
    await expect(diner.drawer()).toHaveCount(0);
  });

  test('search: the public page has no search box', async () => {
    test.fixme(true, 'no UI (the diner page has category tabs only); covered by Track B API tests');
  });

  test('the QR query is remembered for the session on reload', async ({ page }) => {
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await expect(diner.tableLabel(TABLE_DINE)).toBeVisible();
    await diner.goto(t.restaurantName, t.branchId); // QR parameters dropped
    await expect(diner.tableLabel(TABLE_DINE)).toBeVisible();
  });

  test('prices and money use rupees with two decimals everywhere', async ({ page }) => {
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    const prices = await page.locator('.menu-item-price').allInnerTexts();
    expect(prices.length).toBeGreaterThan(0);
    for (const p of prices) expect(p).toMatch(/^₹\d+\.\d{2}$/);
    await diner.add(FOOD_A);
    await diner.openCart();
    await expect(diner.line(FOOD_A)).toContainText(`₹${PRICE_A.toFixed(2)} each`);
    await expect(diner.placeButton()).toContainText(`₹${PRICE_A.toFixed(2)}`);
  });
});

test.describe('public pages that cannot be served @p0 @flow-6.9', () => {
  // a missing site makes the page log the failed lookup (404 + SiteContext error); that is the case under test
  test.afterEach(async ({ consoleGuard }) => { forgetMissingSite(consoleGuard); });

  test.beforeAll(async ({ browser, baseURL }) => {
    test.setTimeout(420_000);
    ids = await ensureSite(browser, baseURL);
    t = tenantInfo();
  });

  test('unknown restaurant shows a clear page, not demo content', async ({ page }) => {
    // F6.9-1: SiteContext falls back to built-in demo data when the site is missing, so a diner on a
    // wrong/unpublished URL sees a made-up restaurant with a menu they can add to the cart.
    test.fail(true, 'F6.9-1: unknown or unpublished site renders the built-in demo restaurant instead of a not-found page');
    const diner = new CustomerMenuPage(page);
    await diner.goto(tag('no-such-restaurant'), t.branchId, `?tableId=${ids.dine}&table=${TABLE_DINE}`, 'load');
    await expect(page.getByText(/not found|not available|no longer|couldn.t find/i).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toHaveCount(0);
  });

  test('unknown restaurant at least shows something (not a blank page)', async ({ page }) => {
    const diner = new CustomerMenuPage(page);
    await diner.goto(tag('no-such-restaurant'), t.branchId, '', 'load');
    await expect(page.locator('main')).toBeVisible();
    expect((await page.locator('body').innerText()).trim().length).toBeGreaterThan(50);
  });

  test('unknown branch id on a real site still shows the menu', async ({ page }) => {
    // The site is found by restaurant name; the branch id is only used when an order is placed.
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, 99999999);
    await expect(diner.categoryTab(CAT)).toBeVisible();
  });

  test('unknown branch: ordering is refused politely and no order is made', async ({ page, consoleGuard }) => {
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, 99999999, `?tableId=${ids.dine}&table=${TABLE_DINE}`);
    await diner.add(FOOD_A);
    await diner.openCart();
    await diner.checkout(tag('cust-nobranch'));
    await expect(diner.toast(/no longer available|not found|unavailable/i)).toBeVisible();
    await expect(diner.confirmation()).toHaveCount(0);
    await expect(diner.drawer()).toBeVisible(); // cart kept for a retry
    forgetExpected4xx(consoleGuard);
    consoleGuard.splice(0, consoleGuard.length, ...consoleGuard.filter((m) => !/Order placement failed/.test(m)));
  });

  test('deactivated table: ordering is refused politely and no order is made', async ({ page, consoleGuard }) => {
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, `?tableId=${ids.gone}&table=${TABLE_GONE}`);
    await diner.add(FOOD_A);
    await diner.openCart();
    await diner.checkout(tag('cust-gone'));
    await expect(diner.toast(/no longer available|not found|unavailable/i)).toBeVisible();
    await expect(diner.confirmation()).toHaveCount(0);
    forgetExpected4xx(consoleGuard);
    consoleGuard.splice(0, consoleGuard.length, ...consoleGuard.filter((m) => !/Order placement failed/.test(m)));
  });

  test('no table in the URL: ordering is blocked with a hint to scan the QR', async ({ page, consoleGuard }) => {
    const diner = new CustomerMenuPage(page);
    await page.addInitScript(() => sessionStorage.clear());
    await diner.goto(t.restaurantName, t.branchId);
    await expect(diner.banner()).toHaveCount(0);
    await expect(diner.fab()).toHaveCount(0);
    await diner.add(FOOD_A);
    await diner.openCart();
    await diner.checkout(tag('cust-notable'));
    await expect(diner.toast('Table information is missing')).toBeVisible();
    await expect(diner.confirmation()).toHaveCount(0);
  });
});
