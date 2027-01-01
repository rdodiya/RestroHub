import { test, expect } from '../../src/support/fixtures';
import { OrdersPage } from '../../src/pages/OrdersPage';
import { KdsPage } from '../../src/pages/KdsPage';
import { seedOrder } from '../../src/support/db';
import { tag, ensureCatalog, tenantInfo, FOOD_A, TABLE } from './shared';

// Flow 6.6, kitchen display: columns, ticket ages, stale tickets.
const STALE_TABLE = 42;

test.describe('kitchen display @p0 @flow-6.6', () => {
  test.beforeAll(async ({ browser, baseURL }) => {
    await ensureCatalog(browser, baseURL, tenantInfo());
  });

  test('a new order is a Pending ticket with a sane age, then moves across the columns @smoke', async ({ asRole }) => {
    const admin = await asRole('ADMIN');
    const orders = new OrdersPage(admin);
    await orders.goto();
    const note = tag('kds-note');
    await orders.place({ customer: tag('cust-kds'), table: TABLE, items: [{ food: FOOD_A, qty: 2 }], notes: note });

    const kds = new KdsPage(await asRole('ADMIN'));
    await kds.goto();
    const pending = kds.column('Pending').locator(kds.ticket(note));
    await expect(pending).toBeVisible();
    await expect(pending).toContainText(`Table ${TABLE}`);
    await expect(pending).toContainText(`2x`);
    await expect(pending).toContainText(`Order Note: ${note}`);
    // age = now - created_at: 0..2 minutes (a time zone mix-up would show hours or a negative number)
    const age = Number((await kds.age(note).innerText()).replace('m', ''));
    expect(age).toBeGreaterThanOrEqual(0);
    expect(age).toBeLessThanOrEqual(2);

    await kds.startCooking(note).click();
    await expect(kds.column('Preparing').locator(kds.ticket(note))).toBeVisible();
    await expect(kds.column('Pending').locator(kds.ticket(note))).toHaveCount(0);
    await kds.markReady(note).click();
    await expect(kds.column('Ready').locator(kds.ticket(note))).toBeVisible();
    await expect(kds.ticket(note).getByRole('button')).toHaveCount(0); // nothing further for the kitchen to do
  });

  test('the column counts match the tickets in each column', async ({ asRole }) => {
    const kds = new KdsPage(await asRole('ADMIN'));
    await kds.goto();
    for (const name of ['Pending', 'Preparing', 'Ready'] as const) {
      const col = kds.column(name);
      const count = Number((await col.locator('span.rounded-full').first().innerText()).trim());
      await expect(col.locator('div.rounded-xl.border-2')).toHaveCount(count);
    }
  });

  test('a ticket left from days ago shows an age a person can read', async ({ asRole }) => {
    // F6.6-6: the age badge is raw minutes with no cap or unit change ("17910m" for a ticket from
    // 12 days ago), and nothing ever removes such tickets from the board.
    test.fail(true, 'F6.6-6: KDS shows raw minutes such as 17910m for stale tickets');
    seedOrder({ branchId: tenantInfo().branchId, tableNumber: STALE_TABLE, foodName: FOOD_A, customer: tag('cust-stale'), minutesAgo: 17910 });
    const kds = new KdsPage(await asRole('ADMIN'));
    await kds.goto();
    const stale = kds.ticket(`Table ${STALE_TABLE}`);
    await expect(stale).toBeVisible();
    const badge = (await stale.locator('span').filter({ hasText: /\d+\s?[mhd]$/ }).first().innerText()).trim();
    expect(badge, 'age badge').not.toMatch(/^\d{4,}m$/);
  });
});
