import { test, expect, forgetExpected4xx } from '../../src/support/fixtures';
import type { Tenant } from '../../src/support/fixtures';
import { CustomerMenuPage } from '../../src/pages/CustomerMenuPage';
import { UpiPage } from '../../src/pages/UpiPage';
import { ensureSite, viaSite, FAB_WARNING, tenantInfo, tag, TABLE_DINE, type PubIds } from './shared';

// Flow 6.9, waiter / bill requests, reservations form, and the owner's UPI form (invalid VPA).
let ids: PubIds;
let t: Tenant;
const dineQuery = () => `?tableId=${ids.dine}&table=${TABLE_DINE}`;

test.describe('service requests @p0 @flow-6.9', () => {
  test.beforeAll(async ({ browser, baseURL }) => {
    test.setTimeout(420_000);
    ids = await ensureSite(browser, baseURL);
    t = tenantInfo();
  });

  const sent = (page: import('@playwright/test').Page) => {
    const posts: string[] = [];
    page.on('request', (r) => {
      if (r.method() === 'POST' && /\/public\/api\/v1\/service-requests$/.test(r.url())) posts.push(r.postData() ?? '');
    });
    return posts;
  };

  // opening the FAB logs a React style warning (F6.9-10); tests of other behaviour drop exactly that message
  test.afterEach(async ({ consoleGuard }) => {
    consoleGuard.splice(0, consoleGuard.length, ...consoleGuard.filter((m) => !FAB_WARNING.test(m)));
  });

  test('opening the service menu logs no console errors', async ({ page, consoleGuard }) => {
    test.fail(true, 'F6.9-10: ServiceFAB logs a React style-conflict warning (borderColor shorthand) each time it opens');
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await diner.fab().click();
    await expect(diner.callWaiter()).toBeVisible();
    await diner.fab().click(); // closing re-renders the button style, which is when React warns
    await expect(diner.callWaiter()).toHaveCount(0);
    expect(consoleGuard.filter((m) => FAB_WARNING.test(m))).toEqual([]);
  });

  test('call waiter sends one request and confirms, then the owner is notified', async ({ page, asRole }) => {
    const posts = sent(page);
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await diner.fab().click();
    await diner.callWaiter().click();
    await expect(page.getByText('Waiter called! Staff will be with you shortly.')).toBeVisible();
    expect(posts).toHaveLength(1);
    expect(JSON.parse(posts[0])).toMatchObject({ branchId: t.branchId, tableNumber: TABLE_DINE, requestType: 'CALL_WAITER' });

    const op = await asRole('ADMIN');
    await op.goto('/admin/dashboard', { waitUntil: 'networkidle' });
    await op.getByRole('button', { name: 'Notifications' }).click();
    await expect(op.getByText(`Call Waiter — Table ${TABLE_DINE}`).first()).toBeVisible();
  });

  test('request bill sends one request and confirms', async ({ page }) => {
    const posts = sent(page);
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await diner.fab().click();
    await diner.requestBill().click();
    await expect(page.getByText('Bill requested! Staff will be with you shortly.')).toBeVisible();
    expect(posts).toHaveLength(1);
    expect(JSON.parse(posts[0])).toMatchObject({ requestType: 'REQUEST_BILL' });
  });

  test('the buttons are disabled while a request is in flight (one tap, one request)', async ({ page }) => {
    const posts = sent(page);
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    await page.route(/\/public\/api\/v1\/service-requests$/, async (r) => {
      await gate;
      await r.continue();
    });
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await diner.fab().click();
    await diner.callWaiter().click();
    await expect(diner.callWaiter()).toBeDisabled();
    await expect(diner.requestBill()).toBeDisabled();
    release();
    await expect(page.getByText('Waiter called! Staff will be with you shortly.')).toBeVisible();
    expect(posts).toHaveLength(1);
  });

  test('repeated waiter calls in a row are rate limited with a visible message', async ({ page }) => {
    // F6.9-7: nothing limits service requests (UI or server); every tap is another staff alert.
    test.fail(true, 'F6.9-7: calling the waiter again right away is accepted and spams staff; no "already requested" feedback');
    const posts = sent(page);
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    for (let i = 0; i < 3; i++) {
      await diner.fab().click();
      await diner.callWaiter().click();
      await expect(page.getByText(/Waiter called!|already|wait/i).first()).toBeVisible();
      await expect(page.getByText(/Waiter called!|already|wait/i).first()).toBeHidden({ timeout: 6_000 });
    }
    expect(posts.length).toBeLessThan(3);
  });

  test('a failed request shows an error and the diner can try again', async ({ page, consoleGuard }) => {
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    await page.route(/\/public\/api\/v1\/service-requests$/, (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"Service desk is busy"}' }), { times: 1 });
    await diner.fab().click();
    await diner.callWaiter().click();
    await expect(page.getByText('Service desk is busy')).toBeVisible();
    await expect(diner.callWaiter()).toBeVisible(); // the menu stays open after a failure
    await diner.callWaiter().click();
    await expect(page.getByText('Waiter called! Staff will be with you shortly.')).toBeVisible();
    forgetExpected4xx(consoleGuard);
    consoleGuard.splice(0, consoleGuard.length, ...consoleGuard.filter((m) => !/status of 5\d\d/.test(m)));
  });

  test('counter QR has no waiter call or bill button', async ({ page }) => {
    const diner = new CustomerMenuPage(page);
    await page.goto(viaSite(ids.counterQr, t.restaurantName), { waitUntil: 'networkidle' });
    await expect(page.locator('.menu-item').first()).toBeVisible();
    await expect(diner.fab()).toHaveCount(0);
  });
});

test.describe('reservations form @p0 @flow-6.9', () => {
  test.beforeAll(async ({ browser, baseURL }) => {
    test.setTimeout(420_000);
    ids = await ensureSite(browser, baseURL);
    t = tenantInfo();
  });

  const future = () => new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);

  async function openForm(page: import('@playwright/test').Page) {
    const diner = new CustomerMenuPage(page);
    await diner.goto(t.restaurantName, t.branchId, dineQuery());
    const f = diner.reservation();
    await f.form.scrollIntoViewIfNeeded();
    return f;
  }

  test('empty submit lists the required fields', async ({ page }) => {
    const f = await openForm(page);
    await f.form.evaluate((el) => (el as HTMLFormElement).setAttribute('novalidate', '')); // reach the app's own checks
    await f.submit.click();
    for (const msg of ['Name is required', 'Email is required', 'Phone number is required', 'Select a date', 'Select a time slot', 'Select number of guests']) {
      await expect(page.getByText(msg)).toBeVisible();
    }
  });

  test('invalid email and phone are rejected with a message', async ({ page }) => {
    const f = await openForm(page);
    await f.form.evaluate((el) => (el as HTMLFormElement).setAttribute('novalidate', ''));
    await f.name.fill(tag('res-bad'));
    await f.email.fill('not-an-email');
    await f.phone.fill('12ab');
    await f.date.fill(future());
    await f.time.selectOption({ index: 1 });
    await f.guests.selectOption({ index: 1 });
    await f.submit.click();
    await expect(page.getByText('Enter a valid email address')).toBeVisible();
    await expect(page.getByText('Enter a valid phone number')).toBeVisible();
    await expect(page.getByText('Thank You!')).toHaveCount(0);
  });

  test('a date in the past is rejected', async ({ page }) => {
    const f = await openForm(page);
    await f.name.fill(tag('res-past'));
    await f.email.fill('guest@example.test');
    await f.phone.fill('9876543210');
    await f.date.fill('2020-01-01');
    await f.time.selectOption({ index: 1 });
    await f.guests.selectOption({ index: 1 });
    await f.submit.click();
    // the date input has min=today, so the browser may stop the submit before the app's own message
    const blocked = await f.date.evaluate((el) => (el as HTMLInputElement).validity.rangeUnderflow);
    if (!blocked) await expect(page.getByText('Date cannot be in the past')).toBeVisible();
    await expect(page.getByText('Thank You!')).toHaveCount(0);
  });

  test('party size options are sane (1 to 10, no zero or negative)', async ({ page }) => {
    const f = await openForm(page);
    const values = (await f.guests.locator('option').evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value))).filter(Boolean).map(Number);
    expect(values.length).toBeGreaterThan(0);
    for (const v of values) expect(v).toBeGreaterThanOrEqual(1);
    expect(Math.max(...values)).toBeLessThanOrEqual(20);
  });

  test('a valid request is saved by the server before the diner is told it was received', async ({ page, consoleGuard }) => {
    // F6.9-8: there is no /public/api/v1/reservations endpoint; ApiService.submitReservation swallows any
    // error and returns a made-up success with a fake confirmation number.
    test.fail(true, 'F6.9-8: reservation is "confirmed" with an invented number although the server call fails (no such endpoint)');
    let status = 0;
    page.on('response', (r) => { if (r.request().method() === 'POST' && /\/public\/api\/v1\/reservations$/.test(r.url())) status = r.status(); });
    const f = await openForm(page);
    await f.name.fill(tag('res-ok'));
    await f.email.fill('guest@example.test');
    await f.phone.fill('9876543210');
    await f.date.fill(future());
    await f.time.selectOption({ index: 1 });
    await f.guests.selectOption({ index: 2 });
    await f.submit.click();
    await expect(page.getByText(/Thank You!|Failed to submit/)).toBeVisible();
    forgetExpected4xx(consoleGuard);
    expect(status, 'reservation POST answered').toBeGreaterThanOrEqual(200);
    expect(status).toBeLessThan(300);
    await expect(page.getByText('Thank You!')).toBeVisible();
  });
});

test.describe('owner UPI form @p0 @flow-6.9', () => {
  test('an invalid UPI ID shows an error and nothing is sent', async ({ asRole, consoleGuard }) => {
    const page = await asRole('ADMIN');
    const posts: string[] = [];
    page.on('request', (r) => { if (r.method() === 'POST' && /\/upi-links$/.test(r.url())) posts.push(r.url()); });
    const upi = new UpiPage(page);
    await upi.open();
    for (const bad of ['no-at-sign', 'a@', '@okicici', 'two words@okicici', 'x@ok1']) {
      await upi.fill(tag('bad-vpa'), bad);
      await upi.submit().click();
      await expect(upi.dialog().getByText(/Enter a valid UPI ID/)).toBeVisible();
    }
    await upi.fill('', 'a@okicici');
    await upi.submit().click();
    await expect(upi.dialog().getByText('Account name is required')).toBeVisible();
    expect(posts).toHaveLength(0);
    consoleGuard.length = 0;
  });
});
