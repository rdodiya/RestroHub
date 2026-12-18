import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import { loadEnv } from '../config/env';
import { statePath } from './fixtures';
import { autotestPattern, sweep } from './sweep';
import { deleteAutotestRows } from './db';

// Removes this run's autotest-<runid> data through the UI (see sweep.ts for what cannot be removed).
export default async function globalTeardown(): Promise<void> {
  const env = loadEnv(process.env);
  if (!env.allowWrites || !existsSync(statePath('SUPER_ADMIN'))) return; // nothing created
  const browser = await chromium.launch();
  try {
    const sa = await browser.newPage({ baseURL: env.webUrl.origin, storageState: statePath('SUPER_ADMIN') });
    const owner = existsSync(statePath('ADMIN'))
      ? await browser.newPage({ baseURL: env.webUrl.origin, storageState: statePath('ADMIN') })
      : undefined;
    const removed = await sweep(sa, autotestPattern(env.runId), owner);
    console.log(`teardown (run ${env.runId}): UI removed ${JSON.stringify(removed)}`);
  } finally {
    await browser.close();
    // DB-assisted, runs even if the UI part failed: users and restaurants have no delete control
    // in the UI (see sweep.ts gaps)
    console.log(`teardown (run ${env.runId}): DB deleted ${JSON.stringify(deleteAutotestRows(env.runId))}`);
  }
}
