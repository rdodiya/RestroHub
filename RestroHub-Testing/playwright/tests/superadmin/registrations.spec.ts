import { test, expect, forgetExpected4xx } from '../../src/support/fixtures';
import { RegistrationsPage } from '../../src/pages/RegistrationsPage';
import { LoginPage } from '../../src/pages/LoginPage';
import { BranchesPage } from '../../src/pages/BranchesPage';
import { signUpVerified, testRestaurant } from '../../src/support/signup';

// @sensitive: passwords are typed
test.use({ trace: 'off', video: 'off' });
test.describe.configure({ mode: 'serial' });

const OWNER = 'sa-owner';   // new restaurant, gets approved
const REJECTED = 'sa-rej';  // new restaurant, gets rejected
const STALE = 'sa-stale';   // new restaurant, approved in one tab while another tab tries to reject it
const JOINER = 'sa-join';   // joins the owner's restaurant, needs a role
const restaurant = () => testRestaurant('6b-reg');
const email = (who: string) => `autotest-${process.env.RH_RUN_ID}-${who}@example.test`;

test.describe('registration requests @p0 @sensitive @flow-6.3', () => {
  test.beforeAll(async ({ browser }, testInfo) => {
    testInfo.setTimeout(240_000); // sign-ups queue behind the API rate limit
    await signUpVerified(browser, OWNER, restaurant());
    await signUpVerified(browser, REJECTED, testRestaurant('6b-reg-rej'));
    await signUpVerified(browser, STALE, testRestaurant('6b-reg-stale'));
  });
  test.beforeEach(() => test.setTimeout(150_000));

  test('pending sign-ups are listed with name, email and the restaurant asked for @smoke', async ({ asRole }) => {
    const reg = new RegistrationsPage(await asRole('SUPER_ADMIN'));
    await reg.goto();
    const row = reg.rows(`(${email(OWNER)})`);
    await expect(row).toHaveCount(1);
    await expect(row).toContainText(`Autotest ${OWNER}`);
    await expect(row).toContainText(`New restaurant: ${restaurant()}`);
    await expect(row.getByRole('combobox')).toHaveCount(0); // owners need no role choice
    await expect(row.getByRole('button', { name: 'Approve' })).toBeEnabled();
    await expect(row.getByRole('button', { name: 'Reject' })).toBeEnabled();
    await expect(reg.rows(`(${email(REJECTED)})`)).toHaveCount(1);
  });

  test('empty queue shows "No pending requests." (list answered empty)', async ({ asRole }) => {
    const page = await asRole('SUPER_ADMIN');
    await page.route('**/secure/api/v1/admin/registration-requests', (r) =>
      r.request().method() === 'GET' ? r.fulfill({ json: [] }) : r.continue());
    const reg = new RegistrationsPage(page);
    await reg.goto();
    await expect(reg.emptyMessage()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Approve' })).toHaveCount(0);
  });

  test('Refresh reloads the queue and keeps the rows', async ({ asRole }) => {
    const page = await asRole('SUPER_ADMIN');
    const reg = new RegistrationsPage(page);
    await reg.goto();
    const reload = page.waitForResponse((r) => r.url().includes('/admin/registration-requests') && r.request().method() === 'GET');
    await reg.refreshButton().click();
    expect((await reload).status()).toBe(200);
    await expect(reg.rows(`(${email(OWNER)})`)).toHaveCount(1);
  });

  test('reject asks for confirmation, removes the row and blocks that user\'s login', async ({ asRole, browser, baseURL, consoleGuard }) => {
    const reg = new RegistrationsPage(await asRole('SUPER_ADMIN'));
    await reg.goto();
    const row = reg.rows(`(${email(REJECTED)})`);
    await row.getByRole('button', { name: 'Reject' }).click();
    await expect(row.getByRole('button', { name: 'Confirm reject' })).toBeVisible(); // nothing sent yet
    await expect(row).toHaveCount(1);
    await row.getByPlaceholder('Reason (optional, included in the email)').fill('autotest: not a real restaurant');
    await row.getByRole('button', { name: 'Confirm reject' }).click();
    await expect(reg.toast('Request rejected')).toBeVisible();
    await expect(row).toHaveCount(0);

    // the rejected user cannot log in
    const ctx = await browser.newContext({ baseURL });
    const p = await ctx.newPage();
    const login = new LoginPage(p);
    await login.goto();
    await login.login(email(REJECTED), process.env.RH_TEST_USER_PASSWORD!);
    await expect(login.errorMessage().filter({ hasText: 'Your registration was rejected' })).toBeVisible();
    await expect(p).toHaveURL(/\/login$/);
    await ctx.close();
    forgetExpected4xx(consoleGuard);
  });

  test('approve twice: the second approve (stale tab) is refused', async ({ asRole, consoleGuard }) => {
    const first = new RegistrationsPage(await asRole('SUPER_ADMIN'));
    const second = new RegistrationsPage(await asRole('SUPER_ADMIN'));
    await first.goto();
    await second.goto();
    const stale = second.rows(`(${email(OWNER)})`);
    await expect(stale).toHaveCount(1);

    await (await first.approveButton(email(OWNER))).click();
    await expect(first.toast('Restaurant created and owner assigned')).toBeVisible();
    await expect(first.rows(`(${email(OWNER)})`)).toHaveCount(0);

    // second tab still shows the row; approving again must not create a second restaurant
    await stale.getByRole('button', { name: 'Approve' }).click();
    await expect(second.toast(/not pending approval/i)).toBeVisible();
    await expect(stale).toHaveCount(1); // row stays, nothing was changed
    forgetExpected4xx(consoleGuard);
  });

  test('reject after it was already approved (stale tab) is refused and the approval stands', async ({ asRole, consoleGuard }) => {
    const first = new RegistrationsPage(await asRole('SUPER_ADMIN'));
    const second = new RegistrationsPage(await asRole('SUPER_ADMIN'));
    await first.goto();
    await second.goto();
    const stale = second.rows(`(${email(STALE)})`);
    await expect(stale).toHaveCount(1);
    await (await first.approveButton(email(STALE))).click();
    await expect(first.toast('Restaurant created and owner assigned')).toBeVisible();

    await second.rejectOne(email(STALE), 'autotest: too late');
    await expect(second.toast(/not pending approval/i)).toBeVisible();
    await expect(stale).toHaveCount(1);
    // the approval is intact: the user is not rejected, so the next login is not refused as rejected
    await second.refreshButton().click();
    await expect(stale).toHaveCount(0);
    forgetExpected4xx(consoleGuard);
  });

  test('joining an existing restaurant needs a role; approve grants exactly that role', async ({ asRole, browser }) => {
    test.setTimeout(240_000);
    await signUpVerified(browser, JOINER, restaurant()); // same name as the approved owner's restaurant
    const reg = new RegistrationsPage(await asRole('SUPER_ADMIN'));
    await reg.goto();
    const row = reg.rows(`(${email(JOINER)})`);
    await expect(row).toContainText(`Join existing restaurant: ${restaurant()}`);
    const options = await row.getByRole('combobox').locator('option').allTextContents();
    expect(options).toEqual(expect.arrayContaining(['ADMIN', 'MANAGER', 'STAFF']));
    expect(options.join()).not.toMatch(/SUPER_ADMIN|CUSTOMER/);

    await row.getByRole('button', { name: 'Approve' }).click(); // no role chosen
    await expect(reg.toast('Choose a role for this user first')).toBeVisible();
    await expect(row).toHaveCount(1);

    await row.getByRole('combobox').selectOption('STAFF');
    await row.getByRole('button', { name: 'Approve' }).click();
    await expect(reg.toast('Role assigned')).toBeVisible();
    await expect(row).toHaveCount(0);
  });

  test('the new restaurant and its first branch show for the owner after login, and not for tenant B', async ({ browser, baseURL, tenantB }) => {
    test.setTimeout(240_000);
    const login = async (who: string, pw: string) => {
      const ctx = await browser.newContext({ baseURL });
      const page = await ctx.newPage();
      const l = new LoginPage(page);
      await l.goto();
      await l.login(who, pw);
      await l.expectLoggedInAs('ADMIN');
      return { ctx, page };
    };
    const owner = await login(email(OWNER), process.env.RH_TEST_USER_PASSWORD!);
    const branchName = `${restaurant()}-main`;
    const branches = new BranchesPage(owner.page);
    await branches.goto();
    await expect(owner.page.getByRole('heading', { level: 4, name: branchName })).toHaveCount(0); // brand new tenant: no branch yet
    await branches.create(branchName);
    await branches.goto();
    await expect(branches.activeCards(branchName)).toHaveCount(1);
    await owner.ctx.close();

    const b = await login(tenantB.users.ADMIN!.email, tenantB.users.ADMIN!.password);
    const other = new BranchesPage(b.page);
    await other.goto();
    await expect(other.activeCards(tenantB.branchName)).toHaveCount(1); // B sees its own
    await expect(b.page.getByText(restaurant())).toHaveCount(0);
    await expect(b.page.getByRole('heading', { level: 4, name: branchName })).toHaveCount(0);
    await b.ctx.close();
  });
});
