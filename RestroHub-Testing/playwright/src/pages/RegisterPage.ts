import { authGate } from '../support/authGate';
import { expect, type Page } from '@playwright/test';

// Pinned from Register.jsx. Labels are not linked to inputs (no htmlFor), so placeholders and,
// for the two identical "••••••••" password fields, the input names are used.
export class RegisterPage {
  constructor(private page: Page) {}

  async register(u: { firstName: string; lastName: string; email: string; password: string; restaurantName: string }) {
    await this.page.goto('/register', { waitUntil: 'networkidle' });
    await this.page.getByPlaceholder('John', { exact: true }).fill(u.firstName);
    await this.page.getByPlaceholder('Doe', { exact: true }).fill(u.lastName);
    await this.page.getByPlaceholder('john@example.com').fill(u.email);
    await this.page.locator('input[name="password"]').fill(u.password);
    await this.page.locator('input[name="confirmPassword"]').fill(u.password);
    await this.page.getByPlaceholder('My Awesome Restaurant').fill(u.restaurantName);
    await authGate();
    await this.page.getByRole('button', { name: 'Sign Up', exact: true }).click();
    await expect(this.page.getByRole('heading', { name: 'Check your email' })).toBeVisible();
  }
}
