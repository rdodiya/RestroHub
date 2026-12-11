import { openPage } from '../support/settle';
import { expect, type Page } from '@playwright/test';

// /admin/store/branches/:branchId/tables (Tables.jsx, TableFormModal.jsx). Only what the orders
// specs need: add a table and read its id from the create response.
export class TablesPage {
  constructor(private page: Page) {}

  async goto(branchId: number) {
    await openPage(this.page, `/admin/store/branches/${branchId}/tables`);
  }

  card(number: number) {
    return this.page.getByText(`Table ${number}`, { exact: true });
  }

  /** Adds table `number` (4 seats) unless it is already listed; returns its id (from the create response). */
  async add(branchId: number, number: number): Promise<number | undefined> {
    await this.goto(branchId);
    if (await this.card(number).count()) return undefined;
    await this.page.getByRole('button', { name: 'Add Table' }).first().click();
    const dialog = this.page.getByRole('dialog');
    await dialog.getByPlaceholder('9').fill(String(number));
    await dialog.getByPlaceholder('4').fill('4');
    const created = this.page.waitForResponse((r) => r.request().method() === 'POST' && /\/branches\/\d+\/tables$/.test(r.url()));
    await dialog.getByRole('button', { name: /^(Add|Save|Create)/ }).last().click();
    const id = Number((await (await created).json()).tableId);
    await expect(this.card(number)).toBeVisible();
    return id;
  }

  /** Owner deletes table `number` (the server only deactivates it, so its QR stops working). */
  async remove(number: number) {
    this.page.once('dialog', (d) => d.accept());
    const card = this.page.locator('div.overflow-hidden.rounded-2xl').filter({ has: this.card(number) });
    await card.getByTitle('Delete').click();
    await expect(this.card(number)).toHaveCount(0);
  }

  /** Opens the QR dialog of table `number` (or the Counter QR) and returns the URL it encodes, as a path + query. */
  async qrUrl(which: number | 'counter'): Promise<string> {
    if (which === 'counter') await this.page.getByRole('button', { name: 'Counter QR' }).click();
    else await this.card(which).click();
    const dialog = this.page.getByRole('dialog');
    const url = await dialog.locator('p.truncate').filter({ hasText: '/Restrohub/' }).innerText();
    await this.page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    const u = new URL(url);
    return u.pathname + u.search;
  }

  // ---- form-level helpers for the edge-case specs ----
  dialog() { return this.page.getByRole('dialog'); }
  toast(text: string | RegExp) { return this.page.getByRole('status').filter({ hasText: text }).first(); }
  numberInput() { return this.dialog().getByPlaceholder('9'); }
  capacityInput() { return this.dialog().getByPlaceholder('4'); }
  submitButton() { return this.dialog().getByRole('button', { name: /^(Add|Update) Table$/ }); }
  cardBox(number: number) { return this.page.locator('div.overflow-hidden.rounded-2xl').filter({ has: this.card(number) }); }

  async openAdd() {
    await this.page.getByRole('button', { name: 'Add Table' }).first().click();
    await expect(this.dialog().locator('form')).toBeVisible();
  }
  /** Opens the add form, fills it and presses the button; returns the create/update response when the browser sends one. */
  async fillAndSubmit(number: string, capacity: string) {
    await this.numberInput().fill(number);
    await this.capacityInput().fill(capacity);
    await this.submitButton().click();
  }
  async openEdit(number: number) {
    await this.cardBox(number).getByTitle('Edit').click();
    await expect(this.dialog().locator('form')).toBeVisible();
  }
}
