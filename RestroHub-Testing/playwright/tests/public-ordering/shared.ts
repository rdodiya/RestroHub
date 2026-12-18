import type { Browser } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { AUTH_DIR, statePath, type Tenant } from '../../src/support/fixtures';
import { MenusPage } from '../../src/pages/MenusPage';
import { TablesPage } from '../../src/pages/TablesPage';
import { UpiPage } from '../../src/pages/UpiPage';
import { linkMenuCategory, publishTestSite } from '../../src/support/db';
import { CAT, ensureCatalog, tag, tenantInfo } from '../orders/shared';

export { tag, tenantInfo, CAT, FOOD_A, FOOD_B, PRICE_A, PRICE_B } from '../orders/shared';

export const MENU = tag('ord-menu'); // same menu name as tests/orders/live.spec.ts: one menu per branch
export const CAT2 = tag('pub-cat2');
export const FOOD_SOUP = tag('pub-soup'); // in CAT2, has a description
export const SOUP_DESC = 'Hot and sour broth with tofu';
export const FOOD_SOLD = tag('pub-sold'); // created unavailable
export const FOOD_FLIP = tag('pub-flip'); // made unavailable by the owner after the diner added it
export const FOOD_PRICE = tag('pub-price'); // owner raises the price after the diner added it
export const FOOD_STALE = tag('pub-stale'); // owner hides it after the site was first served
export const PRICE_P = 70;
export const UPI_VPA = `autotest-${process.env.RH_RUN_ID}-pay@okicici`;
export const TABLE_DINE = 51; // dine-in table used for ordering
export const TABLE_GONE = 52; // deleted by the owner (inactive) before the tests

/** dineQr / counterQr: the path + query the owner's QR dialog encodes (what a printed QR opens). */
export type PubIds = { dine: number; gone: number; dineQr: string; counterQr: string };

/**
 * One-time (per run) owner-side setup for the public page, made through the owner UI by whichever
 * worker arrives first (mkdir lock, others wait for the marker file): catalog of tests/orders, the
 * foods above, a second category, tables (dine-in, one deleted, counter), a UPI link, then the
 * published site. The site config is cached by the server on first read and never evicted, so
 * EVERYTHING the public page must show is created before the site is published.
 */
export async function ensureSite(browser: Browser, baseURL: string | undefined): Promise<PubIds> {
  const tenant: Tenant = tenantInfo();
  const base = `${AUTH_DIR}/public-site-${process.env.RH_RUN_ID}`;
  const done = `${base}.json`;
  const read = () => JSON.parse(readFileSync(done, 'utf8')) as PubIds;
  if (existsSync(done)) return read();
  try {
    mkdirSync(`${base}.lock`);
  } catch {
    const until = Date.now() + 360_000;
    while (!existsSync(done)) {
      if (Date.now() > until) throw new Error('public site was not ready in 6 minutes');
      await new Promise((r) => setTimeout(r, 1000));
    }
    return read();
  }
  await ensureCatalog(browser, baseURL, tenant);
  const ctx = await browser.newContext({ baseURL, storageState: statePath('ADMIN') });
  const ids: PubIds = { dine: 0, gone: 0, dineQr: '', counterQr: '' };
  try {
    const page = await ctx.newPage();
    const menus = new MenusPage(page);
    await menus.goto();
    await menus.addCategory(CAT2);
    for (const [name, price, category, extra] of [
      [FOOD_SOUP, '55', CAT2, { desc: SOUP_DESC }],
      [FOOD_SOLD, '45', CAT, {}],
      [FOOD_FLIP, '65', CAT, {}],
      [FOOD_PRICE, String(PRICE_P), CAT, {}],
      [FOOD_STALE, '35', CAT, {}],
    ] as const) {
      await menus.addFood({ name, price, category, ...extra });
    }
    await menus.findFood(FOOD_SOLD);
    await menus.foodCard(FOOD_SOLD).getByRole('button', { name: 'Hide' }).click();
    await menus.expectUnavailable(FOOD_SOLD);

    await page.getByRole('banner').getByRole('combobox').selectOption(String(tenant.branchId));
    await menus.tab('Menus');
    await page.waitForLoadState('networkidle');
    if (!(await menus.menuCard(MENU).count())) await menus.createMenu(MENU);

    const tables = new TablesPage(page);
    ids.dine = (await tables.add(tenant.branchId, TABLE_DINE))!;
    ids.gone = (await tables.add(tenant.branchId, TABLE_GONE))!;
    ids.dineQr = await tables.qrUrl(TABLE_DINE);
    ids.counterQr = await tables.qrUrl('counter');
    await tables.remove(TABLE_GONE);

    await new UpiPage(page).add(tag('pay-acct'), UPI_VPA);
  } finally {
    await ctx.close();
  }
  publishTestSite({ restaurantName: tenant.restaurantName, menuName: MENU, categoryName: CAT });
  linkMenuCategory(MENU, CAT2);
  writeFileSync(done, JSON.stringify(ids));
  return ids;
}

/** A site that does not exist (or is not published) makes the page log the failed lookup; that is the case under test. */
export function forgetMissingSite(guard: string[]) {
  guard.splice(0, guard.length, ...guard.filter((m) => !/status of 404|SiteContext: failed to load site data|API 404/.test(m)));
}

/** The React "borderColor" style warning that ServiceFAB logs whenever its menu is opened (F6.9-10). */
export const FAB_WARNING = /ServiceFAB|conflicting property/;

/** QR path from the owner's dialog, re-pointed at the published site (the printed QR carries the numeric restaurant id, F6.9-1). */
export function viaSite(qr: string, restaurantName: string): string {
  return qr.replace(/^\/Restrohub\/[^/]+\//, `/Restrohub/${restaurantName}/`);
}
