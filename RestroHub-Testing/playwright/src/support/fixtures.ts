import { test as base, expect, type BrowserContext, type Page } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { allowlist } from './allowlist';
import { stubs } from './stubs';

export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'MANAGER' | 'STAFF';
export type Tenant = {
  restaurantName: string;
  branchName: string;
  branchId: number;
  slug: string;
  /** tenant: ADMIN, MANAGER, STAFF; tenantB: ADMIN only. */
  users: Partial<Record<Role, { email: string; password: string }>>;
};

export const AUTH_DIR = '.auth';
export const statePath = (role: Role) => `${AUTH_DIR}/${role}.json`;

const BLOCKED = 'tenant bootstrap did not run (blocked at email verification, see tests/setup/bootstrap.setup.ts)';

function readTenant(name: 'tenant' | 'tenantB'): Tenant {
  const file = `${AUTH_DIR}/${name}.json`;
  if (!existsSync(file)) throw new Error(`${file} missing: ${BLOCKED}`);
  const t: Tenant = JSON.parse(readFileSync(file, 'utf8'));
  // passwords are never stored on disk
  for (const u of Object.values(t.users)) u!.password = process.env.RH_TEST_USER_PASSWORD!;
  return t;
}

/**
 * Negative cases make the browser log "Failed to load resource ... 4xx" (and axios "status code 4xx"
 * for polling calls); that is the expected consequence of the case, so drop only those entries.
 */
export function forgetExpected4xx(guard: string[]) {
  for (let i = guard.length - 1; i >= 0; i--) {
    if (/status of 4\d\d|Request failed with status code 4\d\d/.test(guard[i])) guard.splice(i, 1);
  }
}

/** URL is not /login and no login form is visible. */
export async function assertNoLoginRedirect(page: Page) {
  await expect(page).not.toHaveURL(/\/login/);
  await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toHaveCount(0);
}

// api.js GENERIC_ERROR_MESSAGE matches the PRD wording. Errors show as react-hot-toast (role=status).
export async function expectGenericError(page: Page) {
  await expect(page.getByText('Something went wrong. Please try again.').first()).toBeVisible();
  const body = (await page.locator('body').innerText());
  for (const leak of [/Exception/, /at com\./, /stack/i]) expect(body).not.toMatch(leak);
}

// The real Google GSI script logs console errors on /login (no client id in dev, iframe policy
// violations), so it is stubbed on every guarded page instead of allow-listing broad messages.
export async function guard(page: Page, errors: string[]) {
  await stubs.googleOAuth(page);
  const add = (m: string) => { if (!allowlist.some((r) => r.test(m))) errors.push(m); };
  page.on('console', (m) => m.type() === 'error' && add(`console.error: ${m.text()}`));
  page.on('pageerror', (e) => add(`pageerror: ${e.message}`)); // includes unhandled rejections
}

export const test = base.extend<{
  consoleGuard: string[];
  asRole: (role: Role) => Promise<Page>;
  tenant: Tenant;
  tenantB: Tenant;
}>({
  consoleGuard: [async ({ page }, use) => {
    const errors: string[] = [];
    await guard(page, errors);
    await use(errors);
    expect(errors, 'unexpected browser console errors').toEqual([]);
  }, { auto: true }],

  asRole: async ({ browser, baseURL, consoleGuard }, use) => {
    const contexts: BrowserContext[] = [];
    await use(async (role) => {
      if (!existsSync(statePath(role))) {
        throw new Error(`${statePath(role)} missing: ${role === 'SUPER_ADMIN' ? 'setup project did not run' : BLOCKED}`);
      }
      const ctx = await browser.newContext({ baseURL, storageState: statePath(role) });
      contexts.push(ctx);
      const p = await ctx.newPage();
      await guard(p, consoleGuard);
      return p;
    });
    await Promise.all(contexts.map((c) => c.close()));
  },
  tenant: async ({}, use) => use(readTenant('tenant')),
  tenantB: async ({}, use) => use(readTenant('tenantB')),
});

export { expect };
