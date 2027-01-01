import { expect, type Locator, type Page } from '@playwright/test';

// /admin/subscriptions (SubscriptionManagement.jsx), super admin only. Tabs: Plans, Features,
// Restaurant Assignment. The assignment form has no labels (placeholders only) and takes a
// duration in months, never dates: the end date is always start + duration.
export class SubscriptionsPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('/admin/subscriptions', { waitUntil: 'networkidle' });
    await expect(this.page.getByRole('heading', { name: 'Subscription Management' })).toBeVisible();
  }

  tab(name: 'Plans' | 'Features' | 'Restaurant Assignment'): Locator {
    return this.page.getByRole('button', { name, exact: true });
  }
  toast(text: string | RegExp) { return this.page.getByRole('status').filter({ hasText: text }); }

  restaurantId() { return this.page.getByPlaceholder('Restaurant ID'); }
  duration() { return this.page.getByPlaceholder('Duration in months'); }
  planSelect() { return this.page.getByRole('main').getByRole('combobox'); } // header also has a select
  assignButton() { return this.page.getByRole('button', { name: 'Assign', exact: true }); }

  /** "Plan: Pro" etc. in the Current Subscription card. */
  field(label: 'Restaurant' | 'Status' | 'Plan' | 'Auto renew' | 'Start' | 'End'): Locator {
    return this.page.locator('p').filter({ has: this.page.locator('span', { hasText: new RegExp(`^${label}:$`) }) });
  }

  async openAssignment() {
    await this.tab('Restaurant Assignment').click();
    await expect(this.page.getByRole('heading', { name: 'Assign Plan' })).toBeVisible();
  }

  async assign(restaurantId: number, plan: string, months = 1) {
    await this.restaurantId().fill(String(restaurantId));
    await this.planSelect().selectOption({ label: plan });
    await this.duration().fill(String(months));
    await this.assignButton().click();
  }

  async viewCurrent(restaurantId: number) {
    await this.restaurantId().fill(String(restaurantId));
    await this.page.getByRole('button', { name: 'View Current' }).click();
  }
}
