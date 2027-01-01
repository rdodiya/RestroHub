import type { Page } from '@playwright/test';

/**
 * goto + wait for the network to go quiet, but only for a bounded time: the admin shell keeps
 * polling and a socket open, so "networkidle" alone sometimes never arrives while workers share the API.
 * Callers assert on what they need next, so a quiet-network miss is not an error.
 */
export async function openPage(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => undefined);
}

export async function reloadPage(page: Page): Promise<void> {
  await page.reload();
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => undefined);
}
