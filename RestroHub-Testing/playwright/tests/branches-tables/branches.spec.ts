import { test, expect, forgetExpected4xx } from '../../src/support/fixtures';
import { BranchesPage } from '../../src/pages/BranchesPage';
import { openPage, reloadPage } from '../../src/support/settle';
import { tag } from '../orders/shared';

// Flow 6.4, branch management by the owner (/admin/store/branches). Every test makes its own
// uniquely named branches; the sweep soft-deletes them and teardown removes the rows.
test.describe('branches @p0 @flow-6.4', () => {
  test.beforeEach(() => test.setTimeout(90_000)); // creating branches and tables is slow when workers share the API
  // The header selector only lists the first 10 branches (F6.4-6), so each test removes the
  // branches it made (this file's prefix only; files run in parallel on the same tenant).
  test.afterEach(async ({ asRole }) => {
    test.setTimeout(240_000);
    await new BranchesPage(await asRole('ADMIN')).deleteAll(new RegExp(`autotest-${process.env.RH_RUN_ID}-br-`));
  });

  async function open(asRole: (r: 'ADMIN') => Promise<import('@playwright/test').Page>) {
    const page = await asRole('ADMIN');
    const b = new BranchesPage(page);
    await b.goto();
    return { page, b };
  }

  test('owner adds a branch and it is listed as Active with its address @smoke', async ({ asRole }) => {
    const { b } = await open(asRole);
    const name = tag('br-create');
    await b.create(name);
    await b.goto();
    await expect(b.activeCards(name)).toHaveCount(1);
    await expect(b.cardRoot(name)).toContainText('1 Test Street, Mumbai, Maharashtra');
    await expect(b.cardRoot(name)).toContainText('400001');
  });

  test('editing the name keeps the branch and survives a refresh', async ({ asRole }) => {
    const { page, b } = await open(asRole);
    const name = tag('br-edit');
    const renamed = tag('br-edited');
    const id = await b.create(name);
    await b.goto();
    await b.menu(name, 'Edit Branch');
    await expect(b.dialog().getByText(`Editing branch #${id}`)).toBeVisible();
    await b.nameInput().fill(renamed);
    await b.submitButton().click();
    await expect(b.dialog()).toHaveCount(0);
    await expect(b.activeCards(renamed)).toHaveCount(1);
    await expect(b.headings(new RegExp(`^${name}$`))).toHaveCount(0);
    await reloadPage(page);
    await expect(b.activeCards(renamed)).toHaveCount(1);
  });

  test('cancel in the add form creates nothing', async ({ asRole }) => {
    const { b } = await open(asRole);
    const name = tag('br-cancel');
    await b.openAdd();
    await b.fillForm(name);
    await b.dialog().getByRole('button', { name: 'Cancel' }).click();
    await expect(b.dialog()).toHaveCount(0);
    await b.goto();
    await expect(b.headings(name)).toHaveCount(0);
  });

  test('delete asks first; keeping leaves the branch, confirming removes it for good from the list', async ({ asRole }) => {
    const { page, b } = await open(asRole);
    const name = tag('br-delete');
    await b.create(name);
    await b.goto();
    page.once('dialog', (d) => d.dismiss());
    await b.menu(name, 'Delete Branch');
    await expect(b.activeCards(name)).toHaveCount(1);
    page.once('dialog', (d) => d.accept());
    await b.menu(name, 'Delete Branch');
    await expect(b.headings(name)).toHaveCount(0);
    await reloadPage(page);
    await expect(b.headings(name)).toHaveCount(0);
    // the header selector no longer offers it
    await expect(page.getByRole('banner').getByRole('combobox').locator('option', { hasText: name })).toHaveCount(0);
  });

  test.fixme('deactivate and re-activate a branch without deleting it (no UI; covered by Track B API tests)', async () => {
    // BranchCard has the Deactivate/Restore menu entry and the power button commented out; the only
    // way to take a branch out of use is Delete (soft delete), and nothing in the UI restores it.
  });

  test('blank required fields are refused under each field', async ({ asRole }) => {
    const { b } = await open(asRole);
    await b.openAdd();
    await b.fillForm('   ', { add1: '  ', city: '  ', state: '  ', postal: '  ' });
    await b.submitButton().click();
    const d = b.dialog();
    for (const m of ['Branch name is required', 'Address line 1 is required', 'City is required', 'State is required', 'Postal code is required']) {
      await expect(d.getByText(m)).toBeVisible();
    }
    await expect(b.nameInput()).toHaveAttribute('aria-invalid', 'true');
  });

  test('a one-character name is stopped by the browser', async ({ asRole }) => {
    const { b } = await open(asRole);
    await b.openAdd();
    await b.fillForm('x');
    await b.submitButton().click();
    await expect(b.nameInput()).toHaveJSProperty('validity.tooShort', true);
    await expect(b.dialog().locator('form')).toBeVisible();
  });

  test('two branches with the same name are not both created @expected-fail', async ({ asRole }) => {
    // F6.4-1: nothing checks the name, so the owner ends up with two indistinguishable branches
    // (the header selector then shows the same label twice).
    test.fail(true, 'F6.4-1: duplicate branch names are accepted');
    const { b } = await open(asRole);
    const name = tag('br-dup');
    await b.create(name);
    await b.openAdd().catch(() => undefined);
    await b.goto();
    await b.openAdd();
    await b.fillForm(name);
    await b.submitButton().click();
    await expect(b.dialog().getByText(/already exists|duplicate/i)).toBeVisible({ timeout: 3000 });
  });

  test('a name longer than the field allows is cut at 100 characters', async ({ asRole }) => {
    const { page, b } = await open(asRole);
    const name = tag('br-long') + '-' + 'W'.repeat(150);
    await b.openAdd();
    await b.fillForm(name);
    await expect(b.nameInput()).toHaveValue(name.slice(0, 100));
    const created = page.waitForResponse((r) => r.request().method() === 'POST' && /\/secure\/api\/v1\/branches$/.test(r.url()));
    await b.submitButton().click();
    expect((await created).ok()).toBe(true);
    await expect(b.dialog()).toHaveCount(0);
    await b.goto();
    await expect(b.activeCards(name.slice(0, 100))).toHaveCount(1);
  });

  test('a 100 character name without spaces stays inside its card @expected-fail', async ({ asRole }) => {
    // F6.4-5: the card's name is meant to truncate, but the flex row has no min-width, so the
    // heading grows to its full text (about 2300px) and runs far outside the card.
    test.fail(true, 'F6.4-5: a long unbroken branch name overflows its card instead of truncating');
    const { page, b } = await open(asRole);
    const name = tag('br-wide') + '-' + 'W'.repeat(60);
    await b.create(name);
    await b.goto();
    const [cardBox, headBox] = await Promise.all([b.cardRoot(name).boundingBox(), b.headings(name).boundingBox()]);
    expect(headBox!.x + headBox!.width, 'name stays inside its card').toBeLessThanOrEqual(cardBox!.x + cardBox!.width);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('quotes, ampersands and tags in the name are shown as text', async ({ asRole }) => {
    const { page, b } = await open(asRole);
    let ran = false;
    page.on('dialog', (d) => { ran = true; d.dismiss(); });
    const name = `${tag('br-special')} O'Brien & "Sons" <b>x</b>`;
    await b.create(name);
    await b.goto();
    await expect(b.activeCards(name)).toHaveCount(1);
    await expect(b.headings(name)).toHaveText(name);
    expect(ran).toBe(false);
  });

  test('accented names are kept; emoji and non-Latin text is kept too @expected-fail', async ({ asRole }) => {
    // F6.4-2 (same cause as F6.5-4): SQL Server varchar columns turn emoji / Chinese text into "?".
    test.fail(true, 'F6.4-2: branch names with emoji or non-Latin text are stored as "?" on SQL Server');
    const { b } = await open(asRole);
    const name = `${tag('br-uni')} Café 李雷 🍕`;
    await b.create(name);
    await b.goto();
    await expect(b.headings(name)).toHaveCount(1, { timeout: 3000 });
  });

  test('pressing the submit button twice quickly creates one branch', async ({ asRole }) => {
    const { b } = await open(asRole);
    const name = tag('br-double');
    await b.openAdd();
    await b.fillForm(name);
    await b.submitButton().dblclick();
    await expect(b.dialog()).toHaveCount(0);
    await b.goto();
    await expect(b.headings(name)).toHaveCount(1);
  });

  test('a failed save keeps the form open with a message and a retry works', async ({ asRole, consoleGuard }) => {
    const { page, b } = await open(asRole);
    const name = tag('br-retry');
    let fail = true;
    await page.route(/\/secure\/api\/v1\/branches$/, (r) => {
      if (r.request().method() === 'POST' && fail) { fail = false; return r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"Failed to save branch"}' }); }
      return r.continue();
    });
    await b.openAdd();
    await b.fillForm(name);
    await b.submitButton().click();
    await expect(b.dialog().getByText('Failed to save branch')).toBeVisible();
    await expect(b.nameInput()).toHaveValue(name);
    await b.submitButton().click();
    await expect(b.dialog()).toHaveCount(0, { timeout: 20_000 });
    await b.goto();
    await expect(b.headings(name)).toHaveCount(1);
    forgetExpected4xx(consoleGuard);
    consoleGuard.length = 0; // the stubbed 500 is logged by the browser and the form
  });

  test.fixme('free plan caps on branches show an upgrade message (no limit exists in the product; covered by Track B API tests if added)', async () => {
    // No branch or table cap exists in the code (no plan feature, no server check), so there is
    // nothing to show. Listed under gaps in STATUS.md and coverage/flows.json.
  });
});
