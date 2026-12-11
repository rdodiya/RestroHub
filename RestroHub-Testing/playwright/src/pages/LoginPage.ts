import { authGate } from '../support/authGate';
import { expect, type Locator, type Page } from '@playwright/test';

// Pinned from Login.jsx / live probe: submit label is exactly "Sign In" (a Google
// "Sign in with Google" button also exists, hence exact); errors are react-hot-toast
// role=status messages, not inline form text.
// Homes from utils/auth.js getDefaultAdminPath.
const HOME: Record<string, string> = {
  SUPER_ADMIN: '/admin/dashboard',
  ADMIN: '/admin/dashboard',
  MANAGER: '/admin/dashboard',
  STAFF: '/admin/kds',
};
// Sidebar item only SUPER_ADMIN sees.
const ROLE_LANDMARK: Record<string, string> = { SUPER_ADMIN: 'Subscriptions' };

export class LoginPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('/login', { waitUntil: 'networkidle' }) // let React hydrate before typing;
  }

  /** remember: tokens go to localStorage instead of sessionStorage, so storageState captures them. */
  async login(email: string, password: string, { remember = false } = {}) {
    await this.page.getByPlaceholder('Enter email or username').fill(email);
    await this.page.getByPlaceholder('Enter your password').fill(password);
    if (remember) await this.page.getByRole('checkbox', { name: 'Remember me' }).check();
    await authGate();
    await this.page.getByRole('button', { name: 'Sign In', exact: true }).click();
  }

  async expectLoggedInAs(role: keyof typeof HOME) {
    await expect(this.page).toHaveURL(new RegExp(`${HOME[role]}$`));
    if (ROLE_LANDMARK[role]) {
      await expect(this.page.getByRole('complementary').getByText(ROLE_LANDMARK[role], { exact: true })).toBeVisible();
    }
  }

  errorMessage(): Locator {
    return this.page.getByRole('status');
  }

  username() { return this.page.getByPlaceholder('Enter email or username'); }
  password() { return this.page.getByPlaceholder('Enter your password'); }
  submit() { return this.page.getByRole('button', { name: 'Sign In', exact: true }); }
  /** Name flips between Show password / Hide password. */
  passwordToggle() { return this.page.getByRole('button', { name: /^(Show|Hide) password$/ }); }
  google() { return this.page.getByRole('button', { name: /google/i }).or(this.page.locator('iframe[src*="accounts.google.com"], [data-testid="google-login"]')); }
}
