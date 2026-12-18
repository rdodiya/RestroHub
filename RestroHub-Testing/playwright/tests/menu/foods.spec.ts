import { test, expect, assertNoLoginRedirect } from '../../src/support/fixtures';
import { MenusPage } from '../../src/pages/MenusPage';
import { stubs } from '../../src/support/stubs';
import { tag, createSharedCategory, forgetRefusedSave } from './shared';
import { deleteCategoriesByLabel } from '../../src/support/db';

// Flow 6.5, food items. All tests share one category created in beforeAll (see shared.ts).
// Foods are found by their unique name through the search box (the catalog is shared, F6.10-1).
const CAT = tag('food-cat');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

test.describe('food items @p0 @flow-6.5', () => {
  test.beforeAll(async ({ browser, baseURL }) => {
    await createSharedCategory(browser, baseURL, CAT);
  });
  // see categories.spec.ts: keep page 0 of the shared category list free for the other specs' catalogs
  test.afterAll(() => { deleteCategoriesByLabel(process.env.RH_RUN_ID!, 'food-'); });


  async function open(asRole: (r: 'ADMIN') => Promise<import('@playwright/test').Page>) {
    const page = await asRole('ADMIN');
    await stubs.cloudinary(page);
    const menus = new MenusPage(page);
    await menus.goto();
    return { page, menus };
  }

  test('add and edit a food item @smoke', async ({ asRole }) => {
    const { page, menus } = await open(asRole);
    const name = tag('food-a');
    await menus.addFood({ name, price: '250', category: CAT, desc: 'creamy' });
    const card = menus.foodCard(name);
    await expect(card).toContainText('Rs. 250');
    await expect(card).toContainText('Veg');
    await expect(card).toContainText('Available');

    // edit: stays on the page, never /login
    await card.getByRole('button', { name: 'Edit', exact: true }).click();
    await expect(menus.dialog().getByRole('heading', { name: 'Edit Menu Item' })).toBeVisible();
    await menus.foodName().fill(tag('food-a2'));
    await menus.foodPrice().fill('199.5');
    await menus.foodSubmit().click();
    await expect(menus.dialog()).toHaveCount(0);
    await menus.findFood(tag('food-a2'));
    await expect(menus.foodCard(tag('food-a2'))).toContainText('199.5');
    await expect(page).toHaveURL(/\/admin\/menus$/);
    await assertNoLoginRedirect(page);
  });

  test('delete asks for confirmation; dismissing keeps the item', async ({ asRole }) => {
    const { menus, page } = await open(asRole);
    const name = tag('food-keep');
    await menus.addFood({ name, price: '25', category: CAT });
    page.once('dialog', (d) => { expect(d.message()).toContain(name); void d.dismiss(); });
    await menus.foodCard(name).getByRole('button', { name: `Delete ${name}` }).click();
    await expect(menus.foodCard(name)).toBeVisible();
  });

  test('deleting a food item removes it', async ({ asRole, consoleGuard }) => {
    // F6.5-3: FoodServiceImpl deletes through @SQLDelete "SET is_delete = true"; SQL Server has no
    // `true` literal, so on the SQL Server test database DELETE answers 500 and the item stays.
    // (PostgreSQL, the product's database, accepts it.)
    test.fail(true, 'F6.5-3: food delete returns 500 on SQL Server (@SQLDelete uses the literal true)');
    const { menus, page } = await open(asRole);
    const name = tag('food-del');
    await menus.addFood({ name, price: '25', category: CAT });
    await menus.deleteFood(name);
    await page.reload({ waitUntil: 'networkidle' });
    await menus.searchBox().fill(name);
    await expect(page.getByText('No items found')).toBeVisible();
    forgetRefusedSave(consoleGuard);
    consoleGuard.splice(0, consoleGuard.length, ...consoleGuard.filter((m) => !/Failed to delete/.test(m)));
  });

  test('a failed delete tells the user, keeps the item and never goes to /login', async ({ asRole, consoleGuard }) => {
    const { menus, page } = await open(asRole);
    const name = tag('food-delfail');
    await menus.addFood({ name, price: '25', category: CAT });
    await page.route(/\/secure\/api\/v1\/foods\/\d+$/, (r) =>
      r.request().method() === 'DELETE' ? r.fulfill({ status: 500, contentType: 'application/json', body: '{}' }) : r.fallback());
    page.once('dialog', (d) => d.accept());
    await menus.foodCard(name).getByRole('button', { name: `Delete ${name}` }).click();
    await expect(page.getByText('Failed to delete food item').first()).toBeVisible();
    await expect(menus.foodCard(name)).toBeVisible();
    await assertNoLoginRedirect(page);
    forgetRefusedSave(consoleGuard);
    consoleGuard.splice(0, consoleGuard.length, ...consoleGuard.filter((m) => !/Failed to delete/.test(m)));
  });

  test('non-veg and unavailable flags show on the card', async ({ asRole }) => {
    const { menus } = await open(asRole);
    const name = tag('food-flags');
    await menus.openAddFood();
    await menus.fillFood({ name, price: '120', category: CAT });
    await menus.vegSwitch().click();
    await menus.availableSwitch().click();
    await expect(menus.vegSwitch()).toHaveAttribute('aria-checked', 'false');
    await expect(menus.availableSwitch()).toHaveAttribute('aria-checked', 'false');
    await menus.foodSubmit().click();
    await menus.findFood(name);
    const card = menus.foodCard(name);
    await expect(card).toContainText('Non-veg');
    await expect(card).toContainText('Unavailable');
  });

  test('availability toggle hides and shows the item and survives a reload', async ({ asRole }) => {
    const { page, menus } = await open(asRole);
    const name = tag('food-toggle');
    await menus.addFood({ name, price: '60', category: CAT });
    const card = menus.foodCard(name);
    await card.getByRole('button', { name: 'Hide' }).click();
    await expect(card).toContainText('Unavailable');
    await page.reload({ waitUntil: 'networkidle' });
    await menus.findFood(name);
    await expect(menus.foodCard(name)).toContainText('Unavailable');
    await menus.foodCard(name).getByRole('button', { name: 'Show' }).click();
    await expect(menus.foodCard(name)).toContainText('Available');
    await expect(menus.foodCard(name)).not.toContainText('Unavailable');
  });

  test('search finds by name and says so when nothing matches', async ({ asRole }) => {
    const { page, menus } = await open(asRole);
    const name = tag('food-find');
    await menus.addFood({ name, price: '80', category: CAT });
    await menus.searchBox().fill(tag('no-such-food'));
    await expect(page.getByText(`No results for "${tag('no-such-food')}"`)).toBeVisible();
    await menus.searchBox().fill(name.toUpperCase());
    await expect(menus.foodCard(new RegExp(name, 'i'))).toBeVisible(); // case-insensitive
    await page.getByRole('button', { name: 'Clear' }).click();
    await expect(menus.searchBox()).toHaveValue('');
  });

  test('category filter lists only that category and its count matches', async ({ asRole }) => {
    const { page, menus } = await open(asRole);
    const name = tag('food-filter');
    await menus.addFood({ name, price: '90', category: CAT });
    await menus.refreshCategories();
    await menus.searchBox().clear();
    await menus.categoryChip(CAT).click();
    await expect(menus.foodCard(name)).toBeVisible();
    // every card on screen belongs to this category: other restaurants' foods are not in it
    await expect(page.getByText(/Showing \d+ of \d+ items/)).toBeVisible();
    const n = await menus.foodCard(/autotest-/).count();
    await expect(menus.categoryChip(CAT)).toContainText(String(n));
    await menus.categoryChip(/All Items/).click();
    await menus.findFood(name);
  });

  test('prices: 0, negative, too big and too many decimals are refused with no request', async ({ asRole }) => {
    const { page, menus } = await open(asRole);
    const posts: string[] = [];
    page.on('request', (r) => r.method() === 'POST' && /\/foods$/.test(r.url()) && posts.push(r.url()));
    await menus.openAddFood();
    await menus.fillFood({ name: tag('food-price'), category: CAT });
    for (const [price, flag] of [['0', 'rangeUnderflow'], ['-5', 'rangeUnderflow'], ['10000', 'rangeOverflow'], ['99999999999', 'rangeOverflow'], ['12.345', 'stepMismatch']] as const) {
      await menus.foodPrice().fill(price);
      await menus.foodSubmit().click();
      expect(await menus.foodPrice().evaluate((el: HTMLInputElement, f) => (el.validity as any)[f], flag), `${price} -> ${flag}`).toBe(true);
      await expect(menus.dialogForm()).toBeVisible();
    }
    expect(posts).toEqual([]);
    await assertNoLoginRedirect(page);
  });

  for (const [price, shown] of [['0.01', '0.01'], ['9999.99', '9999.99'], ['12.5', '12.5'], ['12.50', '12.5']] as const) {
    test(`price ${price} is accepted and shown as Rs. ${shown}`, async ({ asRole }) => {
      const { menus } = await open(asRole);
      const name = tag(`food-p${price.replace('.', '-')}`);
      await menus.addFood({ name, price, category: CAT });
      await expect(menus.foodCard(name)).toContainText(`Rs. ${shown}`);
    });
  }

  test('comma formats: the number field drops the comma, so 1,250 means 1250', async ({ asRole }) => {
    const { menus } = await open(asRole);
    await menus.openAddFood();
    await menus.foodPrice().pressSequentially('1,250');
    await expect(menus.foodPrice()).toHaveValue('1250');
    await menus.foodPrice().clear();
    await menus.foodPrice().pressSequentially('12,5'); // European decimal comma: silently becomes 125
    await expect(menus.foodPrice()).toHaveValue('125');
  });

  test('required fields: name, category and whitespace-only name give messages', async ({ asRole }) => {
    const { page, menus } = await open(asRole);
    const posts: string[] = [];
    page.on('request', (r) => r.method() === 'POST' && /\/foods$/.test(r.url()) && posts.push(r.url()));
    await menus.openAddFood();
    await menus.fillFood({ name: '    ', price: '10', category: CAT });
    await menus.foodSubmit().click();
    await expect(menus.dialog().getByText('Food item name is required.')).toBeVisible();
    await menus.foodName().fill('a');
    await menus.foodSubmit().click();
    await expect(menus.dialog().getByText('Name must be at least 2 characters.')).toBeVisible();
    await menus.foodName().fill('a'.repeat(101));
    await menus.foodSubmit().click();
    await expect(menus.dialog().getByText('Name must be 100 characters or less.')).toBeVisible();
    await menus.foodName().fill(tag('food-nocat'));
    await menus.foodCategory().evaluate((el: HTMLSelectElement) => { el.selectedIndex = 0; });
    await menus.foodSubmit().click(); // native "required" on the select
    expect(await menus.foodCategory().evaluate((el: HTMLSelectElement) => el.validity.valueMissing)).toBe(true);
    expect(posts).toEqual([]);
  });

  test('double-click on Add Item gives one food item', async ({ asRole, consoleGuard }) => {
    const { menus } = await open(asRole);
    const name = tag('food-dbl');
    await menus.openAddFood();
    await menus.fillFood({ name, price: '33', category: CAT });
    await menus.foodSubmit().dblclick();
    await expect(menus.dialog()).toHaveCount(0);
    await menus.findFood(name);
    await expect(menus.foodCard(name)).toHaveCount(1);
    forgetRefusedSave(consoleGuard);
  });

  test('nasty name and description render as plain text and never run', async ({ asRole }) => {
    const { page, menus } = await open(asRole);
    const dialogs: string[] = [];
    page.on('dialog', (d) => { dialogs.push(d.message()); void d.dismiss(); });
    const name = `${tag('food-x')} <script>alert(1)</script>`;
    await menus.addFood({ name, price: '15', category: CAT, desc: `<img src=x onerror=alert(2)> ' OR 1=1 -- 🍕 مرحبا` });
    await expect(menus.foodCard(name)).toContainText('<script>alert(1)</script>');
    await expect(page.locator('main script')).toHaveCount(0);
    await expect(page.locator('main img[src="x"]')).toHaveCount(0);
    expect(dialogs).toEqual([]);
  });

  test('emoji and Arabic text in a food name survive a save', async ({ asRole }) => {
    test.fail(true, 'F6.5-4: non-Latin text is stored as "?" on SQL Server (varchar columns)');
    const { menus } = await open(asRole);
    const name = `${tag('food-u')} 🍕 مرحبا`;
    await menus.addFood({ name, price: '15', category: CAT }); // finds the card by its exact name
  });

  test('add with an image URL shows the picture on the card', async ({ asRole }) => {
    const { page, menus } = await open(asRole);
    const name = tag('food-img');
    await menus.openAddFood();
    await menus.fillFood({ name, price: '45', category: CAT });
    await menus.foodImageUrl().fill('https://res.cloudinary.com/stub/image/upload/stub.png');
    await menus.foodSubmit().click();
    await menus.findFood(name);
    await expect(page.getByRole('main').getByRole('img', { name, exact: true })).toBeVisible();
  });

  test('image upload: wrong type and oversize files are refused with a message', async ({ asRole }) => {
    const { menus } = await open(asRole);
    await menus.openAddFood();
    await menus.foodImageFile().setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
    await expect(menus.dialog().getByText('Upload a PNG, JPG, WEBP, or GIF image.')).toBeVisible();
    await menus.foodImageFile().setInputFiles({ name: 'doc.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') });
    await expect(menus.dialog().getByText('Upload a PNG, JPG, WEBP, or GIF image.')).toBeVisible();
    await menus.foodImageFile().setInputFiles({ name: 'big.png', mimeType: 'image/png', buffer: Buffer.alloc(5 * 1024 * 1024 + 1) });
    await expect(menus.dialog().getByText('Image size must be 5MB or less.')).toBeVisible();
    await expect(menus.dialog().getByRole('img', { name: 'Food' })).toHaveCount(0); // nothing was kept
  });

  test('image upload: a valid file shows a preview; cancel sends nothing', async ({ asRole }) => {
    const { page, menus } = await open(asRole);
    const posts: string[] = [];
    page.on('request', (r) => r.method() === 'POST' && /\/foods$/.test(r.url()) && posts.push(r.url()));
    await menus.openAddFood();
    await menus.foodImageFile().setInputFiles({ name: 'dish.png', mimeType: 'image/png', buffer: PNG });
    await expect(menus.dialog().getByRole('img', { name: 'Food' })).toBeVisible();
    await expect(menus.foodImageUrl()).toBeDisabled(); // a file replaces the URL field
    await menus.dialog().getByRole('button', { name: 'Cancel' }).click();
    await expect(menus.dialog()).toHaveCount(0);
    await menus.openAddFood();
    await expect(menus.dialog().getByRole('img', { name: 'Food' })).toHaveCount(0); // form was reset
    expect(posts).toEqual([]);
  });

  test('image upload failure shows the message, keeps the form and never goes to /login', async ({ asRole, consoleGuard }) => {
    const { page, menus } = await open(asRole);
    // the backend uploads to Cloudinary; the save is refused here so the real service is never called
    await page.route(/\/secure\/api\/v1\/foods$/, (r) =>
      r.request().method() === 'POST'
        ? r.fulfill({ status: 502, contentType: 'application/json', body: '{"message":"Image upload failed"}' })
        : r.fallback());
    await menus.openAddFood();
    await menus.fillFood({ name: tag('food-upload'), price: '70', category: CAT });
    await menus.foodImageFile().setInputFiles({ name: 'dish.png', mimeType: 'image/png', buffer: PNG });
    await menus.foodSubmit().click();
    await expect(menus.dialog().getByText('Image upload failed')).toBeVisible();
    await expect(menus.dialogForm()).toBeVisible();
    await expect(menus.foodName()).toHaveValue(tag('food-upload')); // nothing typed is lost
    await assertNoLoginRedirect(page);
    forgetRefusedSave(consoleGuard);
  });
});
