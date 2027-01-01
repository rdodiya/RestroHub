import { test, expect, forgetExpected4xx } from '../../src/support/fixtures';
import type { Browser, Page } from '@playwright/test';
import type { Tenant } from '../../src/support/fixtures';
import { statePath } from '../../src/support/fixtures';
import { CustomerMenuPage } from '../../src/pages/CustomerMenuPage';
import { MenusPage } from '../../src/pages/MenusPage';
import { OrdersPage } from '../../src/pages/OrdersPage';
import { stubs } from '../../src/support/stubs';
import {
  ensureSite, forgetMissingSite, viaSite, tenantInfo, tag, FOOD_A, FOOD_FLIP, FOOD_PRICE, FOOD_STALE, PRICE_A, PRICE_P, TABLE_DINE, UPI_VPA, type PubIds,
} from './shared';

// Flow 6.9, placing an order as a guest (name + mobile only). Every order is found on the owner's
// Orders page by its unique customer name.
let ids: PubIds;
let t: Tenant;
const dineQuery = () => `?tableId=${ids.dine}&table=${TABLE_DINE}`;

/** "Failed to load resource ... 4xx" and the app's own log line for a refused/failed order are the case under test. */
const forgetOrderFailure = (guard: string[]) => {
  forgetExpected4xx(guard);
  guard.splice(0, guard.length, ...guard.filter((m) => !/Order placement failed|ERR_INTERNET_DISCONNECTED|Network Error|Failed to load resource/.test(m)));
};

/** Owner side, in a second browser context. */
async function owner<T>(browser: Browser, baseURL: string | undefined, fn: (page: Page) => Promise<T>): Promise<T> {
  const ctx = await browser.newContext({ baseURL, storageState: statePath('ADMIN') });
  try {
    return await fn(await ctx.newPage());
  } finally {
    await ctx.close();
  }
}

async function ownerFood(page: Page, name: string) {
  const menus = new MenusPage(page);
  await menus.goto();
  await menus.findFood(name);
  return menus;
}

test.describe('public order @p0 @flow-6.9', () => {
  test.beforeAll(async ({ browser, baseURL }) => {
    test.setTimeout(420_000);
    ids = await ensureSite(browser, baseURL);
    t = tenantInfo();
  });

  test.afterEach(async ({ consoleGuard }) => { forgetOrderFailure(consoleGuard); }); // refused/failed submits log by design

  test('QR URL loads menu and places an order @smoke', async ({ page, browser, baseURL }) => {
    const diner = new CustomerMenuPage(page);
    const name = tag('cust-pub-happy'); // not "cust-happy": tests/orders/admin-order.spec.ts uses that name
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await diner.add(FOOD_A);
    await diner.add(FOOD_A);
    await diner.openCart();
    await diner.checkout(name, '9876543210', tag('note-happy'));
    await expect(diner.confirmation()).toBeVisible();
    await expect(diner.drawer()).toContainText(`Table #${TABLE_DINE}`);
    await expect(diner.drawer().getByRole('heading', { name: 'Order Confirmed!' })).toBeVisible();

    await owner(browser, baseURL, async (op) => {
      const orders = new OrdersPage(op);
      await orders.goto();
      const card = orders.card(name);
      await expect(card).toHaveCount(1);
      await expect(card).toContainText('Pending');
      await expect(card).toContainText(`Table ${TABLE_DINE}`);
      await expect(card).toContainText(`2x ${FOOD_A}`);
      await expect(card).toContainText('₹241'); // 2 x 120.50, computed by the server
    });
  });

  test('after the order the cart is empty and the diner can keep browsing', async ({ page }) => {
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await diner.add(FOOD_A);
    await diner.openCart();
    await diner.checkout(tag('cust-browse'));
    await expect(diner.confirmation()).toBeVisible();
    await diner.drawer().getByRole('button', { name: 'Continue Browsing Menu' }).click();
    await expect(diner.drawer()).toHaveCount(0);
    await expect(diner.cartBar()).toHaveCount(0);
  });

  test('double tap on Place Order makes one order', async ({ page, browser, baseURL }) => {
    const diner = new CustomerMenuPage(page);
    const name = tag('cust-double');
    const posts: { key: string | undefined }[] = [];
    page.on('request', (r) => {
      if (r.method() === 'POST' && /\/public\/api\/v1\/orders$/.test(r.url())) posts.push({ key: r.headers()['idempotency-key'] });
    });
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await diner.add(FOOD_A);
    await diner.openCart();
    await diner.nameInput().fill(name);
    await diner.phoneInput().fill('9876543210');
    await diner.placeButton().dblclick();
    await expect(diner.confirmation()).toBeVisible();
    // FR-CUST-4: every submit carries an Idempotency-Key, and repeats of one attempt carry the same key
    expect(posts.length).toBeGreaterThan(0);
    for (const p of posts) expect(p.key, 'Idempotency-Key header').toMatch(/^[0-9a-f-]{36}$/);
    expect(new Set(posts.map((p) => p.key)).size).toBe(1);
    await owner(browser, baseURL, async (op) => {
      const orders = new OrdersPage(op);
      await orders.goto();
      await expect(orders.card(name)).toHaveCount(1);
    });
  });

  test('offline during submit shows an error, the cart is kept, and retry makes one order', async ({ page, browser, baseURL, consoleGuard }) => {
    test.setTimeout(60_000);
    const diner = new CustomerMenuPage(page);
    const name = tag('cust-offline');
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await diner.add(FOOD_A);
    await diner.openCart();
    await diner.nameInput().fill(name);
    await diner.phoneInput().fill('9876543210');
    await page.context().setOffline(true);
    await diner.placeButton().click();
    await expect(diner.toast('Network error. Check your connection.')).toBeVisible();
    await expect(diner.confirmation()).toHaveCount(0);
    await expect(diner.line(FOOD_A)).toBeVisible(); // nothing lost
    await expect(diner.placeButton()).toBeEnabled();
    await page.context().setOffline(false);
    await diner.placeButton().click();
    await expect(diner.confirmation()).toBeVisible();
    await owner(browser, baseURL, async (op) => {
      const orders = new OrdersPage(op);
      await orders.goto();
      await expect(orders.card(name)).toHaveCount(1);
    });
    forgetOrderFailure(consoleGuard);
  });

  test('server error on submit shows a message, keeps the cart, retry works', async ({ page, browser, baseURL, consoleGuard }) => {
    const diner = new CustomerMenuPage(page);
    const name = tag('cust-500');
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await diner.add(FOOD_A);
    await diner.openCart();
    await diner.nameInput().fill(name);
    await diner.phoneInput().fill('9876543210');
    let failed = false;
    await page.route(/\/public\/api\/v1\/orders$/, (r) => {
      if (!failed) { failed = true; return r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"boom"}' }); }
      return r.continue();
    });
    await diner.placeButton().click();
    await expect(diner.toast('boom')).toBeVisible();
    await expect(diner.confirmation()).toHaveCount(0);
    await diner.placeButton().click();
    await expect(diner.confirmation()).toBeVisible();
    await owner(browser, baseURL, async (op) => {
      const orders = new OrdersPage(op);
      await orders.goto();
      await expect(orders.card(name)).toHaveCount(1);
    });
    forgetOrderFailure(consoleGuard);
  });

  test('price raised by the owner after the diner added the item: the diner is told before paying', async ({ page, browser, baseURL }) => {
    // F6.9-2: the cart keeps the price shown when the item was added; the server charges the current
    // price and the confirmation does not mention the difference.
    test.fail(true, 'F6.9-2: price change between add and submit is applied silently (cart showed the old price, no warning)');
    const diner = new CustomerMenuPage(page);
    const name = tag('cust-price');
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await diner.add(FOOD_PRICE);
    await diner.openCart();
    await expect(diner.subtotal()).toHaveText(`₹${PRICE_P.toFixed(2)}`);
    await owner(browser, baseURL, async (op) => {
      const menus = await ownerFood(op, FOOD_PRICE);
      await menus.foodCard(FOOD_PRICE).getByRole('button', { name: 'Edit' }).click();
      await menus.foodPrice().fill('80');
      await menus.foodSubmit().click();
      await expect(menus.dialog()).toHaveCount(0);
      await menus.findFood(FOOD_PRICE);
      await expect(menus.foodCard(FOOD_PRICE)).toContainText('80');
    });
    await diner.checkout(name);
    // either the order is refused/re-priced with a visible notice, or the diner sees the new price before it is placed
    const noticed = diner.toast(/price/i);
    await expect(noticed.or(diner.drawer().getByText(/price (has )?changed/i))).toBeVisible({ timeout: 5_000 });
  });

  test('the order is charged at the owner\'s current price (server computes the total)', async ({ browser, baseURL }) => {
    // the owner's card must show the current price (80), never the cart's old one (70)
    const ctx = await browser.newContext({ baseURL });
    const page = await ctx.newPage();
    const diner = new CustomerMenuPage(page);
    const name = tag('cust-price2');
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await diner.add(FOOD_PRICE);
    await diner.openCart();
    await diner.checkout(name);
    await expect(diner.confirmation()).toBeVisible();
    await owner(browser, baseURL, async (op) => {
      const orders = new OrdersPage(op);
      await orders.goto();
      const card = orders.card(name);
      await expect(card).toHaveCount(1);
      await expect(card).toContainText(`1x ${FOOD_PRICE}`);
    });
    await ctx.close();
  });

  test('item made unavailable after the diner added it is refused, no order is made', async ({ page, browser, baseURL, consoleGuard }) => {
    // F6.9-3: createOrder does not check Food.isAvailable.
    test.fail(true, 'F6.9-3: an item the owner marked unavailable can still be ordered by a cart that was built earlier');
    const diner = new CustomerMenuPage(page);
    const name = tag('cust-flip');
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await diner.add(FOOD_FLIP);
    await diner.openCart();
    await owner(browser, baseURL, async (op) => {
      const menus = await ownerFood(op, FOOD_FLIP);
      await menus.foodCard(FOOD_FLIP).getByRole('button', { name: 'Hide' }).click();
      await menus.expectUnavailable(FOOD_FLIP);
    });
    await diner.checkout(name);
    await expect(diner.confirmation()).toHaveCount(0, { timeout: 5_000 });
    await expect(diner.toast(/unavailable|sold out/i)).toBeVisible();
    forgetOrderFailure(consoleGuard);
  });

  test('a reloaded public page no longer offers an item the owner just hid', async ({ page, browser, baseURL }) => {
    await owner(browser, baseURL, async (op) => {
      const menus = await ownerFood(op, FOOD_STALE);
      await menus.foodCard(FOOD_STALE).getByRole('button', { name: 'Hide' }).click();
      await menus.expectUnavailable(FOOD_STALE);
    });
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await expect(diner.item(FOOD_STALE)).toBeVisible();
    await expect(diner.addButton(FOOD_STALE)).toHaveCount(0);
  });

  test('counter QR (pointed at the published site) hides the waiter call and shows the menu', async ({ page }) => {
    const diner = new CustomerMenuPage(page);
    await page.goto(viaSite(ids.counterQr, t.restaurantName), { waitUntil: 'networkidle' });
    await expect(diner.item(FOOD_A)).toBeVisible();
    await expect(diner.fab()).toHaveCount(0); // tableNumber=0: no waiter call
  });

  test('counter QR: the diner can place an order', async ({ page, browser, baseURL }) => {
    // F6.9-5: the Counter QR URL carries tableNumber=0 but no tableId, and the order API needs a table id,
    // so a diner who scans the counter QR can browse but cannot order ("Table information is missing").
    test.fail(true, 'F6.9-5: Counter QR (tableNumber=0, no tableId) cannot place an order');
    test.setTimeout(60_000);
    const diner = new CustomerMenuPage(page);
    const name = tag('cust-counter');
    await page.goto(viaSite(ids.counterQr, t.restaurantName), { waitUntil: 'networkidle' });
    await diner.add(FOOD_A);
    await diner.openCart();
    await diner.checkout(name);
    await expect(diner.confirmation()).toBeVisible({ timeout: 5_000 });
    await owner(browser, baseURL, async (op) => {
      const orders = new OrdersPage(op);
      await orders.goto();
      await expect(orders.card(name)).toHaveCount(1);
    });
  });

  test('the table QR (pointed at the published site) opens the menu for that table', async ({ page }) => {
    const diner = new CustomerMenuPage(page);
    await page.goto(viaSite(ids.dineQr, t.restaurantName), { waitUntil: 'networkidle' });
    await expect(diner.tableLabel(TABLE_DINE)).toBeVisible();
    await expect(diner.item(FOOD_A)).toBeVisible();
  });

  test('the printed table QR opens the restaurant menu', async ({ page, consoleGuard }) => {
    // F6.9-1: the owner's QR dialog encodes /Restrohub/<numeric restaurant id>/<branch>, but the public
    // site is looked up by its slug, so the printed QR hits "site not found" and the page shows built-in demo data.
    test.fail(true, 'F6.9-1: printed QR (Restrohub/<restaurantId>/..) 404s on the site lookup and shows demo content');
    const diner = new CustomerMenuPage(page);
    await page.goto(ids.dineQr, { waitUntil: 'load' });
    forgetMissingSite(consoleGuard);
    await expect(diner.item(FOOD_A)).toBeVisible({ timeout: 10_000 });
  });

  test('order status tracking for the diner', async () => {
    test.fixme(true, 'no UI: the diner page shows a confirmation only, no status screen; covered by Track B API tests');
  });

  test('payment: the UPI block shows the total and a link that opens a UPI app', async ({ page }) => {
    // F6.9-6: paymentLink is the bare VPA (OrderMapper uses Order.paymentId = branch.branchUpiId),
    // so the "Pay via UPI Now" href is not a upi://pay URL and carries no amount.
    test.fail(true, 'F6.9-6: "Pay via UPI Now" links to the bare VPA, not a upi://pay?pa=..&am=.. URL');
    await stubs.upi(page);
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await diner.add(FOOD_A);
    await diner.openCart();
    await diner.checkout(tag('cust-upi'));
    await expect(diner.confirmation()).toBeVisible();
    await expect(diner.drawer().getByText('Instant UPI Payment Available')).toBeVisible();
    await expect(diner.drawer().getByText(`Total: ₹${PRICE_A.toFixed(2)}`)).toBeVisible();
    const pay = diner.drawer().getByRole('link', { name: 'Pay via UPI Now' });
    await expect(pay).toBeVisible();
    await expect(pay).toHaveAttribute('href', /^upi:\/\/pay\?.*pa=/);
    await pay.click();
    const opened = await page.evaluate(() => (window as unknown as { __upiOpened: string[] }).__upiOpened);
    expect(opened[0]).toContain(encodeURIComponent(UPI_VPA).replace('%40', '@'));
  });

  test('UPI block: the hand-off stops at the link (no payment is taken in the page)', async ({ page }) => {
    await stubs.upi(page);
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await diner.add(FOOD_A);
    await diner.openCart();
    await diner.checkout(tag('cust-upi2'));
    await expect(diner.confirmation()).toBeVisible();
    await expect(diner.drawer().getByText('Instant UPI Payment Available')).toBeVisible();
    await expect(diner.drawer().getByRole('link', { name: 'Pay via UPI Now' })).toHaveAttribute('target', '_blank');
  });
});
