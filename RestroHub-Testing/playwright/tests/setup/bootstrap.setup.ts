import { test as setup, expect, type Browser } from '@playwright/test';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { LoginPage } from '../../src/pages/LoginPage';
import { RegisterPage } from '../../src/pages/RegisterPage';
import { RegistrationsPage } from '../../src/pages/RegistrationsPage';
import { BranchesPage } from '../../src/pages/BranchesPage';
import { AUTH_DIR, statePath, type Role, type Tenant } from '../../src/support/fixtures';
import { markEmailVerified } from '../../src/support/db';

// @sensitive: passwords are typed, so never record trace/video
setup.use({ trace: 'off', video: 'off' });

const runId = process.env.RH_RUN_ID!;
const password = process.env.RH_TEST_USER_PASSWORD!;
const email = (who: string) => `autotest-${runId}-${who}@example.test`;

/*
 * Real UI order (from Register.jsx, RegistrationRequests.jsx, Branches*.jsx, RegistrationService):
 *  1. owner signs up on /register with a NEW restaurant name -> "Check your email" screen
 *  2. owner opens the emailed /verify-email?token=... link  <-- UI gap, DB-assisted (markEmailVerified)
 *  3. super admin approves on /admin/registration-requests -> restaurant created, owner = ADMIN
 *  4. owner logs in, adds a branch on /admin/store/branches (super admin cannot pick a tenant there)
 *  5. manager/staff sign up with the SAME restaurant name -> join request; verify (DB-assisted);
 *     super admin approves choosing the role in the row's select. This links user+restaurant+role,
 *     so /admin/role-management is not needed for bootstrap (it is used for revocation only).
 *  6. each actor logs in with "Remember me" (tokens go to localStorage, else storageState is empty).
 */
async function loginAndSave(browser: Browser, baseURL: string, role: Role, user: string, pw: string) {
  const ctx = await browser.newContext({ baseURL });
  const page = await ctx.newPage();
  const login = new LoginPage(page);
  await login.goto();
  await login.login(user, pw, { remember: true });
  await login.expectLoggedInAs(role);
  await ctx.storageState({ path: statePath(role) });
  await ctx.close();
}

setup('super admin logs in and state is saved', async ({ browser, baseURL }) => {
  rmSync(AUTH_DIR, { recursive: true, force: true }); // no stale states from an earlier run
  mkdirSync(AUTH_DIR, { recursive: true });
  await loginAndSave(browser, baseURL!, 'SUPER_ADMIN', process.env.RH_SA_EMAIL!, process.env.RH_SA_PASSWORD!);
});

setup('tenant A (owner, manager, staff) and tenant B (owner) are created and log in', async ({ browser, baseURL }) => {
  setup.setTimeout(180_000); // 4 sign-ups, 4 approvals, 6 logins
  const sa = await browser.newPage({ baseURL, storageState: statePath('SUPER_ADMIN') });
  const queue = new RegistrationsPage(sa);

  async function signUp(who: string, restaurantName: string) {
    const p = await browser.newPage({ baseURL });
    await new RegisterPage(p).register({ firstName: 'Autotest', lastName: who, email: email(who), password, restaurantName });
    await p.close();
    // DB-assisted: the UI can only verify through the emailed link (no test inbox, and the
    // real mail service must not be used); the super admin queue lists verified sign-ups only.
    markEmailVerified(email(who));
  }

  const tenants: Record<'tenant' | 'tenantB', Tenant> = {} as never;
  for (const [key, tag] of [['tenant', '0a'], ['tenantB', 'tenantb']] as const) {
    // Tests name their data autotest-<runid>-<label>, so tenant B's name must not be a prefix of those
    // (e.g. "-b" and "-br-create"). Tenant A's main branch must sort FIRST by name: with 2+ branches the
    // Orders list shows branches[0] of the name-sorted list while "Create New Order" places orders on the
    // restaurant's first branch by id (F6.6-10), so the orders specs only agree when the main branch is both.
    const restaurantName = `autotest-${runId}-${tag}`;
    await signUp(`${tag}-admin`, restaurantName);
    await queue.approve(email(`${tag}-admin`));
    await loginAndSave(browser, baseURL!, 'ADMIN', email(`${tag}-admin`), password);
    const owner = await browser.newPage({ baseURL, storageState: statePath('ADMIN') });
    const branchName = `${restaurantName}-main`;
    const branchId = await new BranchesPage(owner).create(branchName);
    await owner.close();
    // customer route is /Restrohub/:restaurantName/:branchId (routes/index.jsx)
    tenants[key] = { restaurantName, branchName, branchId, slug: restaurantName, users: { ADMIN: { email: email(`${tag}-admin`), password: '' } } };
  }
  // tenant A owner state must win; tenant B owner was saved last
  await loginAndSave(browser, baseURL!, 'ADMIN', email('0a-admin'), password);

  for (const role of ['MANAGER', 'STAFF'] as const) {
    const who = `a-${role.toLowerCase()}`;
    await signUp(who, tenants.tenant.restaurantName);
    await queue.approve(email(who), role);
    await loginAndSave(browser, baseURL!, role, email(who), password);
    tenants.tenant.users[role] = { email: email(who), password: '' };
  }
  // passwords are never written to disk; fixtures fill them from RH_TEST_USER_PASSWORD
  for (const [key, t] of Object.entries(tenants)) writeFileSync(`${AUTH_DIR}/${key}.json`, JSON.stringify(t, null, 2));
  expect(Object.keys(tenants.tenant.users)).toHaveLength(3);
});
