import { test, expect, assertNoLoginRedirect } from '../../src/support/fixtures';
import { MenusPage } from '../../src/pages/MenusPage';
import { BranchesPage } from '../../src/pages/BranchesPage';
import { tag, forgetRefusedSave } from './shared';

// Flow 6.5, Menus tab. One menu per branch (unique key), so every test works on its own fresh
// branch created by the owner in the UI; teardown soft-deletes the branches and the DB step removes
// the menus (src/support/db.ts).
test.describe('menus @p0 @flow-6.5', () => {
  // Each test leaves one active branch behind; the header selector and branch pages list only 10
  // (F6.4-6), so remove this file's branches (the menus stay until the DB cleanup in teardown).
  test.afterEach(async ({ asRole }) => {
    test.setTimeout(240_000);
    await new BranchesPage(await asRole('ADMIN')).deleteAll(new RegExp(`autotest-${process.env.RH_RUN_ID}-br-menu`));
  });

  test('owner creates, edits and deletes a menu @smoke', async ({ asRole }) => {
    const page = await asRole('ADMIN');
    const menus = new MenusPage(page);
    const name = tag('menu-a');
    await menus.openFreshBranch(tag('br-menu-a'));
    await menus.createMenu(name, 'lunch menu');

    // edit: "Update Menu" saves and stays on the page, never /login
    const renamed = tag('menu-a2');
    await menus.editMenu(name, renamed);
    await expect(menus.dialog()).toHaveCount(0);
    await expect(menus.menuCard(renamed)).toBeVisible();
    await expect(menus.menuCard(name)).toHaveCount(0);
    await expect(page).toHaveURL(/\/admin\/menus$/);
    await assertNoLoginRedirect(page);

    // survives a reload (selected branch is remembered)
    await page.reload({ waitUntil: 'networkidle' });
    await menus.tab('Menus');
    await expect(menus.menuCard(renamed)).toBeVisible();

    await menus.deleteMenu(renamed);
    await page.reload({ waitUntil: 'networkidle' });
    await menus.tab('Menus');
    await expect(menus.menuCard(renamed)).toHaveCount(0);
  });

  test('cancel creates nothing and an empty name is blocked before any request', async ({ asRole }) => {
    const page = await asRole('ADMIN');
    const menus = new MenusPage(page);
    await menus.openFreshBranch(tag('br-menu-b'));
    const posts: string[] = [];
    page.on('request', (r) => r.method() === 'POST' && /\/menus$/.test(r.url()) && posts.push(r.url()));

    await menus.openCreateMenu();
    await menus.menuSubmit().click(); // name is required: browser validation stops it
    await expect(menus.dialogForm()).toBeVisible();
    expect(await menus.menuName().evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);
    await menus.fillMenu('a'); // minLength 2
    await menus.menuSubmit().click();
    expect(await menus.menuName().evaluate((el: HTMLInputElement) => el.validity.tooShort)).toBe(true);
    expect(posts).toEqual([]);

    await menus.fillMenu(tag('menu-never'));
    await menus.dialog().getByRole('button', { name: 'Cancel' }).click();
    await expect(menus.dialog()).toHaveCount(0);
    await expect(menus.menuCard(tag('menu-never'))).toHaveCount(0);
    expect(posts).toEqual([]);
  });

  test('double-click on Create Menu gives one menu', async ({ asRole, consoleGuard }) => {
    const page = await asRole('ADMIN');
    const menus = new MenusPage(page);
    await menus.openFreshBranch(tag('br-menu-c'));
    const name = tag('menu-dbl');
    await menus.openCreateMenu();
    await menus.fillMenu(name);
    await menus.menuSubmit().dblclick();
    await expect(menus.dialog()).toHaveCount(0);
    await page.reload({ waitUntil: 'networkidle' });
    await menus.tab('Menus');
    await expect(menus.menuCard(name)).toHaveCount(1);
    await assertNoLoginRedirect(page);
    forgetRefusedSave(consoleGuard); // a second POST (unique branch key) may be refused with 409
  });

  test('nasty strings render as plain text and never run', async ({ asRole }) => {
    const page = await asRole('ADMIN');
    const menus = new MenusPage(page);
    await menus.openFreshBranch(tag('br-menu-d'));
    const dialogs: string[] = [];
    page.on('dialog', (d) => { dialogs.push(d.message()); void d.dismiss(); });
    const name = tag('menu-x');
    await menus.createMenu(name, '<img src=x onerror=alert(2)>');
    const strings = [
      `${tag('m')} <script>alert(1)</script>`,
      `${tag('m')} ' OR 1=1 --`,
      `${tag('m')} "quoted" & 'single'`,
    ];
    for (const s of strings) {
      const before = (await menus.menuCard(/autotest-/).first().getByRole('heading', { level: 3 }).innerText()).trim();
      await menus.editMenu(before, s);
      await expect(menus.dialog()).toHaveCount(0);
      await expect(menus.menuCard(s)).toBeVisible(); // literal text
    }
    await expect(page.locator('main script')).toHaveCount(0);
    await expect(page.locator('main img[src="x"]')).toHaveCount(0);
    expect(dialogs).toEqual([]);
    await assertNoLoginRedirect(page);
  });

  test('emoji and Arabic text survive a save', async ({ asRole }) => {
    // F6.5-4: on the SQL Server test database the name columns are varchar, so characters outside
    // the code page come back as "?". PostgreSQL (UTF-8) keeps them.
    test.fail(true, 'F6.5-4: non-Latin text is stored as "?" on SQL Server (varchar columns)');
    const page = await asRole('ADMIN');
    const menus = new MenusPage(page);
    await menus.openFreshBranch(tag('br-menu-u'));
    const name = `${tag('menu-u')} 🍕 مرحبا`;
    await menus.createMenu(name);
    await page.reload({ waitUntil: 'networkidle' });
    await menus.tab('Menus');
    await expect(menus.menuCard(name)).toBeVisible();
  });

  test('whitespace-only name is not saved as a blank menu', async ({ asRole, consoleGuard }) => {
    const page = await asRole('ADMIN');
    const menus = new MenusPage(page);
    await menus.openFreshBranch(tag('br-menu-e'));
    await menus.openCreateMenu();
    await menus.fillMenu('     ');
    await menus.menuSubmit().click();
    // right: the form refuses (dialog stays open with a message) and no menu exists
    await expect(menus.dialogForm()).toBeVisible();
    await assertNoLoginRedirect(page);
    await menus.dialog().getByRole('button', { name: 'Cancel' }).click();
    await page.reload({ waitUntil: 'networkidle' });
    await menus.tab('Menus');
    await expect(page.getByText('No menus yet')).toBeVisible();
    forgetRefusedSave(consoleGuard);
  });

  test('refused create shows the error in the dialog, closes cleanly and never goes to /login', async ({ asRole, consoleGuard }) => {
    const page = await asRole('ADMIN');
    const menus = new MenusPage(page);
    await menus.openFreshBranch(tag('br-menu-f'));
    await page.route(/\/secure\/api\/v1\/menus$/, (r) =>
      r.request().method() === 'POST'
        ? r.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ message: 'Data integrity violation. The operation could not be completed.' }) })
        : r.fallback());
    await menus.openCreateMenu();
    await menus.fillMenu(tag('menu-409'));
    await menus.menuSubmit().click();
    await expect(menus.dialog().getByText('Data integrity violation')).toBeVisible();
    await expect(menus.menuSubmit()).toBeEnabled(); // no hang
    await assertNoLoginRedirect(page);
    await menus.dialog().getByRole('button', { name: 'Cancel' }).click();
    await expect(menus.dialog()).toHaveCount(0);
    await expect(page).toHaveURL(/\/admin\/menus$/);
    forgetRefusedSave(consoleGuard);
  });

  test('@expected-fail re-create a menu on the branch after deleting it', async ({ asRole, consoleGuard }) => {
    // KNOWN_ISSUES.md: delete is soft but the branch key stays unique, so the second create
    // returns 409 "Data integrity violation" although the list is empty.
    test.fail(true, 'KNOWN_ISSUES.md: menu re-create after soft delete returns 409');
    const page = await asRole('ADMIN');
    const menus = new MenusPage(page);
    await menus.openFreshBranch(tag('br-menu-g'));
    await menus.createMenu(tag('menu-r1'));
    await menus.deleteMenu(tag('menu-r1'));
    await menus.openCreateMenu();
    await menus.fillMenu(tag('menu-r2'));
    await menus.menuSubmit().click();
    // the real product: a visible alert and the modal still open; the correct product: created
    await expect(menus.dialog()).toHaveCount(0, { timeout: 5000 });
    await expect(menus.menuCard(tag('menu-r2'))).toBeVisible();
    await assertNoLoginRedirect(page);
    forgetRefusedSave(consoleGuard);
  });

  test('re-create after delete shows a visible error and the dialog can be closed (known 409)', async ({ asRole, consoleGuard }) => {
    const page = await asRole('ADMIN');
    const menus = new MenusPage(page);
    await menus.openFreshBranch(tag('br-menu-h'));
    await menus.createMenu(tag('menu-s1'));
    await menus.deleteMenu(tag('menu-s1'));
    await menus.openCreateMenu();
    await menus.fillMenu(tag('menu-s2'));
    await menus.menuSubmit().click();
    await expect(menus.dialog().getByText(/Data integrity violation|Something went wrong/)).toBeVisible();
    await expect(menus.menuSubmit()).toBeEnabled();
    await assertNoLoginRedirect(page);
    await menus.dialog().getByRole('button', { name: 'Cancel' }).click();
    await expect(menus.dialog()).toHaveCount(0);
    forgetRefusedSave(consoleGuard);
  });
});
