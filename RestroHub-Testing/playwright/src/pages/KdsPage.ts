import type { Locator, Page } from '@playwright/test';

// /admin/kds (KitchenDisplaySystem.jsx, KanbanBoard.jsx, kds/OrderCard.jsx). Tickets show the table,
// order id, an age badge ("12m") and the items, but not the customer name, so tests find their
// ticket by its (unique) food name or order note.
export class KdsPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('/admin/kds', { waitUntil: 'networkidle' });
  }

  ticket(text: string | RegExp): Locator {
    return this.page.locator('div.rounded-xl.border-2').filter({ hasText: text });
  }
  column(name: 'Pending' | 'Preparing' | 'Ready'): Locator {
    return this.page.getByRole('heading', { name, exact: true }).locator('xpath=ancestor::div[contains(@class,"rounded-xl")][1]');
  }
  /** "12m" badge of a ticket. */
  age(text: string | RegExp) { return this.ticket(text).locator('span').filter({ hasText: /^-?\d+m$/ }); }
  startCooking(text: string | RegExp) { return this.ticket(text).getByRole('button', { name: 'Start Cooking' }); }
  markReady(text: string | RegExp) { return this.ticket(text).getByRole('button', { name: 'Mark Ready' }); }
  liveIndicator() { return this.page.getByText(/Live Sync Active|Polling every 15s/); }
  refresh() { return this.page.getByRole('button', { name: 'Refresh' }); }
}
