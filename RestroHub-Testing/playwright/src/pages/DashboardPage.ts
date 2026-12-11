import type { Locator, Page } from '@playwright/test';
import { OrdersPage } from './OrdersPage';

// /admin/dashboard (Dashboard.jsx, cards/StatsSection.jsx, cards/LiveOrders.jsx). Stat cards are
// <p>title</p><p>value</p> pairs; a card whose figure the API omits is not rendered at all.
export class DashboardPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('/admin/dashboard', { waitUntil: 'networkidle' });
  }

  /** The card grid (other widgets also print words like "Pending"). */
  grid() { return this.page.locator('div.grid').filter({ has: this.page.getByText("Today's Orders", { exact: true }) }).last(); }
  title(name: string) { return this.grid().getByText(name, { exact: true }); }
  value(name: string): Locator { return this.title(name).locator('xpath=following-sibling::p[1]'); }
  /** Whole card (icon + title + value), for layout checks. */
  statCard(name: string): Locator { return this.title(name).locator('xpath=ancestor::div[contains(@class,"rounded-2xl")][1]'); }
  feed() { return this.page.getByRole('heading', { name: 'Live Orders Feed' }).locator('xpath=ancestor::div[contains(@class,"rounded-2xl")][1]'); }
  feedCard(customer: string) { return this.feed().locator('div.rounded-2xl.border-gray-100').filter({ hasText: customer }); }
  orders() { return new OrdersPage(this.page); }
}
