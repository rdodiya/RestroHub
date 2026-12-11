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
}
