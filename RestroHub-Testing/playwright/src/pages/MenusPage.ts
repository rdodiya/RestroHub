import { expect, type Locator, type Page } from '@playwright/test';
import { BranchesPage } from './BranchesPage';

// /admin/menus (Menus.jsx + menuCard/*). Two tabs: "Food Items" (category sidebar + food grid) and
// "Menus" (one menu per branch, unique key; delete is soft and blocks re-create: KNOWN_ISSUES.md).
// Form labels are not tied to their inputs (a11y finding), so fields are found by placeholder.
// Categories and foods are NOT tenant-scoped (finding F6.10-1): the lists also hold other
// restaurants' rows, so tests find their own rows by their unique autotest name (search/filter).
export class MenusPage {
  constructor(private page: Page) {}

  dialog() { return this.page.getByRole('dialog'); }
  /** The dialog root is a zero-size wrapper (its panel is position:fixed), so "visible" is asked of the form. */
  dialogForm() { return this.dialog().locator('form'); }
  toast(text: string | RegExp) { return this.page.getByRole('status').filter({ hasText: text }).first(); }

  async goto() {
    await this.page.goto('/admin/menus', { waitUntil: 'networkidle' });
  }

  /** Owner creates a branch of their own (menus are unique per branch) and opens its Menus tab. */
  async openFreshBranch(name: string): Promise<number> {
    const id = await new BranchesPage(this.page).create(name);
    await this.goto();
    await this.page.getByRole('banner').getByRole('combobox').selectOption(String(id));
    await this.tab('Menus');
    return id;
  }

  async tab(name: 'Food Items' | 'Menus') {
    await this.page.getByRole('button', { name: new RegExp(`${name}$`) }).first().click();
  }

  // ---- menus ----
  menuCard(name: string | RegExp): Locator {
    return this.page.getByRole('heading', { level: 3, name, exact: typeof name === 'string' })
      .locator('xpath=ancestor::div[.//button[normalize-space()="Full View"]][1]');
  }
  createMenuButton() { return this.page.getByRole('main').getByRole('button', { name: /^Create Menu$|Create Your First Menu/ }).first(); }
  menuName() { return this.dialog().getByPlaceholder('e.g. Lunch Special, Weekend Brunch'); }
  menuDesc() { return this.dialog().getByPlaceholder('Describe what this menu offers...'); }
  menuSubmit() { return this.dialog().getByRole('button', { name: /^(Create|Update) Menu$/ }); }

  async openCreateMenu() {
    await this.createMenuButton().click();
    await expect(this.dialog().getByRole('heading', { name: 'Create New Menu' })).toBeVisible();
  }

  async fillMenu(name: string, desc?: string) {
    await this.menuName().fill(name);
    if (desc !== undefined) await this.menuDesc().fill(desc);
  }

  /** Create, wait for the dialog to close. */
  async createMenu(name: string, desc?: string) {
    await this.openCreateMenu();
    await this.fillMenu(name, desc);
    await this.menuSubmit().click();
    await expect(this.dialog()).toHaveCount(0);
    await expect(this.menuCard(name)).toBeVisible();
  }

  async editMenu(name: string, newName: string) {
    await this.menuCard(name).getByRole('button', { name: 'Edit', exact: true }).click();
    await expect(this.dialog().getByRole('heading', { name: 'Edit Menu' })).toBeVisible();
    await this.menuName().fill(newName);
    await this.menuSubmit().click();
  }

  /** Deletes through the card's trash button (no accessible name: last button of the card) and the confirm. */
  async deleteMenu(name: string | RegExp) {
    this.page.once('dialog', (d) => d.accept());
    await this.menuCard(name).getByRole('button').last().click();
    await expect(this.menuCard(name)).toHaveCount(0);
  }

  // ---- categories ----
  /** Chip text is "<name> <food count>"; a string is matched whole so a name never matches a longer one. */
  categoryChip(name: string | RegExp) {
    const re = typeof name === 'string' ? new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\d+$`) : name;
    return this.page.getByRole('button', { name: re }).filter({ has: this.page.locator('span.font-medium') });
  }
  addCategoryButton() { return this.page.getByRole('button', { name: 'Add Category' }).first(); }
  categoryName() { return this.dialog().getByPlaceholder('e.g. Starters'); }
  categoryDesc() { return this.dialog().getByPlaceholder('Describe this category...'); }
  categorySubmit() { return this.dialog().getByRole('button', { name: 'Add Category' }); }

  async openAddCategory() {
    await this.addCategoryButton().click();
    await expect(this.dialog().getByRole('heading', { name: 'Add Category' })).toBeVisible();
  }

  async addCategory(name: string, desc?: string) {
    await this.openAddCategory();
    await this.categoryName().fill(name);
    if (desc !== undefined) await this.categoryDesc().fill(desc);
    await this.categorySubmit().click();
    await expect(this.dialog()).toHaveCount(0);
    await this.refreshCategories();
    await expect(this.categoryChip(name)).toBeVisible();
  }

  /** The sidebar only loads on mount; its refresh icon button is the one next to the heading. */
  async refreshCategories() {
    await this.page.getByRole('heading', { name: 'Categories' }).locator('xpath=following-sibling::button').click();
  }

  // ---- foods ----
  foodCard(name: string | RegExp): Locator {
    return this.page.getByRole('heading', { level: 3, name, exact: typeof name === 'string' })
      .locator('xpath=ancestor::div[.//button[normalize-space()="Edit"]][1]');
  }
  addItemButton() { return this.page.getByRole('button', { name: 'Add Item' }); }
  searchBox() { return this.page.getByPlaceholder('Search menu items...'); }
  foodName() { return this.dialog().getByPlaceholder('e.g. Paneer Tikka, Chicken Biryani'); }
  foodPrice() { return this.dialog().getByPlaceholder('250.00'); }
  foodDesc() { return this.dialog().getByPlaceholder('Describe the food item, ingredients, taste...'); }
  foodCategory() { return this.dialog().getByRole('combobox'); }
  foodImageUrl() { return this.dialog().getByPlaceholder('https://example.com/food-image.jpg'); }
  foodImageFile() { return this.dialog().locator('input[type=file]'); }
  vegSwitch() { return this.dialog().getByRole('switch').first(); }
  availableSwitch() { return this.dialog().getByRole('switch').nth(1); }
  foodSubmit() { return this.dialog().getByRole('button', { name: /^(Add|Update) Item$/ }); }

  async openAddFood() {
    await this.addItemButton().click();
    await expect(this.dialog().getByRole('heading', { name: 'Add Menu Item' })).toBeVisible();
  }

  async fillFood(f: { name?: string; price?: string; category?: string; desc?: string }) {
    if (f.name !== undefined) await this.foodName().fill(f.name);
    if (f.price !== undefined) await this.foodPrice().fill(f.price);
    if (f.desc !== undefined) await this.foodDesc().fill(f.desc);
    if (f.category) await this.foodCategory().selectOption({ label: f.category });
  }

  /** Finds a food by (unique) name through the search box. */
  async findFood(name: string) {
    await this.searchBox().fill(name);
    await expect(this.foodCard(name)).toBeVisible();
  }

  async addFood(f: { name: string; price: string; category: string; desc?: string }) {
    await this.openAddFood();
    await this.fillFood(f);
    await this.foodSubmit().click();
    await expect(this.dialog()).toHaveCount(0);
    await this.findFood(f.name);
  }

  /** Owner side: the food card shows "Unavailable" (after Hide, or when created unavailable). */
  async expectUnavailable(name: string) {
    await expect(this.foodCard(name)).toContainText('Unavailable');
  }

  async deleteFood(name: string) {
    this.page.once('dialog', (d) => d.accept());
    await this.foodCard(name).getByRole('button', { name: `Delete ${name}` }).click();
    await expect(this.foodCard(name)).toHaveCount(0);
  }
}
