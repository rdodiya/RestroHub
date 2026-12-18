import { expect, type Locator, type Page } from '@playwright/test';

// Public diner page /Restrohub/<restaurantName>/<branchId>?tableId=<id>&table=<number>
// (RestaurantMenu.jsx, MenuSection, TableBanner, CustomerOrderDrawer, ServiceFAB, ReservationsSection).
// The ordering table comes from tableId (the order API takes the id); "table" / "tableNumber" is only the
// label and the key for service requests. There is no search box on this page (gap, see STATUS.md).
export class CustomerMenuPage {
  constructor(private page: Page) {}

  async goto(restaurantName: string, branchId: number | string, query = '', waitUntil: 'networkidle' | 'load' = 'networkidle') {
    await this.page.goto(`/Restrohub/${restaurantName}/${branchId}${query}`, { waitUntil });
  }

  /** Header X of the cart drawer. */
  closeX() { return this.drawer().getByRole('button').first(); }
  /** The dimmed area left of the drawer (the real X can be covered by the site navigation, F6.9-9). */
  async closeByBackdrop() { await this.page.mouse.click(20, 400); }

  // ---- menu ----
  banner() { return this.page.getByText('Dine-in Service'); }
  tableLabel(n: number | string) { return this.page.getByText(`Table #${n}`).first(); }
  categoryTab(name: string) { return this.page.locator('.menu-tabs').getByRole('button', { name, exact: true }); }
  item(name: string): Locator {
    return this.page.locator('.menu-item').filter({ has: this.page.getByRole('heading', { name, exact: true }) });
  }
  addButton(name: string) { return this.item(name).getByRole('button', { name: 'Add', exact: true }); }
  async add(name: string) { await this.addButton(name).click(); }
  detail() { return this.page.getByRole('dialog').filter({ has: this.page.locator('.food-modal') }); }
  async openDetail(name: string) {
    await this.item(name).getByRole('heading', { name, exact: true }).click();
    await expect(this.detail()).toBeVisible();
  }

  // ---- cart ----
  cartBar() { return this.page.getByRole('button', { name: /\d+ items? added/ }); }
  drawer() { return this.page.getByRole('dialog', { name: 'Your order' }); }
  async openCart() {
    await this.cartBar().click();
    await expect(this.drawer()).toBeVisible();
    // "Added X to order" toasts sit on top of the drawer controls (part of F6.9-9); let them go before clicking in it
    await expect(this.page.getByRole('status').filter({ hasText: /^Added / })).toHaveCount(0, { timeout: 10_000 });
  }
  line(name: string) {
    return this.drawer().locator('div.rounded-xl').filter({ has: this.page.getByRole('heading', { name, exact: true }) });
  }
  plus(name: string) { return this.line(name).getByRole('button').nth(1); } // +/- have no accessible name (a11y)
  minus(name: string) { return this.line(name).getByRole('button').nth(0); }
  qty(name: string) { return this.line(name).locator('span.font-bold'); }
  nameInput() { return this.drawer().getByPlaceholder('e.g. Rahul'); }
  phoneInput() { return this.drawer().getByPlaceholder('e.g. 9876543210'); }
  notesInput() { return this.drawer().getByPlaceholder('Any overall instructions for your table order...'); }
  placeButton() { return this.drawer().getByRole('button', { name: /^Place Order|Placing Table Order/ }); }
  confirmation() { return this.drawer().getByText(/Order #\d+ Placed!/); }
  subtotal() { return this.drawer().getByText(/^Subtotal/).locator('xpath=following-sibling::span'); }
  toast(text: string | RegExp) { return this.page.getByRole('status').filter({ hasText: text }).first(); }

  /** Fills the guest form (name + mobile only) and places the order; resolves with the "Placed" view. */
  async checkout(name: string, phone = '9876543210', note?: string) {
    await this.nameInput().fill(name);
    await this.phoneInput().fill(phone);
    if (note !== undefined) await this.notesInput().fill(note);
    await this.placeButton().click();
  }

  // ---- service requests ----
  fab() { return this.page.getByRole('button', { name: 'Service menu' }); }
  callWaiter() { return this.page.getByRole('button', { name: /Call Waiter/ }); }
  requestBill() { return this.page.getByRole('button', { name: /Request Bill/ }); }

  // ---- reservations ----
  reservation() {
    const form = this.page.locator('form.reservations-form');
    return {
      form,
      name: form.getByPlaceholder('Your Name *'),
      email: form.getByPlaceholder('Email Address *'),
      phone: form.getByPlaceholder('Phone Number *'),
      date: form.locator('input[name=date]'),
      time: form.locator('select[name=time]'),
      guests: form.locator('select[name=guests]'),
      submit: form.locator('button[type=submit]'),
    };
  }
}
