/*
 * DB-assisted steps for the gaps the UI cannot do (setup/teardown/sweep only; specs never use this).
 * Local SQL Server via sqlcmd. Password only from env DB_PASSWORD (passed as SQLCMDPASSWORD, never
 * on the command line or in files). Server/db/user: RH_DB_SERVER, RH_DB_NAME, RH_DB_USER.
 * Every statement is limited to rows tagged autotest-<runid>; values are regex-checked before use.
 */
import { execFileSync } from 'node:child_process';

const RUN = /^[a-z0-9]{8}$/;
const EMAIL = /^autotest-[a-z0-9]{8}-[a-z0-9-]+@example\.test$/;

function sql(query: string): string {
  if (!process.env.DB_PASSWORD) throw new Error('DB_PASSWORD is required for DB-assisted setup/cleanup');
  try {
    // -I: QUOTED_IDENTIFIER on (required by filtered indexes); -b: non-zero exit on SQL error
    return execFileSync(
      'sqlcmd',
      ['-S', process.env.RH_DB_SERVER || 'localhost', '-U', process.env.RH_DB_USER || 'sa', '-C', '-I',
       '-d', process.env.RH_DB_NAME || 'testDb', '-b', '-h', '-1', '-W', '-Q', `SET NOCOUNT ON; ${query}`],
      { env: { ...process.env, SQLCMDPASSWORD: process.env.DB_PASSWORD }, encoding: 'utf8' },
    ).trim();
  } catch (e) {
    throw new Error(`sqlcmd failed: ${(e as { stdout?: string }).stdout?.trim() || (e as Error).message}`);
  }
}

/** LIKE pattern for one run, or any run (`autotest-` + 8 [a-z0-9] + `-`). */
function like(runId?: string): string {
  if (runId !== undefined && !RUN.test(runId)) throw new Error(`bad run id: ${runId}`);
  return `autotest-${runId ?? '[a-z0-9]'.repeat(8)}-%`;
}

/**
 * Gap: verification only via the emailed link. Does what VerifyEmail does server-side
 * (RegistrationService.verifyEmail) minus the super admin alert mail.
 */
export function markEmailVerified(email: string): void {
  if (!EMAIL.test(email)) throw new Error(`refusing non-autotest email: ${email}`);
  const n = sql(
    `UPDATE r SET status='PENDING_APPROVAL', verification_token=NULL, token_expiry=NULL
     FROM t_registration_request_master r JOIN t_usr_master u ON u.user_id = r.user_id
     WHERE u.user_email = '${email}' AND r.status = 'EMAIL_PENDING'; SELECT @@ROWCOUNT;`,
  );
  if (n !== '1') throw new Error(`markEmailVerified(${email}) updated ${n} rows, expected 1`);
}

/** Gap: no UI delete for users, restaurants, categories; branches and menus only soft-delete. Hard-deletes autotest rows. */
export function deleteAutotestRows(runId?: string): { users: number; restaurants: number; branches: number; menus: number; categories: number; foods: number; orders: number; tables: number } {
  const p = like(runId);
  const out = sql(`SET XACT_ABORT ON; BEGIN TRAN;
    DECLARE @u TABLE (id bigint); INSERT @u SELECT user_id FROM t_usr_master WHERE user_email LIKE '${p}' AND user_email LIKE '%@example.test';
    DECLARE @r TABLE (id bigint); INSERT @r SELECT rest_id FROM t_restaurant_master WHERE name LIKE '${p}';
    DECLARE @b TABLE (id bigint, a bigint); INSERT @b SELECT branch_id, address_id FROM t_branch_master WHERE rest_id IN (SELECT id FROM @r) OR name LIKE '${p}';
    DECLARE @m TABLE (id bigint); INSERT @m SELECT menu_id FROM t_menu_master WHERE menu_name LIKE '${p}' OR branch_id IN (SELECT id FROM @b);
    DECLARE @c TABLE (id bigint); INSERT @c SELECT category_id FROM t_category_master WHERE name LIKE '${p}';
    DECLARE @f TABLE (id bigint); INSERT @f SELECT food_id FROM t_food_master WHERE name LIKE '${p}' OR category_id IN (SELECT id FROM @c);
    DECLARE @t TABLE (id bigint); INSERT @t SELECT table_id FROM t_table_master WHERE branch_id IN (SELECT id FROM @b);
    DECLARE @o TABLE (id bigint); INSERT @o SELECT order_id FROM t_order_master WHERE customer_name LIKE '${p}' OR branch_id IN (SELECT id FROM @b) OR table_id IN (SELECT id FROM @t);
    DELETE FROM t_order_detail WHERE order_id IN (SELECT id FROM @o) OR food_id IN (SELECT id FROM @f);
    DELETE FROM t_order_items WHERE order_id IN (SELECT id FROM @o) OR food_id IN (SELECT id FROM @f);
    DELETE FROM t_order_master WHERE order_id IN (SELECT id FROM @o);
    DELETE FROM t_service_request_master WHERE branch_id IN (SELECT id FROM @b);
    DELETE FROM t_upi_link_master WHERE branch_id IN (SELECT id FROM @b);
    DELETE FROM t_table_master WHERE table_id IN (SELECT id FROM @t);
    DELETE FROM t_section_master WHERE site_config_id IN (SELECT id FROM t_site_config WHERE site_id LIKE '${p}');
    DELETE FROM t_site_config WHERE site_id LIKE '${p}';
    DELETE FROM t_theme_master WHERE name LIKE '${p}';
    UPDATE t_branch_master SET menu_id = NULL WHERE menu_id IN (SELECT id FROM @m);
    DELETE FROM t_menu_category_rel WHERE menu_id IN (SELECT id FROM @m) OR category_id IN (SELECT id FROM @c);
    DELETE FROM t_rel_menu_cat WHERE menu_id IN (SELECT id FROM @m) OR category_id IN (SELECT id FROM @c);
    DELETE FROM t_menu_master WHERE menu_id IN (SELECT id FROM @m);
    DELETE FROM t_food_master WHERE food_id IN (SELECT id FROM @f);
    DELETE FROM t_category_master WHERE category_id IN (SELECT id FROM @c);
    DELETE FROM t_usr_role_restaurant_rel WHERE user_id IN (SELECT id FROM @u) OR restaurant_id IN (SELECT id FROM @r);
    DELETE FROM t_registration_request_master WHERE user_id IN (SELECT id FROM @u);
    DELETE FROM t_branch_master WHERE branch_id IN (SELECT id FROM @b);
    DELETE FROM t_address_master WHERE address_id IN (SELECT a FROM @b);
    DELETE FROM t_restaurant_subscription_master WHERE restaurant_id IN (SELECT id FROM @r);
    DELETE FROM t_restaurant_master WHERE rest_id IN (SELECT id FROM @r);
    DELETE FROM t_usr_master WHERE user_id IN (SELECT id FROM @u);
    COMMIT;
    SELECT CONCAT((SELECT COUNT(*) FROM @u), ',', (SELECT COUNT(*) FROM @r), ',', (SELECT COUNT(*) FROM @b), ',', (SELECT COUNT(*) FROM @m), ',', (SELECT COUNT(*) FROM @c), ',', (SELECT COUNT(*) FROM @f), ',', (SELECT COUNT(*) FROM @o), ',', (SELECT COUNT(*) FROM @t));`);
  const [users, restaurants, branches, menus, categories, foods, orders, tables] = out.split(',').map(Number);
  return { users, restaurants, branches, menus, categories, foods, orders, tables };
}

/**
 * Mid-run hygiene: the category list loads only page 0 (10 rows by name, shared by all restaurants, F6.5-2),
 * so a spec that makes many categories pushes the catalog categories of later specs off the page.
 * Removes this run's categories whose label starts with `labelPrefix` (e.g. "cat-"), their foods and menu links.
 */
export function deleteCategoriesByLabel(runId: string, labelPrefix: string): number {
  if (!RUN.test(runId) || !/^[a-z0-9-]+$/.test(labelPrefix)) throw new Error('bad run id or label prefix');
  const p = `autotest-${runId}-${labelPrefix}%`;
  return Number(sql(`SET XACT_ABORT ON; BEGIN TRAN;
    DECLARE @c TABLE (id bigint); INSERT @c SELECT category_id FROM t_category_master WHERE name LIKE '${p}';
    DECLARE @f TABLE (id bigint); INSERT @f SELECT food_id FROM t_food_master WHERE category_id IN (SELECT id FROM @c);
    DELETE FROM t_order_detail WHERE food_id IN (SELECT id FROM @f);
    DELETE FROM t_order_items WHERE food_id IN (SELECT id FROM @f);
    DELETE FROM t_menu_category_rel WHERE category_id IN (SELECT id FROM @c);
    DELETE FROM t_rel_menu_cat WHERE category_id IN (SELECT id FROM @c);
    DELETE FROM t_food_master WHERE food_id IN (SELECT id FROM @f);
    DELETE FROM t_category_master WHERE category_id IN (SELECT id FROM @c);
    COMMIT;
    SELECT COUNT(*) FROM @c;`));
}

/** Remaining autotest users + restaurants + branches (any run). */
export function countAutotestRows(): number {
  const p = like();
  return Number(sql(`SELECT (SELECT COUNT(*) FROM t_usr_master WHERE user_email LIKE '${p}')
    + (SELECT COUNT(*) FROM t_restaurant_master WHERE name LIKE '${p}')
    + (SELECT COUNT(*) FROM t_branch_master WHERE name LIKE '${p}')
    + (SELECT COUNT(*) FROM t_menu_master WHERE menu_name LIKE '${p}')
    + (SELECT COUNT(*) FROM t_category_master WHERE name LIKE '${p}')
    + (SELECT COUNT(*) FROM t_food_master WHERE name LIKE '${p}')
    + (SELECT COUNT(*) FROM t_order_master WHERE customer_name LIKE '${p}')
    + (SELECT COUNT(*) FROM t_site_config WHERE site_id LIKE '${p}');`));
}

/** Setup for lock/deactivate login tests: the UI has no control to lock or deactivate a user. */
export function setUserFlags(email: string, f: { active?: boolean; locked?: boolean }): void {
  if (!EMAIL.test(email)) throw new Error(`refusing non-autotest email: ${email}`);
  const sets = [
    f.active === undefined ? '' : `is_active=${f.active ? 1 : 0}`,
    f.locked === undefined ? '' : `is_locked=${f.locked ? 1 : 0}`,
  ].filter(Boolean);
  if (!sets.length) return;
  const n = sql(`UPDATE t_usr_master SET ${sets.join(',')} WHERE user_email='${email}'; SELECT @@ROWCOUNT;`);
  if (n !== '1') throw new Error(`setUserFlags(${email}) updated ${n} rows, expected 1`);
}

const NAME = /^autotest-[a-z0-9]{8}-[a-z0-9-]+$/;
const must = (v: string) => { if (!NAME.test(v)) throw new Error(`refusing non-autotest name: ${v}`); return v; };

/**
 * Gap: no UI links a category to a menu, and a new restaurant has no published site, so the public
 * customer page (/Restrohub/<restaurantName>/<branchId>) cannot show a menu. Inserts the menu-category
 * link, a theme of its own (the site config needs a unique one) and a published site (slug = restaurant name) for autotest rows only; teardown removes both.
 */
export function publishTestSite(o: { restaurantName: string; menuName: string; categoryName: string }): void {
  const [r, m, c] = [must(o.restaurantName), must(o.menuName), must(o.categoryName)];
  if (sql(`SELECT COUNT(*) FROM t_site_config WHERE site_id = '${r}'`) === '1') return; // already published (hook re-run)
  const n = sql(`SET XACT_ABORT ON; BEGIN TRAN;
    INSERT t_menu_category_rel (menu_id, category_id)
      SELECT m.menu_id, c.category_id FROM t_menu_master m, t_category_master c
      WHERE m.menu_name = '${m}' AND c.name = '${c}'
        AND NOT EXISTS (SELECT 1 FROM t_menu_category_rel x WHERE x.menu_id = m.menu_id AND x.category_id = c.category_id);
    INSERT t_theme_master (name, theme_key, primary_color, is_active, is_default, is_dark_mode, created_at, updated_at)
      VALUES ('${r}', '${r}', '#d97706', 1, 0, 0, SYSDATETIME(), SYSDATETIME());
    INSERT t_site_config (site_id, restaurant_id, template_key, page_slug, site_name, is_published, menu_id, theme_id, created_at, updated_at)
      SELECT '${r}', rs.rest_id, 'modern_v2', '${r}', '${r}', 1, m.menu_id, (SELECT id FROM t_theme_master WHERE name = '${r}'), SYSDATETIME(), SYSDATETIME()
      FROM t_restaurant_master rs, t_menu_master m WHERE rs.name = '${r}' AND m.menu_name = '${m}';
    SELECT @@ROWCOUNT; COMMIT;`);
  if (!n.endsWith('1')) throw new Error(`publishTestSite(${r}) inserted ${n} rows, expected 1`);
}

/** Gap: no UI links a category to a menu. Adds one more category to an autotest menu (needed for category-filter tests). */
export function linkMenuCategory(menuName: string, categoryName: string): void {
  const [m, c] = [must(menuName), must(categoryName)];
  const n = sql(`INSERT t_menu_category_rel (menu_id, category_id)
      SELECT m.menu_id, c.category_id FROM t_menu_master m, t_category_master c
      WHERE m.menu_name = '${m}' AND c.name = '${c}'
        AND NOT EXISTS (SELECT 1 FROM t_menu_category_rel x WHERE x.menu_id = m.menu_id AND x.category_id = c.category_id);
    SELECT @@ROWCOUNT;`);
  if (!['0', '1'].includes(n)) throw new Error(`linkMenuCategory inserted ${n} rows`);
}

/**
 * Gap: the UI cannot back-date an order. Inserts one PENDING order with a stale created_at, for the
 * kitchen display age check. Names must be autotest-tagged; the table (by number) and food must exist.
 */
export function seedOrder(o: { branchId: number; tableNumber: number; foodName: string; customer: string; minutesAgo: number }): void {
  const [f, cu] = [must(o.foodName), must(o.customer)];
  if (![o.branchId, o.tableNumber, o.minutesAgo].every(Number.isInteger)) throw new Error('seedOrder: integers expected');
  const n = sql(`SET XACT_ABORT ON; BEGIN TRAN;
    DECLARE @tbl bigint = (SELECT table_id FROM t_table_master WHERE branch_id = ${o.branchId} AND table_number = ${o.tableNumber});
    DECLARE @food bigint = (SELECT food_id FROM t_food_master WHERE name = '${f}');
    DECLARE @price numeric(10,2) = (SELECT price FROM t_food_master WHERE food_id = @food);
    INSERT t_order_master (branch_id, table_id, customer_name, status, total_amount, created_at, order_source)
      VALUES (${o.branchId}, @tbl, '${cu}', 'PENDING', @price, DATEADD(minute, -${o.minutesAgo}, SYSDATETIME()), 'STAFF');
    INSERT t_order_detail (order_id, food_id, quantity, unit_price, subtotal) VALUES (SCOPE_IDENTITY(), @food, 1, @price, @price);
    SELECT @@ROWCOUNT; COMMIT;`);
  if (n !== '1') throw new Error(`seedOrder inserted ${n} detail rows, expected 1`);
}

/**
 * Gap: the assignment form takes months only, so a plan cannot be created already expired. Moves the
 * end date of an autotest restaurant's subscription into the past and optionally sets its status
 * (what an expiry job would write: EXPIRED). Autotest restaurants only.
 */
export function expireSubscription(restaurantName: string, status?: 'EXPIRED'): void {
  const r = must(restaurantName);
  const n = sql(`UPDATE s SET end_date = DATEADD(day, -2, SYSDATETIME())${status ? `, status = '${status}'` : ''}
    FROM t_restaurant_subscription_master s JOIN t_restaurant_master rs ON rs.rest_id = s.restaurant_id
    WHERE rs.name = '${r}' AND s.status = 'ACTIVE'; SELECT @@ROWCOUNT;`);
  if (n !== '1') throw new Error(`expireSubscription(${r}) updated ${n} rows, expected 1`);
}
