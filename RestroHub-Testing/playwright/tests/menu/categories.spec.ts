import { test, expect, assertNoLoginRedirect } from '../../src/support/fixtures';
import { MenusPage } from '../../src/pages/MenusPage';
import { tag, forgetRefusedSave } from './shared';
import { deleteCategoriesByLabel } from '../../src/support/db';

// Flow 6.5, categories. The UI can only ADD categories (no rename, reorder or delete control), and
// the sidebar lists the first 10 by name, so this file creates at most 5 categories.
test.describe('categories @p0 @flow-6.5', () => {
  // categories cannot be deleted in the UI and the lists show only page 0 (F6.5-2): drop this file's
  // categories so they do not push the catalog categories of the orders/public/subscription specs off it
  test.afterAll(() => { deleteCategoriesByLabel(process.env.RH_RUN_ID!, 'cat-'); });
  test('add a category with a description @smoke', async ({ asRole }) => {
    const page = await asRole('ADMIN');
    const menus = new MenusPage(page);
    await menus.goto();
    const name = tag('cat-a');
    await menus.addCategory(name, 'starters for sharing');
    await expect(menus.categoryChip(name)).toContainText('0'); // empty category: 0 foods
    await page.reload({ waitUntil: 'networkidle' });
    await expect(menus.categoryChip(name)).toBeVisible();
    await assertNoLoginRedirect(page);
  });

  test('empty, one-character and whitespace-only names are refused with a message', async ({ asRole }) => {
    const page = await asRole('ADMIN');
    const menus = new MenusPage(page);
    await menus.goto();
    const posts: string[] = [];
    page.on('request', (r) => r.method() === 'POST' && /addCategory/.test(r.url()) && posts.push(r.url()));
    await menus.openAddCategory();
    await menus.categorySubmit().click();
    await expect(menus.dialog().getByText('Category name is required')).toBeVisible();
    await menus.categoryName().fill('   ');
    await menus.categorySubmit().click();
    await expect(menus.dialog().getByText('Category name is required')).toBeVisible();
    await menus.categoryName().fill('a');
    await menus.categorySubmit().click(); // minLength=2: the browser stops it (or the form says "Minimum 2 characters")
    await expect(menus.dialogForm()).toBeVisible();
    expect(posts).toEqual([]);
    await menus.dialog().getByRole('button', { name: 'Cancel' }).click();
    await expect(menus.dialog()).toHaveCount(0);
  });

  test('double-click on Add Category gives one category', async ({ asRole, consoleGuard }) => {
    const page = await asRole('ADMIN');
    const menus = new MenusPage(page);
    await menus.goto();
    const name = tag('cat-dbl');
    await menus.openAddCategory();
    await menus.categoryName().fill(name);
    await menus.categorySubmit().dblclick();
    await expect(menus.dialog()).toHaveCount(0);
    await menus.refreshCategories();
    await expect(menus.categoryChip(name)).toHaveCount(1);
    await assertNoLoginRedirect(page);
    forgetRefusedSave(consoleGuard);
  });

  test('a duplicate name is refused or merged, never two silent copies', async ({ asRole, consoleGuard }) => {
    test.fail(true, 'F6.5-1: adding the same category name twice creates two identical categories');
    const page = await asRole('ADMIN');
    const menus = new MenusPage(page);
    await menus.goto();
    const name = tag('cat-dup');
    await menus.addCategory(name);
    await menus.openAddCategory();
    await menus.categoryName().fill(name);
    await menus.categorySubmit().click();
    await expect(menus.dialog()).toHaveCount(0);
    await menus.refreshCategories();
    await expect(menus.categoryChip(name)).toHaveCount(1);
    await assertNoLoginRedirect(page);
    forgetRefusedSave(consoleGuard);
  });

  test('nasty names and descriptions are shown as plain text', async ({ asRole }) => {
    const page = await asRole('ADMIN');
    const menus = new MenusPage(page);
    const dialogs: string[] = [];
    page.on('dialog', (d) => { dialogs.push(d.message()); void d.dismiss(); });
    await menus.goto();
    const name = `${tag('cat-x')} <b>hi</b> & "q"`;
    await menus.addCategory(name, '<script>alert(1)</script>');
    await expect(page.locator('main script')).toHaveCount(0);
    await expect(page.locator('main b')).toHaveCount(0);
    expect(dialogs).toEqual([]);
  });

  test('a failed save keeps the dialog open with the message and never goes to /login', async ({ asRole, consoleGuard }) => {
    const page = await asRole('ADMIN');
    const menus = new MenusPage(page);
    await menus.goto();
    await page.route(/addCategory$/, (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{}' }));
    await menus.openAddCategory();
    await menus.categoryName().fill(tag('cat-never'));
    await menus.categorySubmit().click();
    await expect(page.getByText('Failed to save category. Please try again.').first()).toBeVisible();
    await expect(menus.dialogForm()).toBeVisible();
    await assertNoLoginRedirect(page);
    forgetRefusedSave(consoleGuard);
  });

  test('every category stays reachable once there are more than 10', async ({ asRole }) => {
    // F6.5-2: the sidebar (and the food form's category list) fetch only page 0, size 10, sorted by
    // name, with no paging control. Seeded "Starters" sorts last and drops off once 3 more exist.
    test.fail(true, 'F6.5-2: category sidebar shows only the first 10 categories, the rest are unreachable');
    const page = await asRole('ADMIN');
    const menus = new MenusPage(page);
    await menus.goto();
    for (const n of ['cap-1', 'cap-2', 'cap-3']) await menus.addCategory(tag(n));
    await expect(menus.categoryChip('Starters')).toBeVisible();
  });

  test('categories can be renamed', async () => {
    test.fixme(true, 'no UI; covered by Track B API tests: the sidebar has no rename control');
  });
  test('categories can be reordered', async () => {
    test.fixme(true, 'no UI; covered by Track B API tests: the sidebar is sorted by name, there is no reorder control');
  });
  test('a category with foods can be deleted (or is refused)', async () => {
    test.fixme(true, 'no UI; covered by Track B API tests: there is no category delete control');
  });
});

test.describe('category sidebar on a phone @p0 @flow-6.5', () => {
  test('the sidebar becomes a swipeable chip row at 390px', async ({ asRole }) => {
    const page = await asRole('ADMIN');
    await page.setViewportSize({ width: 390, height: 844 });
    const menus = new MenusPage(page);
    await menus.goto();
    const all = page.getByRole('button', { name: /All Items/ });
    await expect(all).toBeVisible();
    const row = all.locator('xpath=..');
    expect(await row.evaluate((el) => getComputedStyle(el).overflowX)).toBe('auto');
    const boxes = await row.getByRole('button').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
    expect(boxes.length).toBeGreaterThan(3);
    expect(new Set(boxes.map(Math.round)).size).toBe(1); // one line of chips
    expect(await row.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true); // more chips than fit: swipe
    // the page itself does not scroll sideways
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // swiping reveals the last chip
    await row.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
    await expect(row.getByRole('button').last()).toBeInViewport();
  });
});
