import { test, expect } from '../../src/support/fixtures';
import { nasty } from '../../src/support/nasty';
import { stubs } from '../../src/support/stubs';

test.describe('shared fixtures @smoke @p1', () => {
  // The guard must fail a test that logs console.error; test.fail() flips that into a pass.
  test('consoleGuard fails on console.error', async ({ page }) => {
    test.fail();
    await page.goto('/login');
    await page.evaluate(() => console.error('boom'));
  });

  test('nasty strings in the email field do not run script', async ({ page }) => {
    let dialogs = 0;
    page.on('dialog', (d) => { dialogs++; d.dismiss(); });
    await page.goto('/login', { waitUntil: 'networkidle' });
    const email = page.locator('input[type="email"], input[name="email"], input[name="username"]').first();
    for (const s of nasty) {
      await email.fill(s);
      await expect(email).toHaveValue(s);
    }
    expect(dialogs).toBe(0);
  });

  test('stubs fulfil fake responses', async ({ page }) => {
    await stubs.cloudinary(page);
    await stubs.googleOAuth(page);
    await stubs.upi(page);
    await page.goto('/login');
    const r = await page.evaluate(async () => {
      const a = await fetch('https://api.cloudinary.com/v1_1/x/image/upload', { method: 'POST' }).then((x) => x.json());
      const g = await fetch('https://accounts.google.com/gsi/client').then((x) => x.text());
      return { a, g };
    });
    expect(r.a.public_id).toBe('stub');
    expect(r.g).toContain('stubbed');
  });
});
