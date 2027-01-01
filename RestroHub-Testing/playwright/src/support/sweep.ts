/*
 * Sweep: removes autotest-* data through the UI only (never the API or DB), and only rows whose
 * text contains an `autotest-<8 char runid>-` token; anything else is never touched.
 *
 *   npm run sweep        all runs (leftovers of crashed runs); exits 1 if anything remains
 *   globalTeardown       this run only (RH_RUN_ID)
 *
 * What the UI can and cannot remove (gaps, documented on purpose, not worked around):
 *  - registration requests  -> Reject (super admin). Pending ones only; the queue lists verified
 *                              sign-ups, so an unverified sign-up is invisible and stays.
 *  - role assignments       -> Revoke (super admin, /admin/role-management).
 *  - branches               -> soft Delete by the tenant owner (/admin/store/branches); needs the
 *                              owner's saved state (.auth/ADMIN.json, tenant A only).
 *  - users                  -> NO delete/deactivate control in the UI.
 *  - restaurants            -> NO delete control in the UI.
 * The UI does what it can first; then db.ts deleteAutotestRows (DB-assisted, user-authorised for
 * the local dev DB) hard-deletes the autotest users, restaurants, branches and their links.
 */
import 'dotenv/config';
import { chromium, type Page } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { loadEnv } from '../config/env';
import { LoginPage } from '../pages/LoginPage';
import { RegistrationsPage } from '../pages/RegistrationsPage';
import { RolesPage } from '../pages/RolesPage';
import { BranchesPage } from '../pages/BranchesPage';
import { countAutotestRows, deleteAutotestRows } from './db';

/** Matches the `autotest-<runid>-` token of one run, or of any run except `exceptRunId`. */
export function autotestPattern(runId?: string, exceptRunId?: string): RegExp {
  const id = runId ?? `${exceptRunId ? `(?!${exceptRunId}-)` : ''}[a-z0-9]{8}`;
  return new RegExp(`(?<![\\w.+-])autotest-${id}-`);
}

export type Counts = { registrations: number; roles: number; branches: number };

/** Super admin view. Branches: only what the super admin's branch page lists (see gaps). */
export async function countLeftovers(sa: Page, re: RegExp): Promise<Counts> {
  const reg = new RegistrationsPage(sa);
  await reg.goto();
  const registrations = await reg.rows(re).count();
  const roles = new RolesPage(sa);
  await roles.goto();
  const roleRows = await roles.rows(re).count();
  const br = new BranchesPage(sa);
  await br.goto();
  return { registrations, roles: roleRows, branches: await br.activeCards(re).count() };
}

/** Reverse creation order: branches (owner), roles, registrations. Missing items are a no-op. */
export async function sweep(sa: Page, re: RegExp, owner?: Page): Promise<Counts> {
  const branches = owner ? await new BranchesPage(owner).deleteAll(re) : 0;
  const roles = await new RolesPage(sa).revokeAll(re);
  const registrations = await new RegistrationsPage(sa).rejectAll(re);
  return { registrations, roles, branches };
}

async function main() {
  const env = loadEnv(process.env);
  if (!env.allowWrites) throw new Error(`Writes not allowed on ${env.webUrl.host} (RH_ALLOW_WRITES)`);
  const browser = await chromium.launch();
  try {
    const sa = await browser.newPage({ baseURL: env.webUrl.origin });
    const login = new LoginPage(sa);
    await login.goto();
    await login.login(env.saEmail, env.saPassword);
    await login.expectLoggedInAs('SUPER_ADMIN');
    const re = autotestPattern();
    const removed = await sweep(sa, re);
    // DB-assisted: the UI gaps below (users, restaurants, hard branch delete)
    const deleted = deleteAutotestRows();
    const left = { ...(await countLeftovers(sa, re)), dbRows: countAutotestRows() };
    const total = Object.values(left).reduce((a, b) => a + b, 0);
    console.log(`sweep: UI removed ${JSON.stringify(removed)}; DB deleted ${JSON.stringify(deleted)}; leftovers ${JSON.stringify(left)} (${total})`);
    process.exitCode = total ? 1 : 0;
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(`sweep failed: ${e instanceof Error ? e.message : e}`);
    process.exit(1);
  });
}
