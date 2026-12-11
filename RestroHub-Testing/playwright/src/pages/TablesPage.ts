import { expect, type Page } from '@playwright/test';

// /admin/store/branches/:branchId/tables (Tables.jsx, TableFormModal.jsx). Only what the orders
// specs need: add a table and read its id from the create response.
export class TablesPage {
  constructor(private page: Page) {}

  async goto(branchId: number) {
    await this.page.goto(`/admin/store/branches/${branchId}/tables`, { waitUntil: 'networkidle' });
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
}
