import { openPage } from '../support/settle';
import { expect, type Locator, type Page } from '@playwright/test';

// /admin/store/branches (Branches.jsx, BranchFormModal.jsx, BranchCard.jsx). Lists the branches of
// the logged-in user's own restaurant (fetchRestaurantId), so a super admin only sees "Restroly
// Platform" branches; tenant branches are managed by the tenant owner. Delete is a soft delete
// (card then shows "Deleted") behind window.confirm. The card's "more" menu button has no
// accessible name (a11y finding), so it is reached as the card's first button.
export class BranchesPage {
  constructor(private page: Page) {}

  async goto() {
    await openPage(this.page, '/admin/store/branches');
  }

  /** Active (not soft-deleted) branch cards whose name matches. */
  activeCards(match: RegExp | string): Locator {
    // one card per heading: its nearest ancestor that also holds the menu button. Never an outer
    // container, which could hold (and expose the buttons of) another, non-autotest branch.
    return this.page
      .getByRole('heading', { level: 4, name: match })
      .locator('xpath=ancestor::div[.//button][1]')
      .filter({ has: this.page.getByText('Active', { exact: true }) });
  }

  /** Returns the new branch id read from the create response. */
  async create(name: string): Promise<number> {
    await this.goto();
    await this.page.getByRole('button', { name: 'Add Branch' }).first().click();
    const dialog = this.page.getByRole('dialog');
    await dialog.getByPlaceholder('e.g., Main Branch, Downtown Outlet').fill(name);
    await dialog.getByPlaceholder('Street address, building number').fill('1 Test Street');
    await dialog.getByPlaceholder('e.g., Mumbai').fill('Mumbai');
    await dialog.getByPlaceholder('e.g., Maharashtra').fill('Maharashtra');
    await dialog.getByPlaceholder('e.g., 400001').fill('400001');
    const created = this.page.waitForResponse((r) => r.request().method() === 'POST' && /\/secure\/api\/v1\/branches$/.test(r.url()));
    await dialog.getByRole('button', { name: 'Add Branch' }).click();
    const body = await (await created).json();
    return Number(body.branchId ?? body.data?.branchId);
  }

  /** Fills and submits the add form; returns the HTTP status the browser got (no parsing). */
  async tryCreate(name: string): Promise<number> {
    await this.goto();
    await this.page.getByRole('button', { name: 'Add Branch' }).first().click();
    const dialog = this.page.getByRole('dialog');
    await dialog.getByPlaceholder('e.g., Main Branch, Downtown Outlet').fill(name);
    await dialog.getByPlaceholder('Street address, building number').fill('1 Test Street');
    await dialog.getByPlaceholder('e.g., Mumbai').fill('Mumbai');
    await dialog.getByPlaceholder('e.g., Maharashtra').fill('Maharashtra');
    await dialog.getByPlaceholder('e.g., 400001').fill('400001');
    const sent = this.page.waitForResponse((r) => r.request().method() === 'POST' && /\/secure\/api\/v1\/branches$/.test(r.url()));
    await dialog.getByRole('button', { name: 'Add Branch' }).click();
    return (await sent).status();
  }

  async deleteAll(match: RegExp): Promise<number> {
    await this.goto();
    let n = 0;
    while (await this.activeCards(match).count()) {
      const card = this.activeCards(match).first();
      const name = await card.getByRole('heading', { level: 4 }).innerText();
      await card.getByRole('button').first().click();
      this.page.once('dialog', (d) => d.accept());
      await this.page.getByRole('button', { name: 'Delete Branch' }).click();
      await expect(this.activeCards(name)).toHaveCount(0);
      n++;
    }
    return n;
  }

  // ---- form-level helpers for the edge-case specs ----
  dialog() { return this.page.getByRole('dialog'); }
  toast(text: string | RegExp) { return this.page.getByRole('status').filter({ hasText: text }).first(); }
  nameInput() { return this.dialog().getByPlaceholder('e.g., Main Branch, Downtown Outlet'); }
  submitButton() { return this.dialog().getByRole('button', { name: /^(Add|Update) Branch$/ }); }
  /** All cards (active or deleted) whose heading matches. */
  headings(match: RegExp | string) { return this.page.getByRole('heading', { level: 4, name: match }); }

  /** Whole card (header, details, footer) of the branch whose heading matches. */
  cardRoot(match: RegExp | string) { return this.headings(match).locator('xpath=ancestor::div[contains(@class,"rounded-2xl")][1]'); }

  async openAdd() {
    await this.page.getByRole('button', { name: 'Add Branch' }).first().click();
    await expect(this.dialog().locator('form')).toBeVisible();
  }
  /** Fills the address fields with valid values; the name only when given. */
  async fillForm(name?: string, o: { add1?: string; city?: string; state?: string; postal?: string } = {}) {
    const d = this.dialog();
    if (name !== undefined) await this.nameInput().fill(name);
    await d.getByPlaceholder('Street address, building number').fill(o.add1 ?? '1 Test Street');
    await d.getByPlaceholder('e.g., Mumbai').fill(o.city ?? 'Mumbai');
    await d.getByPlaceholder('e.g., Maharashtra').fill(o.state ?? 'Maharashtra');
    await d.getByPlaceholder('e.g., 400001').fill(o.postal ?? '400001');
  }
  /** Opens a card's "more" menu and chooses an entry. */
  async menu(name: RegExp | string, entry: 'Edit Branch' | 'Delete Branch' | 'Copy Address') {
    await this.activeCards(name).first().getByRole('button').first().click();
    await this.page.getByRole('button', { name: entry }).click();
  }
}
