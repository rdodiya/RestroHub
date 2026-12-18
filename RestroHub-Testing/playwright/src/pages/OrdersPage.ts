import { expect, type Locator, type Page } from '@playwright/test';

// /admin/orders (Orders.jsx + orderComponents/*). The "Create New Order" panel is inline (no
// dialog). Quantities have no input: +/- buttons only (minus at 1 removes the line), and the
// +/- buttons carry no accessible name (a11y finding), so they are the first/last button of the row.
// Order cards show the customer name, so tests find their order by its unique autotest name.
export class OrdersPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('/admin/orders', { waitUntil: 'networkidle' });
  }

  // ---- list ----
  /** One card per order. Dashboard "Live Orders Feed" reuses the same card component. */
  card(customer: string | RegExp): Locator {
    return this.page.locator('div.rounded-2xl.border-gray-100').filter({ hasText: customer });
  }
  search() { return this.page.getByPlaceholder('Search orders, tables, items'); }
  chip(label: 'All' | 'Pending' | 'Preparing' | 'Ready' | 'Billed' | 'Cancelled') {
    return this.page.getByRole('button', { name: new RegExp(`^${label} \\d+$`) });
  }
  /** The next-step button of a card (label depends on its status). */
  action(customer: string, label: 'Start Preparing' | 'Mark Ready' | 'Generate Bill' | 'Complete Order') {
    return this.card(customer).getByRole('button', { name: label });
  }
  cancelButton(customer: string) { return this.card(customer).getByRole('button', { name: 'Cancel', exact: true }); }
  emptyState() { return this.page.getByText('No orders found'); }

  // ---- create panel ----
  createButton() { return this.page.getByRole('button', { name: 'Create New Order' }); }
  panel() {
    return this.page.getByRole('heading', { name: 'Create New POS Order' }).locator('xpath=ancestor::div[contains(@class,"rounded-2xl")][1]');
  }
  catalogSearch() { return this.panel().getByPlaceholder('Search menu items...'); }
  catalogRow(food: string) { return this.panel().locator('div.max-h-\\[420px\\] > div').filter({ hasText: food }); }
  tableSelect() { return this.panel().getByRole('combobox'); }
  nameInput() { return this.panel().getByPlaceholder('John Doe'); }
  phoneInput() { return this.panel().getByPlaceholder('9876543210'); }
  notesInput() { return this.panel().getByPlaceholder('e.g. Serve all items together, less spicy'); }
  lineNote() { return this.panel().getByPlaceholder('Add special request (e.g. extra cheese)'); }
  placeButton() { return this.panel().getByRole('button', { name: /^Place Order|^Creating Order/ }); }
  cartCount() { return this.panel().getByText(/Order Cart \(\d+ items\)/); }
  grandTotal() { return this.panel().getByText(/^₹[\d.]+$/).last(); }
  formError() { return this.panel().locator('div.text-red-600'); }
  created() { return this.page.getByText('Order created successfully!'); }

  async openCreate() {
    await this.createButton().click();
    await expect(this.panel()).toBeVisible();
  }

  /** Adds one of `food` to the cart (the catalog is shared across restaurants, so it is searched by unique name). */
  async addToCart(food: string) {
    await this.catalogSearch().fill(food);
    await this.catalogRow(food).getByRole('button', { name: 'Add' }).click();
  }
  plus(food: string) { return this.catalogRow(food).getByRole('button').last(); }
  minus(food: string) { return this.catalogRow(food).getByRole('button').first(); }

  async fill(o: { table?: number; customer?: string; phone?: string; notes?: string }) {
    if (o.table !== undefined) await this.tableSelect().selectOption({ label: `Table ${o.table} (4 seats)` });
    if (o.customer !== undefined) await this.nameInput().fill(o.customer);
    if (o.phone !== undefined) await this.phoneInput().fill(o.phone);
    if (o.notes !== undefined) await this.notesInput().fill(o.notes);
  }

  /** Open the panel, fill it and place the order; waits for the success message. */
  async place(o: { customer: string; table: number; items: { food: string; qty?: number }[]; phone?: string; notes?: string; lineNote?: string }) {
    await this.openCreate();
    for (const it of o.items) {
      await this.addToCart(it.food);
      for (let i = 1; i < (it.qty ?? 1); i++) await this.plus(it.food).click();
    }
    if (o.lineNote) await this.lineNote().first().fill(o.lineNote);
    await this.fill(o);
    await this.placeButton().click();
    await expect(this.created()).toBeVisible();
    await expect(this.card(o.customer)).toBeVisible();
  }
}
