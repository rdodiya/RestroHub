import type { Browser, Page } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { statePath, AUTH_DIR, type Tenant } from '../../src/support/fixtures';
import { MenusPage } from '../../src/pages/MenusPage';
import { TablesPage } from '../../src/pages/TablesPage';
import { OrdersPage } from '../../src/pages/OrdersPage';
import { expect } from '@playwright/test';

/** autotest-<runid>-<label>: the tag every created row carries so teardown/sweep find it. */
export const tag = (label: string) => `autotest-${process.env.RH_RUN_ID}-${label}`;

export const CAT = tag('ord-cat');
export const FOOD_A = tag('ord-food-a'); // Rs. 120.50
export const FOOD_B = tag('ord-food-b'); // Rs. 99
export const PRICE_A = 120.5;
export const PRICE_B = 99;
export const TABLE = 41;

/** Tenant A facts (no passwords) for beforeAll hooks, where test fixtures are not available. */
export const tenantInfo = (): Tenant => JSON.parse(readFileSync(`${AUTH_DIR}/tenant.json`, "utf8"));

export const TABLES = [TABLE, 42, 43];

/**
 * Orders always land on the owner's own (default) branch: the create form reads it from
 * fetchRestaurantId. Tables, a category and two foods are made once per run through the owner UI,
 * by whichever worker gets here first (a mkdir lock); the others wait for its marker file and
 * return the table ids it saw. Foods are found by their unique name (shared catalog, F6.10-1).
 */
export async function ensureCatalog(browser: Browser, baseURL: string | undefined, tenant: Tenant): Promise<Record<number, number>> {
  const base = `${AUTH_DIR}/orders-catalog-${process.env.RH_RUN_ID}`;
  const done = `${base}.json`;
  const read = () => JSON.parse(readFileSync(done, 'utf8')) as Record<number, number>;
  if (existsSync(done)) return read();
  try {
    mkdirSync(`${base}.lock`);
  } catch {
    const until = Date.now() + 240_000;
    while (!existsSync(done)) {
      if (Date.now() > until) throw new Error('orders catalog was not ready in 4 minutes');
      await new Promise((r) => setTimeout(r, 1000));
    }
    return read();
  }
  const ctx = await browser.newContext({ baseURL, storageState: statePath('ADMIN') });
  const ids: Record<number, number> = {};
  try {
    const page = await ctx.newPage();
    const menus = new MenusPage(page);
    await menus.goto();
    await menus.addCategory(CAT);
    for (const [name, price] of [[FOOD_A, String(PRICE_A)], [FOOD_B, String(PRICE_B)]] as const) {
      await menus.addFood({ name, price, category: CAT });
    }
    const t = new TablesPage(page);
    for (const n of TABLES) ids[n] = (await t.add(tenant.branchId, n))!;
    writeFileSync(done, JSON.stringify(ids));
  } finally {
    await ctx.close();
  }
  return ids;
}

/** Orders page of `page`, already open. */
export async function openOrders(page: Page) {
  const orders = new OrdersPage(page);
  await orders.goto();
  return orders;
}

/** Waits until the next list refresh (orders/branch/<id>/active) answered, i.e. the page now shows server state. */
export function nextActiveList(page: Page) {
  return page.waitForResponse((r) => /\/orders\/branch\/\d+\/active$/.test(r.url()) && r.status() === 200);
}

/**
 * Makes `page` see a frozen copy of the active-order list (a tab left open on stale data). The copy
 * is whatever the server returned for the next list load; later refreshes (socket/polling) get it too.
 */
export async function freezeOrderList(page: Page) {
  const loaded = nextActiveList(page);
  await page.reload({ waitUntil: 'networkidle' });
  const body = await (await loaded).text();
  await page.route(/\/orders\/branch\/\d+\/active$/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body }));
}

export { expect };
