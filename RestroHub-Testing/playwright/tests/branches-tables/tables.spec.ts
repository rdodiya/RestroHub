import { test, expect, forgetExpected4xx } from '../../src/support/fixtures';
import { BranchesPage } from '../../src/pages/BranchesPage';
import { TablesPage } from '../../src/pages/TablesPage';
import { OrdersPage } from '../../src/pages/OrdersPage';
import { tag, ensureCatalog, tenantInfo, FOOD_A } from '../orders/shared';
import { openPage, reloadPage } from '../../src/support/settle';
import type { Page } from '@playwright/test';

// Flow 6.4, tables and QR codes (/admin/store/branches/:id/tables). Each test makes its own branch
// so table numbers never collide with other tests or the orders catalog on the default branch.
test.describe('tables @p0 @flow-6.4', () => {
  test.beforeEach(() => test.setTimeout(90_000)); // creating branches and tables is slow when workers share the API
  // The header selector only lists the first 10 branches (F6.4-6), so each test removes the
  // branches it made (this file's prefix only; files run in parallel on the same tenant).
  test.afterEach(async ({ asRole }) => {
    test.setTimeout(240_000);
    await new BranchesPage(await asRole('ADMIN')).deleteAll(new RegExp(`autotest-${process.env.RH_RUN_ID}-tb-`));
  });

  async function fresh(asRole: (r: 'ADMIN') => Promise<Page>, label: string) {
    const page = await asRole('ADMIN');
    const branchId = await new BranchesPage(page).create(tag(label));
    const t = new TablesPage(page);
    await t.goto(branchId);
    return { page, t, branchId };
  }
  const posts = (page: Page) => {
    const calls: string[] = [];
    page.on('request', (r) => ['POST', 'PUT'].includes(r.method()) && /\/tables/.test(r.url()) && calls.push(r.url()));
    return calls;
  };

  test('owner adds a table and sees it with its seats @smoke', async ({ asRole }) => {
    const { page, t, branchId } = await fresh(asRole, 'tb-add');
    await t.add(branchId, 3);
    await expect(t.cardBox(3)).toContainText('4 seats');
    await expect(t.cardBox(3)).toContainText('available');
    await reloadPage(page);
    await expect(t.card(3)).toBeVisible();
  });

  test('editing capacity and status is saved and survives a refresh', async ({ asRole }) => {
    const { page, t, branchId } = await fresh(asRole, 'tb-edit');
    await t.add(branchId, 4);
    await t.openEdit(4);
    await t.capacityInput().fill('10');
    await t.dialog().getByRole('combobox').selectOption('reserved');
    await t.submitButton().click();
    await expect(t.dialog()).toHaveCount(0);
    await expect(t.cardBox(4)).toContainText('10 seats');
    await expect(t.cardBox(4)).toContainText('reserved');
    await reloadPage(page);
    await expect(t.cardBox(4)).toContainText('10 seats');
    await expect(t.cardBox(4)).toContainText('reserved');
  });

  test('switching a table to inactive removes its QR button', async ({ asRole }) => {
    const { t, branchId } = await fresh(asRole, 'tb-inactive');
    await t.add(branchId, 6);
    await expect(t.cardBox(6).getByTitle('View QR')).toBeVisible();
    await t.openEdit(6);
    await t.dialog().getByText('Active table').click();
    await t.submitButton().click();
    await expect(t.dialog()).toHaveCount(0);
    await expect(t.cardBox(6)).toContainText('inactive');
    await expect(t.cardBox(6).getByTitle('View QR')).toHaveCount(0);
  });

  test('delete asks first; keeping leaves the table, confirming removes it', async ({ asRole }) => {
    const { page, t, branchId } = await fresh(asRole, 'tb-delete');
    await t.add(branchId, 7);
    page.once('dialog', (d) => d.dismiss());
    await t.cardBox(7).getByTitle('Delete').click();
    await expect(t.card(7)).toBeVisible();
    await t.remove(7);
    await reloadPage(page);
    await expect(t.card(7)).toHaveCount(0);
    await expect(page.getByText('No tables yet')).toBeVisible();
  });

  test('a second table with the same number is refused with a message', async ({ asRole, consoleGuard }) => {
    const { t, branchId } = await fresh(asRole, 'tb-dup');
    await t.add(branchId, 8);
    await t.openAdd();
    await t.fillAndSubmit('8', '2');
    await expect(t.dialog().locator('form')).toBeVisible();
    await expect(t.dialog().locator('div.text-red-600')).toBeVisible();
    await t.dialog().getByRole('button', { name: 'Cancel' }).click();
    await expect(t.card(8)).toHaveCount(1);
    forgetExpected4xx(consoleGuard);
    consoleGuard.length = 0; // the refused save logs "Failed:" from the form
  });

  test('table number 0 is refused because 0 is the counter QR @expected-fail', async ({ asRole, consoleGuard }) => {
    // F6.4-3: the form only checks "not empty", so 0 is posted. PRD FR-STORE-4 reserves
    // table_number = 0 for the Counter QR, so a real table 0 collides with it.
    test.fail(true, 'F6.4-3: table number 0 can be created although 0 is reserved for the counter QR');
    const { t } = await fresh(asRole, 'tb-zero');
    await t.openAdd();
    await t.fillAndSubmit('0', '4');
    await expect(t.dialog().getByText(/valid|reserved|greater/i)).toBeVisible({ timeout: 3000 });
    consoleGuard.length = 0;
  });

  for (const [field, num, cap, why] of [
    ['number', '-3', '4', 'negative table number'],
    ['number', '2.5', '4', 'decimal table number'],
    ['capacity', '5', '-2', 'negative capacity'],
    ['capacity', '5', '0', 'zero capacity'],
    ['capacity', '5', '2.5', 'decimal capacity'],
  ] as const) {
    test(`${why} is stopped by the browser and nothing is sent`, async ({ asRole }) => {
      const { page, t } = await fresh(asRole, `tb-bad-${field}-${why.split(' ')[0]}`);
      const calls = posts(page);
      await t.openAdd();
      await t.fillAndSubmit(num, cap);
      await expect(t.dialog().locator('form')).toBeVisible();
      await expect(field === 'number' ? t.numberInput() : t.capacityInput()).toHaveJSProperty('validity.valid', false);
      expect(calls).toEqual([]);
    });
  }

  test('empty fields are refused under each field', async ({ asRole }) => {
    const { t } = await fresh(asRole, 'tb-empty');
    await t.openAdd();
    await t.submitButton().click();
    await expect(t.dialog().getByText('Table number is required')).toBeVisible();
    await expect(t.dialog().getByText('Seating capacity is required')).toBeVisible();
  });

  test('an absurdly large table number gets a message, not a crash', async ({ asRole, consoleGuard }) => {
    const { page, t } = await fresh(asRole, 'tb-huge');
    await t.openAdd();
    await t.fillAndSubmit('99999999999999', '4');
    await expect(t.dialog().locator('div.text-red-600').or(t.card(99999999999999))).toBeVisible();
    await expect(page.locator('main')).not.toContainText(/NaN|undefined|Exception/);
    forgetExpected4xx(consoleGuard);
    consoleGuard.length = 0;
  });

  test.fixme('add several tables in one go (no UI; covered by Track B API tests)', async () => {
    // The page adds one table per submit; there is no bulk or range control.
  });

  test('the QR dialog shows the table link and downloads a PNG named after the table @smoke', async ({ asRole }) => {
    const { page, t, branchId } = await fresh(asRole, 'tb-qr');
    const id = await t.add(branchId, 5);
    await t.card(5).click();
    const dialog = t.dialog();
    await expect(dialog.getByRole('heading', { name: 'Table 5 - QR Code' })).toBeVisible();
    await expect(dialog.locator('svg#qr-code-svg')).toBeVisible();
    const url = await dialog.locator('p.truncate').filter({ hasText: '/Restrohub/' }).innerText();
    expect(url).toContain(`/${branchId}?`);
    expect(url).toContain(`tableId=${id}`);
    expect(url).toContain('table=5');
    const download = page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'Download PNG' }).click();
    expect((await download).suggestedFilename()).toBe('table-5-qr.png');
    await expect(t.toast('Table 5 QR downloaded')).toBeVisible();
  });

  test('Counter QR points at table 0 and downloads counter-qr.png', async ({ asRole }) => {
    const { page, t, branchId } = await fresh(asRole, 'tb-counter');
    await page.getByRole('button', { name: 'Counter QR' }).click();
    const dialog = t.dialog();
    await expect(dialog.getByRole('heading', { name: 'Counter - QR Code' })).toBeVisible();
    const url = await dialog.locator('p.truncate').filter({ hasText: '/Restrohub/' }).innerText();
    expect(url).toContain(`/${branchId}?`);
    expect(url).toContain('tableNumber=0');
    const download = page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'Download PNG' }).click();
    expect((await download).suggestedFilename()).toBe('counter-qr.png');
  });

  test('the Download QRs button downloads the codes @expected-fail', async ({ asRole }) => {
    // F6.4-4: the header button only shows "Downloading all QR codes is not available yet".
    test.fail(true, 'F6.4-4: "Download QRs" is a visible control that does nothing but show a notice');
    const { page, t, branchId } = await fresh(asRole, 'tb-dlall');
    await t.add(branchId, 2);
    const download = page.waitForEvent('download', { timeout: 3000 });
    await page.getByRole('button', { name: /QRs$/ }).click();
    await download;
  });

  test('deleting a table that has an open order', async ({ asRole, browser, baseURL }) => {
    test.setTimeout(180_000);
    // The order form posts to the owner's default branch, so this uses a table there.
    const info = tenantInfo();
    await ensureCatalog(browser, baseURL, info);
    const page = await asRole('ADMIN');
    const t = new TablesPage(page);
    const TABLE = 61;
    await t.add(info.branchId, TABLE);
    const orders = new OrdersPage(page);
    await orders.goto();
    const customer = tag('tb-open-order');
    await orders.openCreate();
    await orders.addToCart(FOOD_A);
    await orders.fill({ table: TABLE, customer });
    await orders.placeButton().click();
    await expect(orders.created()).toBeVisible({ timeout: 20_000 });
    await expect(orders.card(customer)).toBeVisible({ timeout: 20_000 });
    await t.goto(info.branchId);
    page.once('dialog', (d) => d.accept());
    await t.cardBox(TABLE).getByTitle('Delete').click();
    // the order must stay visible to the kitchen whatever happens to the table
    await orders.goto();
    await expect(orders.card(customer)).toHaveCount(1);
    await expect(orders.card(customer)).toContainText('Pending');
    await expect(page.locator('main')).not.toContainText(/NaN|undefined|Exception/);
  });

  test.fixme('free plan caps on tables show an upgrade message (no limit exists in the product; covered by Track B API tests if added)', async () => {
    // No table cap exists in the code (no plan feature, no server check). Listed as a gap.
  });
});
