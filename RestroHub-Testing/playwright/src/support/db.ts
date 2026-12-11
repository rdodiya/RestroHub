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
export function deleteAutotestRows(runId?: string): { users: number; restaurants: number; branches: number; menus: number; categories: number; foods: number } {
  const p = like(runId);
  const out = sql(`SET XACT_ABORT ON; BEGIN TRAN;
    DECLARE @u TABLE (id bigint); INSERT @u SELECT user_id FROM t_usr_master WHERE user_email LIKE '${p}' AND user_email LIKE '%@example.test';
    DECLARE @r TABLE (id bigint); INSERT @r SELECT rest_id FROM t_restaurant_master WHERE name LIKE '${p}';
    DECLARE @b TABLE (id bigint, a bigint); INSERT @b SELECT branch_id, address_id FROM t_branch_master WHERE rest_id IN (SELECT id FROM @r) OR name LIKE '${p}';
    DECLARE @m TABLE (id bigint); INSERT @m SELECT menu_id FROM t_menu_master WHERE menu_name LIKE '${p}' OR branch_id IN (SELECT id FROM @b);
    DECLARE @c TABLE (id bigint); INSERT @c SELECT category_id FROM t_category_master WHERE name LIKE '${p}';
    DECLARE @f TABLE (id bigint); INSERT @f SELECT food_id FROM t_food_master WHERE name LIKE '${p}' OR category_id IN (SELECT id FROM @c);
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
    SELECT CONCAT((SELECT COUNT(*) FROM @u), ',', (SELECT COUNT(*) FROM @r), ',', (SELECT COUNT(*) FROM @b), ',', (SELECT COUNT(*) FROM @m), ',', (SELECT COUNT(*) FROM @c), ',', (SELECT COUNT(*) FROM @f));`);
  const [users, restaurants, branches, menus, categories, foods] = out.split(',').map(Number);
  return { users, restaurants, branches, menus, categories, foods };
}

/** Remaining autotest users + restaurants + branches (any run). */
export function countAutotestRows(): number {
  const p = like();
  return Number(sql(`SELECT (SELECT COUNT(*) FROM t_usr_master WHERE user_email LIKE '${p}')
    + (SELECT COUNT(*) FROM t_restaurant_master WHERE name LIKE '${p}')
    + (SELECT COUNT(*) FROM t_branch_master WHERE name LIKE '${p}')
    + (SELECT COUNT(*) FROM t_menu_master WHERE menu_name LIKE '${p}')
    + (SELECT COUNT(*) FROM t_category_master WHERE name LIKE '${p}')
    + (SELECT COUNT(*) FROM t_food_master WHERE name LIKE '${p}');`));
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
