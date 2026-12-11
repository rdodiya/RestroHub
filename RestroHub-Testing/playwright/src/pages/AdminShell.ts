import { expect, type Page } from '@playwright/test';

// Header.jsx: the profile button has no accessible name (a11y finding), so it is found as the
// header button that holds the user's email; the dropdown then offers "Sign Out".
export class AdminShell {
  constructor(private page: Page) {}

  async expectLoaded() {
    await expect(this.page.getByRole('complementary')).toBeVisible();
  }

  async logout(email: string) {
    await this.page.getByRole('banner').getByRole('button').filter({ hasText: email }).click();
    await this.page.getByRole('button', { name: 'Sign Out' }).click();
    await expect(this.page).toHaveURL(/\/login$/);
  }

  /** In-app navigation (no full reload), like a user clicking the sidebar. */
  async openFromSidebar(name: string | RegExp) {
    await this.page.getByRole('complementary').getByRole('link', { name }).first().click();
  }
}
