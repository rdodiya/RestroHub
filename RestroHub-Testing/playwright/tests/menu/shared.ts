import type { Browser } from '@playwright/test';
import { statePath } from '../../src/support/fixtures';
import { MenusPage } from '../../src/pages/MenusPage';

/** autotest-<runid>-<label>: the tag every created row carries so teardown/sweep find it. */
export const tag = (label: string) => `autotest-${process.env.RH_RUN_ID}-${label}`;

/**
 * Categories have no UI delete, and the sidebar lists only the first 10 by name (autotest-* sorts
 * first), so food tests share ONE category per file, created through the UI as the owner.
 */
export async function createSharedCategory(browser: Browser, baseURL: string | undefined, name: string) {
  const ctx = await browser.newContext({ baseURL, storageState: statePath('ADMIN') });
  try {
    const page = await ctx.newPage();
    const menus = new MenusPage(page);
    await menus.goto();
    if (await menus.categoryChip(name).count()) return; // a restarted worker reuses it
    await menus.addCategory(name);
  } finally {
    await ctx.close();
  }
}

/**
 * Refused saves are the case under test: the browser logs "Failed to load resource ... 4xx/5xx" and
 * the app logs "Failed to save ...". Drop only those (any other console error still fails the test).
 */
export function forgetRefusedSave(guard: string[]) {
  for (let i = guard.length - 1; i >= 0; i--) {
    if (/status of [45]\d\d|status code [45]\d\d|Failed to save (menu|item)|Category create failed|Failed to save category/.test(guard[i])) guard.splice(i, 1);
  }
}
