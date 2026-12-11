import { expect, type Locator, type Page } from '@playwright/test';

// /admin/registration-requests (RegistrationRequests.jsx): one <li> per verified sign-up, showing
// "name (email)". Join requests have a role <select>; new-restaurant requests do not.
export class RegistrationsPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('/admin/registration-requests', { waitUntil: 'networkidle' });
    await expect(this.page.getByRole('heading', { name: 'Registration Requests' })).toBeVisible();
  }

  rows(match: RegExp | string): Locator {
    // match per element: li textContent glues name+email, which would defeat the token's lookbehind
    return this.page.getByRole('listitem').filter({ has: this.page.getByText(match) });
  }

  async approve(email: string, role?: 'ADMIN' | 'MANAGER' | 'STAFF') {
    await this.goto();
    const row = this.rows(`(${email})`);
    if (role) await row.getByRole('combobox').selectOption(role);
    await row.getByRole('button', { name: 'Approve' }).click();
    await expect(row).toHaveCount(0);
  }

  refreshButton() { return this.page.getByRole('button', { name: 'Refresh' }); }
  emptyMessage() { return this.page.getByText('No pending requests.'); }
  toast(text: string | RegExp) { return this.page.getByRole('status').filter({ hasText: text }); }

  async approveButton(email: string) { return this.rows(`(${email})`).getByRole('button', { name: 'Approve' }); }

  /** Opens the reason box, types the note and confirms. Does not wait for the outcome. */
  async rejectOne(email: string, note?: string) {
    const row = this.rows(`(${email})`);
    await row.getByRole('button', { name: 'Reject' }).click();
    if (note) await row.getByPlaceholder('Reason (optional, included in the email)').fill(note);
    await row.getByRole('button', { name: 'Confirm reject' }).click();
  }

  /** Rejecting blocks login ("Your registration was rejected"); it is the only removal the UI offers. */
  async rejectAll(match: RegExp): Promise<number> {
    await this.goto();
    let left: number;
    const start = (left = await this.rows(match).count());
    while (left > 0) {
      const row = this.rows(match).first();
      await row.getByRole('button', { name: 'Reject' }).click();
      await row.getByRole('button', { name: 'Confirm reject' }).click();
      await expect(this.rows(match)).toHaveCount(--left); // an error toast keeps the row -> times out
    }
    return start;
  }
}
