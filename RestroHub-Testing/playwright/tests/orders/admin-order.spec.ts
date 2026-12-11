import { test, expect, assertNoLoginRedirect, forgetExpected4xx } from '../../src/support/fixtures';
import { OrdersPage } from '../../src/pages/OrdersPage';
import { tag, ensureCatalog, tenantInfo, FOOD_A, FOOD_B, PRICE_A, PRICE_B, TABLE } from './shared';

// Flow 6.6, admin custom (POS) order. Orders go to the owner's default branch; every order is found by
// its unique customer name because other tests create orders on the same branch.
test.describe('admin custom order @p0 @flow-6.6', () => {
  test.beforeAll(async ({ browser, baseURL }) => {
    await ensureCatalog(browser, baseURL, tenantInfo());
  });

  async function open(asRole: (r: 'ADMIN') => Promise<import('@playwright/test').Page>) {
    const page = await asRole('ADMIN');
    const orders = new OrdersPage(page);
    await orders.goto();
    return { page, orders };
  }

  test('owner places an order for a table and it shows with the right total @smoke', async ({ asRole }) => {
    const { page, orders } = await open(asRole);
    const customer = tag('cust-happy');
    await orders.place({ customer, table: TABLE, phone: '9876543210', items: [{ food: FOOD_A, qty: 2 }, { food: FOOD_B }] });
    const card = orders.card(customer);
    await expect(card).toHaveCount(1);
    await expect(card).toContainText('Pending');
    await expect(card).toContainText(`Table ${TABLE}`);
    await expect(card).toContainText(`2x ${FOOD_A}`);
    await expect(card).toContainText(`1x ${FOOD_B}`);
    // 2 x 120.5 + 99 = 340 (card formats amounts with en-IN grouping)
    await expect(card.getByText('₹340', { exact: true }).last()).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/orders$/);
    await assertNoLoginRedirect(page);
  });

  test('running total follows the cart and equals the sum of the lines', async ({ asRole }) => {
    const { orders } = await open(asRole);
    await orders.openCreate();
    await orders.addToCart(FOOD_A);
    await orders.addToCart(FOOD_B);
    await expect(orders.grandTotal()).toHaveText(`₹${(PRICE_A + PRICE_B).toFixed(2)}`);
    await orders.catalogSearch().fill(FOOD_A);
    await orders.plus(FOOD_A).click();
    await orders.plus(FOOD_A).click();
    await expect(orders.cartCount()).toHaveText('Order Cart (4 items)');
    await expect(orders.grandTotal()).toHaveText(`₹${(3 * PRICE_A + PRICE_B).toFixed(2)}`);
    await orders.minus(FOOD_A).click();
    await expect(orders.grandTotal()).toHaveText(`₹${(2 * PRICE_A + PRICE_B).toFixed(2)}`);
    await expect(orders.placeButton()).toContainText(`₹${(2 * PRICE_A + PRICE_B).toFixed(2)}`);
  });

  test('empty cart cannot be submitted, and minus on the last unit empties it again', async ({ asRole }) => {
    const { page, orders } = await open(asRole);
    await orders.openCreate();
    await orders.fill({ table: TABLE, customer: tag('cust-empty') });
    await expect(orders.placeButton()).toBeDisabled();
    await orders.addToCart(FOOD_A);
    await expect(orders.placeButton()).toBeEnabled();
    // there is no quantity field: minus at 1 removes the line, so 0 and negative quantities cannot be entered
    await orders.minus(FOOD_A).click();
    await expect(orders.cartCount()).toHaveText('Order Cart (0 items)');
    await expect(page.getByText('No items added to order yet.')).toBeVisible();
    await expect(orders.placeButton()).toBeDisabled();
    await expect(orders.grandTotal()).toHaveText('₹0.00');
  });

  test('table and customer name are required', async ({ asRole }) => {
    const { orders } = await open(asRole);
    await orders.openCreate();
    await orders.addToCart(FOOD_A);
    await expect(orders.placeButton()).toBeDisabled(); // nothing chosen yet
    await orders.fill({ table: TABLE });
    await expect(orders.placeButton()).toBeDisabled(); // table, no name
    await orders.tableSelect().selectOption('');
    await orders.fill({ customer: tag('cust-req') });
    await expect(orders.placeButton()).toBeDisabled(); // name, no table
    await orders.fill({ table: TABLE });
    await expect(orders.placeButton()).toBeEnabled();
  });

  test('a name of only spaces is refused with a message and nothing is created', async ({ asRole }) => {
    const { orders } = await open(asRole);
    await orders.openCreate();
    await orders.addToCart(FOOD_A);
    await orders.fill({ table: TABLE, customer: '   ' });
    await orders.placeButton().click();
    await expect(orders.formError()).toHaveText('Please enter Customer Name.');
    await expect(orders.created()).toHaveCount(0);
  });

  test('a large quantity is accepted and totalled', async ({ asRole }) => {
    const { orders } = await open(asRole);
    const customer = tag('cust-bulk');
    await orders.openCreate();
    await orders.addToCart(FOOD_B);
    await orders.plus(FOOD_B).click({ clickCount: 99 }); // 100 in all
    await expect(orders.cartCount()).toHaveText('Order Cart (100 items)');
    await expect(orders.grandTotal()).toHaveText(`₹${(100 * PRICE_B).toFixed(2)}`);
    await orders.fill({ table: TABLE, customer });
    await orders.placeButton().click();
    await expect(orders.created()).toBeVisible();
    await expect(orders.card(customer)).toContainText(`100x ${FOOD_B}`);
    await expect(orders.card(customer)).toContainText('₹9,900');
  });

  test('double-clicking Place Order creates exactly one order', async ({ asRole }) => {
    const { page, orders } = await open(asRole);
    const customer = tag('cust-dbl');
    await orders.openCreate();
    await orders.addToCart(FOOD_A);
    await orders.fill({ table: TABLE, customer });
    await orders.placeButton().dblclick();
    await expect(orders.created()).toBeVisible();
    await page.reload({ waitUntil: 'networkidle' });
    await expect(orders.card(customer)).toHaveCount(1);
  });

  test('notes with special characters are stored as text and shown as text', async ({ asRole, consoleGuard }) => {
    const { page, orders } = await open(asRole);
    const customer = tag('cust-notes');
    const dialogs: string[] = [];
    page.on('dialog', (d) => { dialogs.push(d.message()); void d.dismiss(); });
    await orders.place({
      customer, table: TABLE, items: [{ food: FOOD_A }],
      notes: `<img src=x onerror=alert(1)> ' OR 1=1 -- "quoted" 100% & more`,
      lineNote: `<script>alert(2)</script> no onions`,
    });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(orders.card(customer)).toHaveCount(1);
    expect(dialogs, 'a note must never execute').toEqual([]);
    await assertNoLoginRedirect(page);
    expect(consoleGuard).toEqual([]);
  });

  test.fixme('server refuses quantity 0, a negative quantity and an absurd quantity', async () => {
    // no UI; covered by Track B API tests: the form has no quantity field (+/- buttons only), so these
    // values cannot be sent from the browser.
  });

  test('a failed submit shows the generic message, keeps the cart, never goes to /login, and a retry makes one order', async ({ asRole, consoleGuard }) => {
    const { page, orders } = await open(asRole);
    const customer = tag('cust-fail');
    await page.route(/\/secure\/api\/v1\/orders$/, (r) =>
      r.request().method() === 'POST' ? r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"java.lang.NullPointerException at com.restroly"}' }) : r.fallback());
    await orders.openCreate();
    await orders.addToCart(FOOD_A);
    await orders.fill({ table: TABLE, customer });
    await orders.placeButton().click();
    await expect(orders.formError()).toHaveText('Something went wrong. Please try again.');
    await expect(page.locator('body')).not.toContainText(/NullPointer|com\.restroly/);
    await expect(orders.cartCount()).toHaveText('Order Cart (1 items)');
    await expect(orders.nameInput()).toHaveValue(customer);
    await assertNoLoginRedirect(page);
    await page.unroute(/\/secure\/api\/v1\/orders$/);
    await orders.placeButton().click();
    await expect(orders.created()).toBeVisible();
    await page.reload({ waitUntil: 'networkidle' });
    await expect(orders.card(customer)).toHaveCount(1);
    forgetExpected4xx(consoleGuard);
    consoleGuard.splice(0, consoleGuard.length, ...consoleGuard.filter((m) => !/status of 5\d\d|status code 5\d\d|Failed to create order/.test(m)));
  });
});
