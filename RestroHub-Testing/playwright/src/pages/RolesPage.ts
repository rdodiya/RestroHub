import { expect, type Locator, type Page } from '@playwright/test';

// /admin/role-management (UserRoleManagement.jsx). Assignments table rows show name, email,
// restaurant, role; the revoke icon button's name comes from title="Revoke assignment".
// Bootstrap links roles through registration approval, so only revocation is needed here.
export class RolesPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('/admin/role-management', { waitUntil: 'networkidle' });
    await expect(this.page.getByRole('heading', { name: 'User Role Management' })).toBeVisible();
  }

  rows(match: RegExp | string): Locator {
    // match per element: row textContent glues name+email, which would defeat the token's lookbehind
    return this.page.getByRole('row').filter({ has: this.page.getByText(match) });
  }

  async revokeAll(match: RegExp): Promise<number> {
    await this.goto();
    let left: number;
    const start = (left = await this.rows(match).count());
    while (left > 0) {
      await this.rows(match).first().getByRole('button', { name: 'Revoke assignment' }).click();
      await this.page.getByRole('button', { name: 'Yes, Revoke' }).click();
      await expect(this.rows(match)).toHaveCount(--left); // an error toast keeps the row -> times out
    }
    return start;
  }

  // The form labels are not linked to the selects (no htmlFor; a11y finding), so selects are found
  // by their name attribute (form) or their "All ..." option (filters).
  private formSelect(name: 'userId' | 'restaurantId' | 'roleId') { return this.page.locator(`select[name="${name}"]`); }
  private filter(all: 'All Restaurants' | 'All Roles') {
    return this.page.getByRole('combobox').filter({ has: this.page.locator('option', { hasText: all }) });
  }
  searchBox() { return this.page.getByPlaceholder('Search user by name or email...'); }
  restaurantFilter() { return this.filter('All Restaurants'); }
  roleFilter() { return this.filter('All Roles'); }
  toast(text: string | RegExp) { return this.page.getByRole('status').filter({ hasText: text }); }
  emptyMessage() { return this.page.getByText('No role assignments found matching the search criteria.'); }

  /** Every assignment row currently shown (filters applied), excluding the empty-state row. */
  allRows(): Locator {
    return this.page.locator('tbody tr').filter({ has: this.page.getByRole('button', { name: 'Revoke assignment' }) });
  }

  /** Stat card value by its caption. */
  stat(caption: 'Total Assignments' | 'Users with Roles' | 'Active Restaurants'): Locator {
    return this.page.getByText(caption, { exact: true }).locator('xpath=following-sibling::p');
  }

  /** Fills the form; the user is picked by the email in the option text. Does not submit. */
  async fillForm(email: string, restaurant: string, role: 'Admin (Restaurant Owner)' | 'Manager' | 'Staff') {
    const value = await this.formSelect('userId').locator('option').filter({ hasText: `(${email})` }).getAttribute('value');
    await this.formSelect('userId').selectOption(value!);
    await this.formSelect('restaurantId').selectOption({ label: restaurant });
    await this.formSelect('roleId').selectOption({ label: role });
  }

  async assign(email: string, restaurant: string, role: 'Admin (Restaurant Owner)' | 'Manager' | 'Staff') {
    await this.fillForm(email, restaurant, role);
    await this.page.getByRole('button', { name: 'Assign Role' }).click();
  }

  async revoke(email: string, role: string | RegExp) {
    await this.rows(email).filter({ hasText: role }).getByRole('button', { name: 'Revoke assignment' }).click();
    await this.page.getByRole('button', { name: 'Yes, Revoke' }).click();
  }
}
