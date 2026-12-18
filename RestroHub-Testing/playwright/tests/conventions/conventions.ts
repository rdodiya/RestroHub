import type { Locator, Page } from '@playwright/test';
import { test, expect, assertNoLoginRedirect, forgetExpected4xx } from '../../src/support/fixtures';
import { nasty } from '../../src/support/nasty';
import { reloadPage } from '../../src/support/settle';

/** One create form, seen through the page objects. `value` is what goes in the name/number field. */
export type Form = {
  page: Page;
  open(): Promise<void>;
  fill(value: string): Promise<void>;
  submitButton(): Locator;
  dialog(): Locator;
  /** Rows on the list that carry `value`. */
  records(value: string): Locator;
  /** The create request. */
  post: RegExp;
};

export type FormSpec = {
  name: string;
  /** The field takes free text (branch name) rather than a number (table number). */
  text: boolean;
  /** A fresh page on the list screen, with a unique-value factory; cleanup runs after each test. */
  setup(asRole: (r: 'ADMIN') => Promise<Page>, label: string): Promise<{ form: Form; value: (n: number) => string }>;
  cleanup(asRole: (r: 'ADMIN') => Promise<Page>): Promise<void>;
};

const created = (page: Page, post: RegExp) => {
  const statuses: number[] = [];
  page.on('response', (r) => r.request().method() === 'POST' && post.test(r.url()) && statuses.push(r.status()));
  return statuses;
};

/** TESTING-PRD section 5, applied to one create form. */
export function runConventions(spec: FormSpec) {
  test.describe(`conventions: ${spec.name} @p1 @regression @conventions`, () => {
    test.beforeEach(() => test.setTimeout(120_000));
    test.afterEach(async ({ asRole }) => {
      test.setTimeout(240_000);
      await spec.cleanup(asRole);
    });

    test('double-clicking submit creates exactly one record', async ({ asRole }) => {
      const { form, value } = await spec.setup(asRole, 'dbl');
      const v = value(1);
      const posts = created(form.page, form.post);
      await form.open();
      await form.fill(v);
      await form.submitButton().dblclick();
      await expect(form.records(v).first()).toBeVisible();
      await form.page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
      expect(posts.filter((s) => s < 300), 'successful create calls').toHaveLength(1);
      await expect(form.records(v)).toHaveCount(1);
      await assertNoLoginRedirect(form.page);
    });

    test('a refresh in the middle of the form leaves nothing behind', async ({ asRole }) => {
      const { form, value } = await spec.setup(asRole, 'rfr');
      const v = value(2);
      const posts = created(form.page, form.post);
      await form.open();
      await form.fill(v);
      await reloadPage(form.page);
      await expect(form.dialog()).toHaveCount(0);
      await expect(form.records(v)).toHaveCount(0);
      expect(posts).toEqual([]);
      await assertNoLoginRedirect(form.page);
    });

    test('a failed network call keeps the form, shows no login page, and a retry creates one record', async ({ asRole, consoleGuard }) => {
      const { form, value } = await spec.setup(asRole, 'off');
      // the aborted request itself makes the browser and the form log these; that is the case under test
      const expectedLogs = () => {
        for (let i = consoleGuard.length - 1; i >= 0; i--) if (/Network Error|ERR_FAILED|Save failed|Failed:/.test(consoleGuard[i])) consoleGuard.splice(i, 1);
      };
      const v = value(3);
      await form.open();
      await form.fill(v);
      await form.page.route(form.post, (r) => (r.request().method() === 'POST' ? r.abort('failed') : r.continue()));
      await form.submitButton().click();
      await expect(form.dialog()).toBeVisible(); // typed data is not thrown away
      await expect(form.records(v)).toHaveCount(0);
      await assertNoLoginRedirect(form.page);
      expectedLogs();
      await form.page.unroute(form.post);
      await form.submitButton().click();
      await expect(form.records(v).first()).toBeVisible();
      await expect(form.records(v)).toHaveCount(1);
      expectedLogs(); // the browser logs the aborted request a moment after the abort
    });

    test('going back and forward does not resubmit or lose the list', async ({ asRole }) => {
      const { form, value } = await spec.setup(asRole, 'nav');
      const v = value(4);
      await form.open();
      await form.fill(v);
      await form.submitButton().click();
      await expect(form.records(v).first()).toBeVisible();
      const posts = created(form.page, form.post);
      await form.page.goBack().catch(() => undefined);
      await form.page.goForward().catch(() => undefined);
      await form.page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
      expect(posts).toEqual([]);
      await assertNoLoginRedirect(form.page);
    });

    if (spec.text) {
      test('a whitespace-only value is refused', async ({ asRole, consoleGuard }) => {
        const { form } = await spec.setup(asRole, 'ws');
        const posts = created(form.page, form.post);
        await form.open();
        await form.fill('   ');
        await form.submitButton().click();
        await form.page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
        expect(posts.filter((s) => s < 300), 'a blank record was created').toEqual([]);
        await expect(form.dialog()).toBeVisible();
        forgetExpected4xx(consoleGuard);
      });

      test('script-like, quote, emoji and RTL text are rendered inert', async ({ asRole, consoleGuard }) => {
        const { form, value } = await spec.setup(asRole, 'nasty');
        const alerts: string[] = [];
        form.page.on('dialog', (d) => { if (d.type() === 'alert') alerts.push(d.message()); void d.dismiss(); });
        const inputs = nasty.filter((s) => s.trim() && s.length < 100);
        for (const [i, text] of inputs.entries()) {
          const v = value(10 + i);
          await form.open();
          await form.fill(`${v} ${text}`);
          await form.submitButton().click();
          // saved (list shows it) or refused with the form still open; never a login page
          await expect(form.records(v).first().or(form.dialog())).toBeVisible();
          await assertNoLoginRedirect(form.page);
          if (await form.dialog().count()) await form.page.keyboard.press('Escape');
        }
        expect(alerts, 'text was executed as script').toEqual([]);
        forgetExpected4xx(consoleGuard);
      });
    }
  });
}
