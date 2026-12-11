import { test, expect, forgetExpected4xx } from '../../src/support/fixtures';
import { OrdersPage } from '../../src/pages/OrdersPage';
import { KdsPage } from '../../src/pages/KdsPage';
import { tag, ensureCatalog, tenantInfo, freezeOrderList, FOOD_A, TABLE } from './shared';

// Flow 6.6, status changes. Tabs that must show "stale" data are frozen on a copy of the list
// (freezeOrderList), so two people acting on the same order is deterministic.
test.describe('order lifecycle @p0 @flow-6.6', () => {
  test.beforeAll(async ({ browser, baseURL }) => {
    await ensureCatalog(browser, baseURL, tenantInfo());
  });

  async function placed(asRole: (r: 'ADMIN') => Promise<import('@playwright/test').Page>, label: string) {
    const page = await asRole('ADMIN');
    const orders = new OrdersPage(page);
    await orders.goto();
    const customer = tag(label);
    await orders.place({ customer, table: TABLE, items: [{ food: FOOD_A }] });
    return { page, orders, customer };
  }

  test('Pending, Preparing, Ready, Billed, Completed, one step at a time', async ({ asRole }) => {
    const { page, orders, customer } = await placed(asRole, 'cust-life');
    const card = orders.card(customer);
    await expect(card).toContainText('Pending');
    await expect(card.getByRole('button', { name: /^(Start Preparing|Mark Ready|Generate Bill|Complete Order)$/ })).toHaveCount(1);

    await orders.action(customer, 'Start Preparing').click();
    await expect(card).toContainText('Preparing');
    await expect(orders.action(customer, 'Mark Ready')).toBeVisible();
    await expect(orders.cancelButton(customer)).toHaveCount(0);

    await orders.action(customer, 'Mark Ready').click();
    await expect(card).toContainText('Ready');
    await page.reload({ waitUntil: 'networkidle' }); // the server kept it
    await expect(card).toContainText('Ready');

    await orders.action(customer, 'Generate Bill').click();
    await expect(card).toContainText('Billed');
    await orders.chip('Billed').click();
    await expect(card).toBeVisible();
    // no way back: the only control left is the forward one
    await expect(card.getByRole('button', { name: /^(Start Preparing|Mark Ready|Generate Bill)$/ })).toHaveCount(0);

    await orders.action(customer, 'Complete Order').click();
    await expect(card).toHaveCount(0);
    await orders.chip('All').click();
    await expect(card).toHaveCount(0);
  });

  test('status buttons advance the order only once per click', async ({ asRole }) => {
    const { orders, customer } = await placed(asRole, 'cust-once');
    await orders.action(customer, 'Start Preparing').dblclick();
    // a double click must not skip Preparing and mark it Ready
    await expect(orders.card(customer)).toContainText('Preparing');
    await expect(orders.action(customer, 'Mark Ready')).toBeVisible();
    await expect(orders.action(customer, 'Generate Bill')).toHaveCount(0);
  });

  test('cancel asks first; keep leaves it, confirm removes it from the active list', async ({ asRole }) => {
    const { page, orders, customer } = await placed(asRole, 'cust-cancel');
    page.once('dialog', (d) => { expect(d.message()).toContain('cancel Order'); void d.dismiss(); });
    await orders.cancelButton(customer).click();
    await expect(orders.card(customer)).toContainText('Pending');
    page.once('dialog', (d) => void d.accept());
    await orders.cancelButton(customer).click();
    await expect(page.getByText(/Order #\d+ cancelled/)).toBeVisible();
    await expect(orders.card(customer)).toHaveCount(0);
    await page.reload({ waitUntil: 'networkidle' });
    await expect(orders.card(customer)).toHaveCount(0);
  });

  test('a cancelled order can still be found under the Cancelled filter', async ({ asRole }) => {
    // F6.6-2: cancelled (and completed) orders are dropped from the active list at once, so the
    // "Cancelled" chip and legend entry can never show anything, although PRD FR-ORD-1 lists Cancelled.
    test.fail(true, 'F6.6-2: cancelled orders vanish; the Cancelled filter is always empty');
    const { page, orders, customer } = await placed(asRole, 'cust-cancel2');
    page.once('dialog', (d) => void d.accept());
    await orders.cancelButton(customer).click();
    await orders.chip('Cancelled').click();
    await expect(orders.card(customer)).toBeVisible({ timeout: 5000 });
  });

  test('a tab with stale data cannot revive a cancelled order', async ({ asRole }) => {
    // F6.6-1: PATCH /orders/{id}/status accepts any status (no transition rules), so a stale
    // "Start Preparing" click turns a cancelled order back into a live one.
    test.fail(true, 'F6.6-1: server accepts Cancelled -> Preparing');
    const { page, orders, customer } = await placed(asRole, 'cust-revive');
    const stale = await asRole('MANAGER');
    const staleOrders = new OrdersPage(stale);
    await staleOrders.goto();
    await expect(staleOrders.card(customer)).toBeVisible();
    await freezeOrderList(stale);
    await expect(staleOrders.card(customer)).toContainText('Pending');

    page.once('dialog', (d) => void d.accept());
    await orders.cancelButton(customer).click();
    await expect(orders.card(customer)).toHaveCount(0);

    const answered = stale.waitForResponse((r) => r.request().method() === 'PATCH' && /\/orders\/\d+\/status$/.test(r.url()));
    await staleOrders.action(customer, 'Start Preparing').click();
    await answered;

    await orders.goto();
    await expect(orders.card(customer), 'the cancelled order must stay cancelled').toHaveCount(0);
  });

  test('two users starting the same order at once leave one consistent Preparing order', async ({ asRole, consoleGuard }) => {
    const { page, orders, customer } = await placed(asRole, 'cust-race');
    const other = await asRole('MANAGER');
    const otherOrders = new OrdersPage(other);
    await otherOrders.goto();
    await expect(otherOrders.card(customer)).toBeVisible();
    await freezeOrderList(other);
    await freezeOrderList(page);
    await expect(orders.card(customer)).toContainText('Pending');
    await expect(otherOrders.card(customer)).toContainText('Pending');

    await Promise.all([orders.action(customer, 'Start Preparing').click(), otherOrders.action(customer, 'Start Preparing').click()]);
    await expect(orders.card(customer)).toContainText('Preparing');
    await expect(otherOrders.card(customer)).toContainText('Preparing');
    await expect(page.getByText('Failed to update order status')).toHaveCount(0);
    await expect(other.getByText('Failed to update order status')).toHaveCount(0);

    await orders.goto();
    await expect(orders.card(customer)).toHaveCount(1);
    await expect(orders.card(customer)).toContainText('Preparing');
    forgetExpected4xx(consoleGuard);
  });

  test('kitchen staff can start and finish an order', async ({ asRole }) => {
    const admin = await asRole('ADMIN');
    const orders = new OrdersPage(admin);
    await orders.goto();
    const staff = await asRole('STAFF');
    const kds = new KdsPage(staff);
    await kds.goto();
    const note = tag('staff-note');
    await orders.place({ customer: tag('cust-staff'), table: TABLE, items: [{ food: FOOD_A }], notes: note });

    await expect(kds.ticket(note)).toBeVisible({ timeout: 20_000 });
    await kds.startCooking(note).click();
    await expect(kds.column('Preparing').locator(kds.ticket(note))).toBeVisible();
    await kds.markReady(note).click();
    await expect(kds.column('Ready').locator(kds.ticket(note))).toBeVisible();
    await staff.reload({ waitUntil: 'networkidle' }); // kept on the server
    await expect(kds.column('Ready').locator(kds.ticket(note))).toBeVisible();
  });

  test('staff are not shown the real prices or totals', async ({ asRole }) => {
    const { customer } = await placed(asRole, 'cust-fin');
    const staff = await asRole('STAFF');
    const staffOrders = new OrdersPage(staff);
    await staffOrders.goto();
    await expect(staffOrders.card(customer)).toBeVisible();
    await expect(staffOrders.card(customer)).not.toContainText(/₹\s?120/);
  });

  test('staff cards do not print money at all', async ({ asRole }) => {
    // F6.6-3: the server blanks the amounts for STAFF to 0, and the card prints them anyway:
    // "₹0" per item and "Total ₹0", which reads like a free order.
    test.fail(true, 'F6.6-3: STAFF order cards show ₹0 prices and total instead of hiding them');
    const { customer } = await placed(asRole, 'cust-fin2');
    const staff = await asRole('STAFF');
    const staffOrders = new OrdersPage(staff);
    await staffOrders.goto();
    await expect(staffOrders.card(customer)).toBeVisible();
    await expect(staffOrders.card(customer)).not.toContainText('₹');
  });
});
