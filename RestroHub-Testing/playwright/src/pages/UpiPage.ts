import { expect, type Page } from '@playwright/test';

// /admin/upi-links (UPILinks.jsx, UPIFormModal.jsx). Works on the owner's default branch.
// The form has no label/input links (a11y finding), so fields are found by placeholder.
export class UpiPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('/admin/upi-links', { waitUntil: 'networkidle' });
  }
  dialog() { return this.page.getByRole('dialog'); }
  async open() {
    await this.goto();
    await this.page.getByRole('button', { name: 'Add UPI Link' }).click();
    await expect(this.dialog().getByText('Add UPI Link').first()).toBeVisible();
  }
  async fill(name: string, vpa: string) {
    await this.dialog().getByPlaceholder('e.g., Main Account, PhonePe Merchant').fill(name);
    await this.dialog().getByPlaceholder('yourname@paytm or 9876543210@ybl').fill(vpa);
  }
  submit() { return this.dialog().getByRole('button', { name: /^Add/ }).last(); }
  link(vpa: string) { return this.page.getByText(vpa, { exact: true }); }

  /** Adds a UPI link and waits until it is listed. */
  async add(name: string, vpa: string) {
    await this.open();
    await this.fill(name, vpa);
    await this.submit().click();
    await expect(this.dialog()).toHaveCount(0);
    await expect(this.link(vpa)).toBeVisible();
  }
}
