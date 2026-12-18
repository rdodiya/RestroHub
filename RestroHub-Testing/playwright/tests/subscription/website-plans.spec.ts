import { test as base, expect, forgetExpected4xx, guard } from '../../src/support/fixtures';
import { LoginPage } from '../../src/pages/LoginPage';
import { RegistrationsPage } from '../../src/pages/RegistrationsPage';
import { SubscriptionsPage } from '../../src/pages/SubscriptionsPage';
import { MenusPage } from '../../src/pages/MenusPage';
import { WebsitePage } from '../../src/pages/WebsitePage';
import { signUpVerified, testRestaurant, testEmail } from '../../src/support/signup';
import { publishTestSite, expireSubscription } from '../../src/support/db';
import { statePath } from '../../src/support/fixtures';

// Flow 6.7. A tenant of its own (plan changes must not leak into the shared tenant A): a new owner
// signs up, the super admin approves (no plan is assigned by approval), the owner makes a branch,
// a menu and a category through the UI, and publishTestSite (db.ts: no UI for it) gives the
// restaurant a published site so the builder has something to save. Plans are always changed by the
// super admin through /admin/subscriptions; the owner is then checked in the website builder.
// The owner has no screen showing their plan, so everything the owner sees is template locks.
const OWNER = 'sub-owner';
const restaurant = () => testRestaurant('sub');
const MENU = () => `${restaurant()}-menu`;
const CAT = () => `${restaurant()}-cat`;
const OWNER_STATE = () => `.auth/sub-owner-${process.env.RH_RUN_ID}.json`;

let restId: number;
let plans: { id: number; name: string; price: number; features?: { featureKey: string; featureValue: string }[] }[];
const freePlan = () => plans.find((p) => /free/i.test(p.name))!;
const paidPlan = () => plans.find((p) => p.features?.some((f) => f.featureKey === 'CUSTOM_WEBSITE_TEMPLATES' && /^all$/i.test(f.featureValue)))!;

// the owner's page, logged in from the state saved in beforeAll, with the same console guard as `page`
const test = base.extend<{ owner: import('@playwright/test').Page }>({
  owner: async ({ browser, baseURL, consoleGuard }, use) => {
    const ctx = await browser.newContext({ baseURL, storageState: OWNER_STATE() });
    const page = await ctx.newPage();
    await guard(page, consoleGuard);
    await use(page);
    await ctx.close(); // let in-flight requests finish logging first
    forgetExpected4xx(consoleGuard); // "no plan" answers 404 on the plan lookup; a refused save answers 403
  },
});
test.use({ trace: 'off', video: 'off' });
test.describe.configure({ mode: 'serial' });

test.describe('subscription gates in the website builder @p0 @flow-6.7', () => {
  test.beforeAll(async ({ browser, baseURL }, testInfo) => {
    testInfo.setTimeout(300_000);
    await signUpVerified(browser, OWNER, restaurant());
    const sa = await browser.newPage({ baseURL, storageState: statePath('SUPER_ADMIN') });
    await new RegistrationsPage(sa).approve(testEmail(OWNER));
    const restReq = sa.waitForResponse((r) => r.url().endsWith('/secure/api/v1/admin/restaurants'));
    await sa.goto('/admin/role-management');
    restId = (await (await restReq).json()).find((r: { name: string }) => r.name === restaurant()).id;
    const planReq = sa.waitForResponse((r) => r.url().endsWith('/secure/api/v1/admin/subscriptions/plans'));
    await sa.goto('/admin/subscriptions');
    const body = await (await planReq).json();
    plans = (body.data ?? body).filter((x: { isActive: boolean }) => x.isActive !== false);
    await sa.close();

    const ctx = await browser.newContext({ baseURL });
    const page = await ctx.newPage();
    const login = new LoginPage(page);
    await login.goto();
    await login.login(testEmail(OWNER), process.env.RH_TEST_USER_PASSWORD!, { remember: true });
    await login.expectLoggedInAs('ADMIN');
    const menus = new MenusPage(page);
    await menus.openFreshBranch(`${restaurant()}-main`);
    await menus.createMenu(MENU());
    await menus.tab('Food Items');
    await menus.addCategory(CAT());
    await ctx.storageState({ path: OWNER_STATE() });
    await ctx.close();
    publishTestSite({ restaurantName: restaurant(), menuName: MENU(), categoryName: CAT() });
  });
  test.beforeEach(() => test.setTimeout(90_000));


  /** Super admin changes the plan through the UI, in a context of their own. */
  async function superAdminAssigns(browser: import('@playwright/test').Browser, baseURL: string | undefined, plan: string, months = 1) {
    const ctx = await browser.newContext({ baseURL, storageState: statePath('SUPER_ADMIN') });
    try {
      const page = await ctx.newPage();
      const subs = new SubscriptionsPage(page);
      await subs.goto();
      await subs.openAssignment();
      await subs.assign(restId, plan, months);
      await expect(subs.toast(/assigned|success/i).first()).toBeVisible();
      return subs;
    } finally {
      await ctx.close();
    }
  }

  test('an owner with no plan is treated as Free and the builder opens @smoke', async ({ owner: page }) => {
    const web = new WebsitePage(page);
    const started = Date.now();
    await web.goto();
    const seconds = (Date.now() - started) / 1000;
    expect(seconds, `builder took ${seconds}s to open`).toBeLessThan(15);
    await expect(page).not.toHaveURL(/\/login/);
    await expect(page.getByText(/something went wrong|error/i)).toHaveCount(0);
    await expect(web.template('Modern')).toBeEnabled();
    await expect(web.template('Luxury')).toBeEnabled();
    for (const t of ['Classic', 'Vibrant'] as const) {
      await expect(web.template(t)).toBeDisabled();
      await expect(web.upgradeBadge(t)).toBeVisible();
    }
  });

  test('on Free a premium template is locked with an Upgrade badge and Modern/Luxury stay usable', async ({ owner: page }) => {
    const web = new WebsitePage(page);
    await web.goto();
    await expect(web.template('Classic')).toBeDisabled();
    await web.template('Classic').click({ force: true }); // a disabled button takes no click
    await expect(web.template('Classic')).toHaveAttribute('aria-pressed', 'false');
    await web.pick('Luxury');
    await web.save();
    await expect(page.getByRole('button', { name: 'Saved Successfully!' })).toBeVisible();
    await web.goto();
    await expect(web.template('Luxury')).toHaveAttribute('aria-pressed', 'true');
  });

  // F6.7-1: the lock gives no reason and no way to the plans.
  test('@expected-fail F6.7-1 a locked template explains the lock and leads to the plans', async ({ owner: page }) => {
    test.fail(true, 'F6.7-1: only an "Upgrade" badge on a disabled button; no message, no link, and owners have no plans screen');
    const web = new WebsitePage(page);
    await web.goto();
    await expect(page.getByRole('link', { name: /plan|upgrade|subscription/i }).first()).toBeVisible({ timeout: 3000 });
  });

  test('Paid plan (assigned by the super admin) unlocks premium templates, and they save', async ({ browser, baseURL, owner: page }) => {
    await superAdminAssigns(browser, baseURL, paidPlan().name, 3);
    const web = new WebsitePage(page);
    await web.goto();
    for (const t of ['Classic', 'Vibrant'] as const) {
      await expect(web.template(t)).toBeEnabled();
      await expect(web.upgradeBadge(t)).toHaveCount(0);
    }
    await web.pick('Classic');
    await web.save();
    await expect(page.getByRole('button', { name: 'Saved Successfully!' })).toBeVisible();
    await web.goto();
    await expect(web.template('Classic')).toHaveAttribute('aria-pressed', 'true');
  });

  test('downgrade re-locks premium templates; a stale open tab that picks one is refused with the upgrade message, not a login page', async ({ browser, baseURL, owner: page, consoleGuard }) => {
    const stale = new WebsitePage(page);
    await stale.goto();
    await expect(stale.template('Vibrant')).toBeEnabled(); // still Paid in this tab
    await superAdminAssigns(browser, baseURL, freePlan().name, 1);

    await stale.pick('Vibrant');
    await stale.save();
    await expect(page.getByText(/Upgrade required/i).first()).toBeVisible();
    await expect(page).not.toHaveURL(/\/login/);
    for (let i = consoleGuard.length - 1; i >= 0; i--) if (/Save failed: Error: Upgrade required/.test(consoleGuard[i])) consoleGuard.splice(i, 1); // the app logs its own refusal
    await expect(page.getByText('Something went wrong. Please try again.')).toHaveCount(0);

    const fresh = new WebsitePage(page);
    await fresh.goto(); // a reload shows the real state
    await expect(fresh.template('Vibrant')).toBeDisabled();
    await expect(fresh.template('Vibrant')).toHaveAttribute('aria-pressed', 'false'); // refused pick was not applied
    await expect(fresh.template('Classic')).toBeDisabled(); // the earlier saved premium template is now locked
  });

  test('plan status, dates and the replaced plan show for the super admin', async ({ asRole }) => {
    const page = await asRole('SUPER_ADMIN');
    const subs = new SubscriptionsPage(page);
    await subs.goto();
    await subs.openAssignment();
    await subs.viewCurrent(restId);
    await expect(subs.field('Status')).toContainText('ACTIVE');
    await expect(subs.field('Plan')).toContainText(freePlan().name);
    await expect(subs.field('Start')).toBeVisible();
    await expect(subs.field('End')).toBeVisible();
    expect(await subs.field('End').innerText()).not.toEqual(await subs.field('Start').innerText());
  });

  test('a plan marked EXPIRED behaves as Free', async ({ browser, baseURL, owner: page }) => {
    await superAdminAssigns(browser, baseURL, paidPlan().name, 1);
    expireSubscription(restaurant(), 'EXPIRED');
    const web = new WebsitePage(page);
    await web.goto();
    await expect(web.template('Vibrant')).toBeDisabled();
  });

  // F6.7-2: nothing ever flips ACTIVE to EXPIRED, and the gate ignores end_date.
  test('@expected-fail F6.7-2 a plan past its end date stops unlocking premium templates', async ({ browser, baseURL, owner: page }) => {
    test.fail(true, 'F6.7-2: the subscription lookup checks status = ACTIVE only; no job sets EXPIRED, so an ended plan keeps premium access');
    await superAdminAssigns(browser, baseURL, paidPlan().name, 1);
    expireSubscription(restaurant()); // end date two days ago, status still ACTIVE
    const web = new WebsitePage(page);
    await web.goto();
    await expect(web.template('Vibrant')).toBeDisabled({ timeout: 3000 });
  });
});
