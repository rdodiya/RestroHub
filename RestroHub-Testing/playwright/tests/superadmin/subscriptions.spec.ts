import { test, expect, forgetExpected4xx, statePath } from '../../src/support/fixtures';
import { SubscriptionsPage } from '../../src/pages/SubscriptionsPage';
import { RegistrationsPage } from '../../src/pages/RegistrationsPage';
import { LoginPage } from '../../src/pages/LoginPage';
import { apiAs } from '../../src/support/apiAs';
import { signUpVerified, testRestaurant, testEmail } from '../../src/support/signup';

// @sensitive: passwords are typed
test.use({ trace: 'off', video: 'off' });
test.describe.configure({ mode: 'serial' });

const OWNER = 'sa-subowner';
const restaurant = () => testRestaurant('6b-subs');
let restId: number;
let plans: { id: number; name: string; price: number }[]; // cheapest first

test.describe('subscription management @p0 @sensitive @flow-6.3', () => {
  test.beforeAll(async ({ browser }, testInfo) => {
    testInfo.setTimeout(240_000);
    await signUpVerified(browser, OWNER, restaurant());
    const sa = await browser.newPage({ baseURL: new URL(process.env.RH_WEB_URL!).origin, storageState: statePath('SUPER_ADMIN') });
    await new RegistrationsPage(sa).approve(testEmail(OWNER));
    await sa.goto('/admin/dashboard');
    const rest = await apiAs(sa, 'GET', '/secure/api/v1/admin/restaurants');
    restId = rest.body.find((r: { name: string }) => r.name === restaurant()).id;
    const p = await apiAs(sa, 'GET', '/secure/api/v1/admin/subscriptions/plans');
    plans = (p.body.data ?? p.body).filter((x: { isActive: boolean }) => x.isActive !== false)
      .sort((a: { price: number }, b: { price: number }) => a.price - b.price);
    await sa.close();
  });
  test.beforeEach(() => test.setTimeout(90_000));

  test('the three tabs switch and show their content @smoke', async ({ asRole }) => {
    const page = await asRole('SUPER_ADMIN');
    const subs = new SubscriptionsPage(page);
    await subs.goto();
    await expect(page.getByText(plans[0].name, { exact: true }).first()).toBeVisible(); // Plans tab is the default
    await subs.tab('Features').click();
    await expect(page.getByRole('heading', { name: 'Create Feature' })).toBeVisible();
    await subs.openAssignment();
    await expect(page.getByText('No subscription selected')).toBeVisible();
    await subs.tab('Plans').click();
    await expect(page.getByText(plans[0].name, { exact: true }).first()).toBeVisible();
  });

  test('on a phone-sized screen every tab is reachable and the page does not scroll sideways', async ({ asRole }) => {
    const page = await asRole('SUPER_ADMIN');
    await page.setViewportSize({ width: 320, height: 640 });
    const subs = new SubscriptionsPage(page);
    await subs.goto();
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(await overflow()).toBeLessThanOrEqual(0);
    await subs.tab('Restaurant Assignment').scrollIntoViewIfNeeded();
    await subs.tab('Restaurant Assignment').click();
    await expect(page.getByRole('heading', { name: 'Assign Plan' })).toBeVisible();
    expect(await overflow()).toBeLessThanOrEqual(0);
    await subs.restaurantId().scrollIntoViewIfNeeded();
    await expect(subs.restaurantId()).toBeVisible();
  });

  test('assigning a plan shows it as the restaurant\'s current subscription with an end date', async ({ asRole }) => {
    const page = await asRole('SUPER_ADMIN');
    const subs = new SubscriptionsPage(page);
    await subs.goto();
    await subs.openAssignment();
    await subs.assign(restId, plans[0].name, 3);
    await expect(subs.toast('Plan assigned')).toBeVisible();
    await expect(subs.field('Plan')).toContainText(plans[0].name);
    await expect(subs.field('Status')).toContainText('ACTIVE');
    await expect(subs.field('Restaurant')).toContainText(String(restId));
    const start = (await subs.field('Start').innerText()).replace('Start:', '').trim();
    const end = (await subs.field('End').innerText()).replace('End:', '').trim();
    expect(start).not.toBe('-');
    expect(end).not.toBe('-');
    expect(new Date(end).getTime()).toBeGreaterThan(new Date(start).getTime());
  });

  test('change plan up and down: each change replaces the current plan', async ({ asRole }) => {
    test.skip(plans.length < 2, 'needs two active plans');
    const [low, high] = [plans[0], plans[plans.length - 1]];
    const page = await asRole('SUPER_ADMIN');
    const subs = new SubscriptionsPage(page);
    await subs.goto();
    await subs.openAssignment();
    for (const plan of [high, low, high]) { // up, down, up
      await subs.assign(restId, plan.name);
      await expect(subs.toast('Plan assigned').last()).toBeVisible();
      await expect(subs.field('Plan')).toContainText(plan.name);
      await subs.viewCurrent(restId); // re-read from the server, not local state
      await expect(subs.field('Plan')).toContainText(plan.name);
      await expect(subs.field('Status')).toContainText('ACTIVE');
    }
  });

  // The assignment form takes a duration in months only. There is no end-date or "no end date"
  // control, so the end date is always start + duration; nothing to drive from the UI.
  test.fixme('a plan can be assigned without an end date (no such control: form has months only)', async () => {});

  test('invalid durations are blocked in the form and send nothing', async ({ asRole }) => {
    const page = await asRole('SUPER_ADMIN');
    const subs = new SubscriptionsPage(page);
    await subs.goto();
    await subs.openAssignment();
    const posts: string[] = [];
    page.on('request', (r) => r.method() === 'POST' && r.url().includes('/assign') && posts.push(r.url()));
    await subs.restaurantId().fill(String(restId));
    await subs.planSelect().selectOption({ label: plans[0].name });
    for (const bad of ['0', '-3', '']) {
      await subs.duration().fill(bad);
      await subs.assignButton().click();
      await expect(subs.duration()).toHaveJSProperty('validity.valid', false);
    }
    expect(posts).toEqual([]);
  });

  const absurd = 2_000_000_000; // months: start + this overflows the date column
  const tryAbsurd = async (page: import('@playwright/test').Page) => {
    const subs = new SubscriptionsPage(page);
    await subs.goto();
    await subs.openAssignment();
    await subs.viewCurrent(restId);
    await expect(subs.field('Plan')).toBeVisible();
    const before = await subs.field('Plan').innerText();
    await subs.assign(restId, plans[0].name, absurd);
    return { subs, before };
  };

  test('an absurd duration fails safely: an error toast, no stack text, the plan is unchanged', async ({ asRole, consoleGuard }) => {
    const page = await asRole('SUPER_ADMIN');
    const { subs, before } = await tryAbsurd(page);
    await expect(page.getByText(/could not be completed|Something went wrong|Unable to assign plan/)).toBeVisible();
    await expect(subs.toast('Plan assigned')).toHaveCount(0);
    const body = await page.locator('body').innerText();
    for (const leak of [/Exception/, /at com\./]) expect(body).not.toMatch(leak);
    await subs.viewCurrent(restId);
    await expect(subs.field('Plan')).toHaveText(before);
    forgetExpected4xx(consoleGuard);
  });

  // Finding F6.3-2: no upper bound on durationInMonths. The overflow reaches the database and
  // comes back as 409 "Data integrity violation", not a message that names the duration.
  test('an absurd duration is refused with a message that names the duration @expected-fail', async ({ asRole, consoleGuard }) => {
    test.fail(true, 'F6.3-2: no max duration; the overflow surfaces as a generic 409 data-integrity error');
    const page = await asRole('SUPER_ADMIN');
    await tryAbsurd(page);
    await expect(page.getByRole('status').filter({ hasText: /duration|months/i })).toBeVisible();
    forgetExpected4xx(consoleGuard);
  });

  test('the change is reflected for the owner of that restaurant', async ({ asRole, browser, baseURL }) => {
    const page = await asRole('SUPER_ADMIN');
    const subs = new SubscriptionsPage(page);
    await subs.goto();
    await subs.openAssignment();
    const target = plans[plans.length - 1];
    await subs.assign(restId, target.name);
    await expect(subs.toast('Plan assigned').last()).toBeVisible();

    const ctx = await browser.newContext({ baseURL });
    const ownerPage = await ctx.newPage();
    const login = new LoginPage(ownerPage);
    await login.goto();
    await login.login(testEmail(OWNER), process.env.RH_TEST_USER_PASSWORD!);
    await login.expectLoggedInAs('ADMIN');
    const mine = await apiAs(ownerPage, 'GET', `/secure/api/v1/restaurant/${restId}/subscription`);
    expect(mine.status).toBe(200);
    const sub = mine.body.data ?? mine.body;
    expect(sub.plan.name).toBe(target.name);
    expect(sub.status).toBe('ACTIVE');
    await ctx.close();
  });
});
