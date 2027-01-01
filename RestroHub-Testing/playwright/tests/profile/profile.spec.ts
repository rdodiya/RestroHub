import { expect, forgetExpected4xx } from '../../src/support/fixtures';
import { ProfilePage } from '../../src/pages/ProfilePage';
import { BranchesPage } from '../../src/pages/BranchesPage';
import { TablesPage } from '../../src/pages/TablesPage';
import { DashboardPage } from '../../src/pages/DashboardPage';
import { seedOrder } from '../../src/support/db';
import { tag, ensureCatalog, tenantInfo, FOOD_A } from '../orders/shared';
import { test, createUser } from './shared';
import type { Page } from '@playwright/test';

// @sensitive: the disposable user signs in with a typed password in beforeAll
test.use({ trace: 'off', video: 'off' });

const WHO = 'profuser';

// Flow 6.2, Personal Information. Edits go to a disposable account, never a bootstrap user.
test.describe('profile edit @p0 @flow-6.2', () => {
  test.describe.configure({ mode: 'serial' });
  test.beforeAll(async ({ browser }, testInfo) => {
    testInfo.setTimeout(240_000);
    await createUser(browser, tenantInfo(), WHO);
  });

  async function open(asUser: (w: string) => Promise<Page>) {
    const page = await asUser(WHO);
    const profile = new ProfilePage(page);
    await profile.goto();
    return { page, profile };
  }

  test('name and phone are saved, shown at once and still there after a refresh @smoke', async ({ asUser }) => {
    const { page, profile } = await open(asUser);
    await profile.fillAndSave({ first: 'Asha', last: 'Verma Tester', phone: '+91 98765-43210' });
    await expect(profile.toast('Personal details updated successfully!')).toBeVisible();
    await expect(profile.view('First Name')).toHaveText('Asha');
    await expect(profile.view('Last Name')).toHaveText('Verma Tester');
    await expect(profile.view('Phone')).toHaveText('+91 98765-43210');
    await page.reload({ waitUntil: 'networkidle' });
    await expect(profile.view('First Name')).toHaveText('Asha');
    await expect(profile.view('Last Name')).toHaveText('Verma Tester');
    await expect(profile.view('Phone')).toHaveText('+91 98765-43210');
  });

  test('cancel throws the typed changes away', async ({ asUser }) => {
    const { page, profile } = await open(asUser);
    await profile.startEdit();
    await profile.firstName().fill('Discarded');
    await profile.phone().fill('1112223334');
    await profile.cancel().click();
    await expect(profile.view('First Name')).toHaveText('Asha');
    await expect(profile.view('Phone')).toHaveText('+91 98765-43210');
    await profile.startEdit(); // the form is reset too, not only the view
    await expect(profile.firstName()).toHaveValue('Asha');
    await expect(profile.phone()).toHaveValue('+91 98765-43210');
    await page.reload({ waitUntil: 'networkidle' });
    await expect(profile.view('First Name')).toHaveText('Asha');
  });

  test('a blank first name or phone is refused under the field', async ({ asUser }) => {
    const { profile } = await open(asUser);
    await profile.startEdit();
    await profile.firstName().fill('   ');
    await profile.phone().fill('   ');
    await profile.save().click();
    await expect(profile.card().getByText('First name is required')).toBeVisible();
    await expect(profile.card().getByText('Phone number is required')).toBeVisible();
    await expect(profile.firstName()).toHaveAttribute('aria-invalid', 'true');
  });

  test('an empty required field is stopped by the browser before any request', async ({ asUser }) => {
    const { page, profile } = await open(asUser);
    const calls: string[] = [];
    page.on('request', (r) => r.method() === 'PUT' && /\/users\/profile|\/users\/me|profile/.test(r.url()) && calls.push(r.url()));
    await profile.startEdit();
    await profile.firstName().fill('');
    await profile.save().click();
    await expect(profile.firstName()).toHaveJSProperty('validity.valueMissing', true);
    await expect(profile.firstName()).toBeVisible();
    expect(calls).toEqual([]);
  });

  for (const [phone, why] of [['abc', 'letters'], ['12345', 'too short'], ['1234567890123456', 'too long'], ['98765 (43210)', 'brackets']] as const) {
    test(`phone "${phone}" (${why}) is refused`, async ({ asUser }) => {
      const { profile } = await open(asUser);
      await profile.startEdit();
      await profile.phone().fill(phone);
      await profile.save().click();
      await expect(profile.card().getByText('Enter a valid phone number')).toBeVisible();
    });
  }

  test('script text in the name is shown as text and never runs', async ({ asUser }) => {
    const { page, profile } = await open(asUser);
    let ran = false;
    page.on('dialog', (d) => { ran = true; d.dismiss(); });
    await profile.fillAndSave({ first: '<img/src=x/onerror=alert(1)>', last: 'Tester' });
    await expect(profile.toast('Personal details updated successfully!')).toBeVisible();
    await expect(profile.view('First Name')).toHaveText('<img/src=x/onerror=alert(1)>');
    await page.reload({ waitUntil: 'networkidle' });
    await expect(profile.view('First Name')).toHaveText('<img/src=x/onerror=alert(1)>');
    expect(ran).toBe(false);
    await profile.fillAndSave({ first: 'Asha', last: 'Verma Tester' }); // back to normal for the next tests
    await expect(profile.view('First Name')).toHaveText('Asha');
  });

  test('a 300 character name does not break the page', async ({ asUser, consoleGuard }) => {
    const { page, profile } = await open(asUser);
    await profile.fillAndSave({ first: 'W'.repeat(300) });
    const outcome = profile.toast(/updated successfully|Failed to update/);
    await expect(outcome).toBeVisible();
    await page.reload({ waitUntil: 'networkidle' });
    await expect(profile.card()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, 'long name must not widen the page').toBeLessThanOrEqual(0);
    forgetExpected4xx(consoleGuard);
    consoleGuard.length = 0; // a refused save logs "Failed to update profile"
    // restore
    if (await profile.view('First Name').innerText() !== 'Asha') await profile.fillAndSave({ first: 'Asha' });
  });

  test('accented Latin names are kept as typed', async ({ asUser }) => {
    const { page, profile } = await open(asUser);
    await profile.fillAndSave({ first: 'Zo\u00eb', last: '\u00d1and\u00fa' });
    await expect(profile.toast('Personal details updated successfully!')).toBeVisible();
    await page.reload({ waitUntil: 'networkidle' });
    await expect(profile.view('First Name')).toHaveText('Zo\u00eb');
    await expect(profile.view('Last Name')).toHaveText('\u00d1and\u00fa');
  });

  test('non-Latin names are kept as typed @expected-fail', async ({ asUser }) => {
    // F6.2-3 (same cause as F6.5-4): on SQL Server the name column is varchar, so Chinese text is stored as "??".
    test.fail(true, 'F6.2-3: non-Latin characters in the profile name are stored as "?" on SQL Server');
    const { page, profile } = await open(asUser);
    await profile.fillAndSave({ first: 'Asha', last: '\u674e\u96f7' });
    await expect(profile.toast('Personal details updated successfully!')).toBeVisible();
    await page.reload({ waitUntil: 'networkidle' });
    await expect(profile.view('Last Name')).toHaveText('\u674e\u96f7', { timeout: 3000 });
  });
});

// Overview card: numbers come from the dashboard stats of the selected branch.
test.describe('profile overview @p1 @flow-6.2', () => {
  test.beforeAll(async ({ browser, baseURL }) => {
    await ensureCatalog(browser, baseURL, tenantInfo());
  });

  test('Overview matches the dashboard for the selected branch and follows a branch change', async ({ asRole }) => {
    test.setTimeout(90_000);
    const page = await asRole('ADMIN');
    const branches = new BranchesPage(page);
    const withOrders = await branches.create(tag('prof-ov-a'));
    const empty = await branches.create(tag('prof-ov-b'));
    await new TablesPage(page).add(withOrders, 5);
    for (let i = 0; i < 2; i++) seedOrder({ branchId: withOrders, tableNumber: 5, foodName: FOOD_A, customer: tag(`prof-ov-o${i}`), minutesAgo: 1 });

    const dash = new DashboardPage(page);
    await dash.goto();
    const select = page.getByRole('banner').getByRole('combobox');
    await select.selectOption(String(withOrders));
    await expect(dash.value("Today's Orders")).toHaveText('2');
    const dashboard = { orders: await dash.value("Today's Orders").innerText(), pending: await dash.value('Pending').innerText(), tables: await dash.value('Active Tables').innerText() };

    const profile = new ProfilePage(page);
    await profile.goto(); // the branch choice is kept in localStorage
    await expect(profile.overview("Today's Orders")).toHaveText(dashboard.orders);
    await expect(profile.overview('Pending')).toHaveText(dashboard.pending);
    await expect(profile.overview('Active Tables')).toHaveText(dashboard.tables);

    await select.selectOption(String(empty));
    await expect(profile.overview("Today's Orders")).toHaveText('0');
    await expect(profile.overview('Pending')).toHaveText('0');
    await expect(profile.overview('Active Tables')).toHaveText('0');
    await select.selectOption(String(withOrders));
    await expect(profile.overview("Today's Orders")).toHaveText('2');
  });

  test('Overview shows the number of branches of the restaurant', async ({ asRole }) => {
    const page = await asRole('ADMIN');
    const profile = new ProfilePage(page);
    const branches = new BranchesPage(page);
    // Overview counts active branches; the Branches page also lists soft-deleted ones, and other
    // specs create and delete branches meanwhile, so wait for one moment when both agree.
    await expect.poll(async () => {
      await profile.goto();
      const n = Number(await profile.overview('Branches').innerText());
      await branches.goto();
      await expect(page.getByRole('heading', { level: 4 }).first()).toBeVisible();
      return n - (await branches.activeCards(/./).count());
    }, { timeout: 60_000 }).toBe(0);
  });
});
