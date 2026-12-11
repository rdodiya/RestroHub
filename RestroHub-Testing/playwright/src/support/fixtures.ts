import { test as base, expect, type BrowserContext, type Page } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';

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

export const test = base.extend<{
  asRole: (role: Role) => Promise<Page>;
  tenant: Tenant;
  tenantB: Tenant;
}>({
  asRole: async ({ browser, baseURL }, use) => {
    const contexts: BrowserContext[] = [];
    await use(async (role) => {
      if (!existsSync(statePath(role))) {
        throw new Error(`${statePath(role)} missing: ${role === 'SUPER_ADMIN' ? 'setup project did not run' : BLOCKED}`);
      }
      const ctx = await browser.newContext({ baseURL, storageState: statePath(role) });
      contexts.push(ctx);
      return ctx.newPage();
    });
    await Promise.all(contexts.map((c) => c.close()));
  },
  tenant: async ({}, use) => use(readTenant('tenant')),
  tenantB: async ({}, use) => use(readTenant('tenantB')),
});

export { expect };
