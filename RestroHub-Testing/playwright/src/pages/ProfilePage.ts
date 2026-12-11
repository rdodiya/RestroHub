import { expect, type Locator, type Page } from '@playwright/test';

// /admin/profile (Profile.jsx, profileComponents/*). Form labels are not tied to their inputs
// (a11y finding), so inputs are found by placeholder (personal) or as the label's wrapper (security);
// the show/hide eye buttons carry no accessible name, so each is the only button of its field.
export class ProfilePage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('/admin/profile', { waitUntil: 'networkidle' });
    await expect(this.card()).toBeVisible();
  }

  card(): Locator {
    return this.page.getByRole('heading', { name: 'Personal Information' }).locator('xpath=ancestor::div[contains(@class,"rounded-2xl")][1]');
  }
  toast(text: string | RegExp) { return this.page.getByRole('status').filter({ hasText: text }).first(); }

  // personal info
  editButton() { return this.card().getByRole('button', { name: 'Edit' }); }
  firstName() { return this.card().getByPlaceholder('First name'); }
  lastName() { return this.card().getByPlaceholder('Last name'); }
  phone() { return this.card().getByPlaceholder('9876543210'); }
  save() { return this.card().getByRole('button', { name: 'Save Changes' }); }
  cancel() { return this.card().getByRole('button', { name: 'Cancel' }); }
  /** View-mode value next to a label ("First Name", "Phone", ...). */
  view(label: string): Locator { return this.card().getByText(label, { exact: true }).locator('xpath=following-sibling::p[1]'); }

  async startEdit() {
    await this.editButton().click();
    await expect(this.firstName()).toBeVisible();
  }
  async fillAndSave(o: { first?: string; last?: string; phone?: string }) {
    await this.startEdit();
    if (o.first !== undefined) await this.firstName().fill(o.first);
    if (o.last !== undefined) await this.lastName().fill(o.last);
    if (o.phone !== undefined) await this.phone().fill(o.phone);
    await this.save().click();
  }

  // overview (sidebar)
  overviewCard(): Locator {
    return this.page.getByRole('heading', { name: 'Overview' }).locator('xpath=ancestor::div[contains(@class,"rounded-2xl")][1]');
  }
  overview(label: "Today's Orders" | 'Pending' | 'Active Tables' | 'Branches'): Locator {
    return this.overviewCard().getByText(label, { exact: true }).locator('xpath=preceding-sibling::p[1]');
  }

  // security
  async openSecurity() {
    await this.page.getByRole('button', { name: 'Security', exact: true }).click();
    await expect(this.page.getByRole('heading', { name: 'Change Password' })).toBeVisible();
  }
  private wrap(label: string) { return this.page.getByText(label, { exact: true }).locator('xpath=..'); }
  pwField(label: 'Current Password' | 'New Password' | 'Confirm New Password'): Locator { return this.wrap(label).locator('input'); }
  pwToggle(label: 'Current Password' | 'New Password' | 'Confirm New Password'): Locator { return this.wrap(label).locator('button'); }
  pwError(label: 'Current Password' | 'New Password' | 'Confirm New Password'): Locator { return this.wrap(label).locator('p[id^="err-"]'); }
  updatePassword() { return this.page.getByRole('button', { name: 'Update Password' }); }
  strength() { return this.page.getByText(/^Strength:/); }

  /** Fills the three fields and presses Update Password (no wait). */
  async submitPassword(current: string, next: string, confirm = next) {
    await this.pwField('Current Password').fill(current);
    await this.pwField('New Password').fill(next);
    await this.pwField('Confirm New Password').fill(confirm);
    await this.updatePassword().click();
  }
}
