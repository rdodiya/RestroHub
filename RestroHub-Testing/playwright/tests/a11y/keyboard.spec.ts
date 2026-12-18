import { test, expect } from '../../src/support/fixtures';
import { BranchesPage } from '../../src/pages/BranchesPage';
import { openPage } from '../../src/support/settle';

// Flow 6.13, keyboard only. Wrong credentials are used on purpose, so no real secret is typed.
test.describe('keyboard @p1 @regression @flow-6.13', () => {
  test('login can be completed with Tab and Enter, and focus is visible', async ({ page }) => {
    await openPage(page, '/login');
    const user = page.getByPlaceholder('Enter email or username');
    const pass = page.getByPlaceholder('Enter your password');
    await page.keyboard.press('Tab');
    // reach the username field within a few tabs (language/theme controls may come first)
    for (let i = 0; i < 6 && !(await user.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press('Tab');
    await expect(user).toBeFocused();
    await page.keyboard.type('nobody@example.test');
    await page.keyboard.press('Tab');
    await expect(pass).toBeFocused();
    await page.keyboard.type('wrong-password-1');
    const outline = await pass.evaluate((e) => { const s = getComputedStyle(e); return `${s.outlineStyle}|${s.boxShadow}`; });
    expect(outline, 'a focused field shows a ring or outline').not.toMatch(/^none\|none$/);
    const sent = page.waitForResponse((r) => r.request().method() === 'POST' && /login|auth/.test(r.url()));
    await page.keyboard.press('Enter');
    await sent;
    await expect(page).toHaveURL(/\/login/);
  });

  test('the add-branch dialog closes on Escape and returns focus to its button', async ({ asRole }) => {
    const page = await asRole('ADMIN');
    const b = new BranchesPage(page);
    await b.goto();
    const trigger = page.getByRole('button', { name: 'Add Branch' }).first();
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(b.dialog()).toBeVisible();
    // focus is inside the dialog, and stays there after several tabs
    for (let i = 0; i < 12; i++) await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('[role=dialog]')), 'focus escaped the dialog').toBe(true);
    await page.keyboard.press('Escape');
    await expect(b.dialog()).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test('form errors are announced (role alert or aria-live)', async ({ asRole }) => {
    const page = await asRole('ADMIN');
    const b = new BranchesPage(page);
    await b.goto();
    await b.openAdd();
    await b.submitButton().click();
    await expect(page.locator('[role=alert], [aria-live]:not([aria-live=off])').filter({ hasText: /\S/ }).first()).toBeVisible();
  });
});
