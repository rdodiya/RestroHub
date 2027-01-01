import { test as base, statePath, guard, type Tenant } from '../../src/support/fixtures';
import type { Browser, Page } from '@playwright/test';
import { signUpVerified, testEmail } from '../../src/support/signup';
import { RegistrationsPage } from '../../src/pages/RegistrationsPage';
import { LoginPage } from '../../src/pages/LoginPage';
import { AUTH_DIR } from '../../src/support/fixtures';

const origin = () => new URL(process.env.RH_WEB_URL!).origin;
export const userState = (who: string) => `${AUTH_DIR}/profile-${who}-${process.env.RH_RUN_ID}.json`;

/**
 * A disposable account for tests that change profile data or the password: signs up through the UI
 * joining tenant A as MANAGER, approved by the super admin, logs in once and saves its session.
 * Never one of the bootstrap users (their password and name are shared by all other specs).
 */
export async function createUser(browser: Browser, tenant: Tenant, who: string): Promise<string> {
  const email = await signUpVerified(browser, who, tenant.restaurantName);
  const sa = await browser.newPage({ baseURL: origin(), storageState: statePath('SUPER_ADMIN') });
  try {
    await new RegistrationsPage(sa).approve(email, 'MANAGER');
  } finally {
    await sa.close();
  }
  const ctx = await browser.newContext({ baseURL: origin() });
  try {
    const p = await ctx.newPage();
    const login = new LoginPage(p);
    await login.goto();
    await login.login(email, process.env.RH_TEST_USER_PASSWORD!, { remember: true });
    await login.expectLoggedInAs('MANAGER');
    await ctx.storageState({ path: userState(who) });
  } finally {
    await ctx.close();
  }
  return email;
}

/** `asUser(who)` opens a console-guarded page already logged in as that disposable user. */
export const test = base.extend<{ asUser: (who: string) => Promise<Page> }>({
  asUser: async ({ browser, baseURL, consoleGuard }, use) => {
    const ctxs: import('@playwright/test').BrowserContext[] = [];
    await use(async (who) => {
      const ctx = await browser.newContext({ baseURL, storageState: userState(who) });
      ctxs.push(ctx);
      const p = await ctx.newPage();
      await guard(p, consoleGuard);
      return p;
    });
    await Promise.all(ctxs.map((c) => c.close()));
  },
});
export { testEmail };
