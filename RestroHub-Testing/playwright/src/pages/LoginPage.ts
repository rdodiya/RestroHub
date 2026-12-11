import { expect, type Locator, type Page } from '@playwright/test';

// Pinned from Login.jsx / live probe: submit label is exactly "Sign In" (a Google
// "Sign in with Google" button also exists, hence exact); errors are react-hot-toast
// role=status messages, not inline form text.
const HOME: Record<string, string> = { SUPER_ADMIN: '/admin/dashboard' };
// Sidebar item only SUPER_ADMIN sees.
const ROLE_LANDMARK: Record<string, string> = { SUPER_ADMIN: 'Subscriptions' };

export class LoginPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('/login', { waitUntil: 'networkidle' }) // let React hydrate before typing;
  }

  async login(email: string, password: string) {
    await this.page.getByPlaceholder('Enter email or username').fill(email);
    await this.page.getByPlaceholder('Enter your password').fill(password);
    await this.page.getByRole('button', { name: 'Sign In', exact: true }).click();
  }

  async expectLoggedInAs(role: keyof typeof HOME) {
    await expect(this.page).toHaveURL(new RegExp(`${HOME[role]}$`));
    await expect(this.page.getByRole('complementary').getByText(ROLE_LANDMARK[role], { exact: true })).toBeVisible();
  }

  errorMessage(): Locator {
    return this.page.getByRole('status');
  }
}
