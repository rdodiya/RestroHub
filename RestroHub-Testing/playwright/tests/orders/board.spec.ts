import { test, expect } from '../../src/support/fixtures';
import { OrdersPage } from '../../src/pages/OrdersPage';
import { tag, ensureCatalog, tenantInfo, FOOD_A, FOOD_B, PRICE_A, TABLE } from './shared';

// Flow 6.6, the orders board: search, filter chips, empty result, money formatting.
test.describe('orders board @p0 @flow-6.6', () => {
  test.beforeAll(async ({ browser, baseURL }) => {
    await ensureCatalog(browser, baseURL, tenantInfo());
  });

  test('search narrows by customer, item and status; clear and nonsense behave', async ({ asRole }) => {
    const page = await asRole('ADMIN');
    const orders = new OrdersPage(page);
    await orders.goto();
    const [x, y] = [tag('cust-srch-x'), tag('cust-srch-y')];
    await orders.place({ customer: x, table: TABLE, items: [{ food: FOOD_A }] });
    await orders.place({ customer: y, table: TABLE, items: [{ food: FOOD_B }] });

    await orders.search().fill(x);
    await expect(orders.card(x)).toBeVisible();
    await expect(orders.card(y)).toHaveCount(0);
    await orders.search().fill(x.toUpperCase()); // case-insensitive
    await expect(orders.card(x)).toBeVisible();
    await orders.search().fill(FOOD_B); // by item
    await expect(orders.card(y)).toBeVisible();
    await expect(orders.card(x)).toHaveCount(0);

    await orders.search().fill(tag('no-such-order'));
    await expect(orders.emptyState()).toBeVisible();
    await expect(page.getByText(`No results for "${tag('no-such-order')}"`)).toBeVisible();
    await page.getByRole('button', { name: 'Clear', exact: true }).click();
    await expect(orders.card(x)).toBeVisible();
    await expect(orders.card(y)).toBeVisible();
  });

  test('status chips filter the list and the counts follow the orders', async ({ asRole }) => {
    const page = await asRole('ADMIN');
    const orders = new OrdersPage(page);
    await orders.goto();
    const [p, q] = [tag('cust-chip-p'), tag('cust-chip-q')];
    await orders.place({ customer: p, table: TABLE, items: [{ food: FOOD_A }] });
    await orders.place({ customer: q, table: TABLE, items: [{ food: FOOD_A }] });
    await orders.action(q, 'Start Preparing').click();
    await expect(orders.card(q)).toContainText('Preparing');

    await orders.chip('Preparing').click();
    await expect(orders.card(q)).toBeVisible();
    await expect(orders.card(p)).toHaveCount(0);
    await orders.chip('Pending').click();
    await expect(orders.card(p)).toBeVisible();
    await expect(orders.card(q)).toHaveCount(0);
    await orders.chip('Ready').click();
    await expect(orders.card(p)).toHaveCount(0);
    await expect(orders.card(q)).toHaveCount(0);
    await orders.chip('All').click();
    await expect(orders.card(p)).toBeVisible();
    await expect(orders.card(q)).toBeVisible();

    // "All" equals the sum of the other chips
    const n = async (label: Parameters<OrdersPage['chip']>[0]) => Number((await orders.chip(label).innerText()).replace(/\D/g, ''));
    const parts = await Promise.all((['Pending', 'Preparing', 'Ready', 'Billed', 'Cancelled'] as const).map(n));
    expect(await n('All')).toBe(parts.reduce((a, b) => a + b, 0));
  });

  test('filter plus search with no match shows the empty message for that filter', async ({ asRole }) => {
    const page = await asRole('ADMIN');
    const orders = new OrdersPage(page);
    await orders.goto();
    await orders.chip('Cancelled').click();
    await expect(orders.emptyState()).toBeVisible();
    await expect(page.getByText('No CANCELLED orders right now')).toBeVisible();
    await orders.search().fill(tag('nothing'));
    await expect(page.getByText(`No results for "${tag('nothing')}"`)).toBeVisible();
  });

  test('money looks the same in the create form and on the order card', async ({ asRole }) => {
    // F6.6-4: the create form prints amounts with two decimals ("₹120.50"), the order card trims
    // them through toLocaleString ("₹120.5"), the dashboard another way again; one order, two spellings.
    test.fail(true, 'F6.6-4: inconsistent currency formatting (₹120.50 vs ₹120.5)');
    const page = await asRole('ADMIN');
    const orders = new OrdersPage(page);
    await orders.goto();
    const customer = tag('cust-fmt');
    await orders.openCreate();
    await orders.addToCart(FOOD_A);
    const shown = await orders.grandTotal().innerText();
    expect(shown).toBe(`₹${PRICE_A.toFixed(2)}`);
    await orders.fill({ table: TABLE, customer });
    await orders.placeButton().click();
    await expect(orders.created()).toBeVisible();
    await expect(orders.card(customer).getByText(shown, { exact: true }).first()).toBeVisible({ timeout: 3000 });
  });

  test('item prices on a card add up to its total', async ({ asRole }) => {
    const page = await asRole('ADMIN');
    const orders = new OrdersPage(page);
    await orders.goto();
    const customer = tag('cust-sum');
    await orders.place({ customer, table: TABLE, items: [{ food: FOOD_A, qty: 3 }, { food: FOOD_B, qty: 2 }] });
    const card = orders.card(customer);
    const amounts = (await card.locator('span.whitespace-nowrap').allInnerTexts()).map(money);
    const total = money(await card.getByText('Total', { exact: true }).locator('xpath=following-sibling::span').innerText());
    expect(amounts).toHaveLength(2);
    expect(amounts.reduce((a, b) => a + b, 0)).toBeCloseTo(total, 2);
    expect(total).toBeCloseTo(3 * 120.5 + 2 * 99, 2);
  });
});

const money = (s: string) => Number(s.replace(/[^\d.]/g, ''));
