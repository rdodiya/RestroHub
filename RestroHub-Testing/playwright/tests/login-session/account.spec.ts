import { test, expect } from '../../src/support/fixtures';
import { authGate } from '../../src/support/authGate';

// @sensitive: passwords are typed
test.use({ trace: 'off', video: 'off' });

const runId = process.env.RH_RUN_ID!;
test.beforeEach(() => test.setTimeout(150_000)); // real calls queue behind the API rate limit

test.describe('forgot password @p0 @sensitive @flow-6.1', () => {
  // Finding F6.1-3: AuthServiceImpl.forgotPassword throws "No account found with email: ..."
  // for unknown addresses, so the response reveals which emails have accounts.
  test('unknown email gets the same neutral reply as a known one @expected-fail', async ({ page, consoleGuard }) => {
    test.fail(true, 'F6.1-3: unknown email returns "No account found with email" (account enumeration)');
    await page.goto('/forgot-password', { waitUntil: 'networkidle' });
    await page.getByPlaceholder('Enter your registered email').fill(`autotest-${runId}-nobody@example.test`);
    await authGate();
    await page.getByRole('button', { name: 'Send Verification Code' }).click();
    await expect(page.getByRole('heading', { name: 'Verify Security Code' })).toBeVisible();
    await expect(page.getByText(/No account found/i)).toHaveCount(0);
    consoleGuard.length = 0; // failing request logs a resource error; the product assertion above is the point
  });

  test.fixme('known email gets the neutral reply (needs keys: sends a real OTP mail)', async () => {
    // Needs a test inbox or a stubbed mail service on the backend; would mail an @example.test
    // address through the real SMTP account. Pair with the unknown-email test above.
  });

  test('an invalid email format is rejected inline without a request', async ({ page }) => {
    const calls: string[] = [];
    page.on('request', (r) => r.url().includes('/auth/forgot-password') && calls.push(r.url()));
    await page.goto('/forgot-password', { waitUntil: 'networkidle' });
    await page.getByPlaceholder('Enter your registered email').fill('not-an-email');
    await page.getByRole('button', { name: 'Send Verification Code' }).click();
    await expect(page.getByText('Enter a valid email address')).toBeVisible();
    expect(calls).toEqual([]);
  });
});

test.describe('register @p0 @sensitive @flow-6.1', () => {
  const fill = async (page: import('@playwright/test').Page, f: Partial<Record<'first' | 'last' | 'email' | 'pw' | 'confirm' | 'rest', string>>) => {
    await page.goto('/register', { waitUntil: 'networkidle' });
    if (f.first) await page.getByPlaceholder('John', { exact: true }).fill(f.first);
    if (f.last) await page.getByPlaceholder('Doe', { exact: true }).fill(f.last);
    if (f.email) await page.getByPlaceholder('john@example.com').fill(f.email);
    if (f.pw) await page.locator('input[name="password"]').fill(f.pw);
    if (f.confirm) await page.locator('input[name="confirmPassword"]').fill(f.confirm);
    if (f.rest) await page.getByPlaceholder('My Awesome Restaurant').fill(f.rest);
  };
  const submit = (page: import('@playwright/test').Page) => page.getByRole('button', { name: 'Sign Up', exact: true }).click();

  test('missing fields show a message under each field', async ({ page }) => {
    await fill(page, {});
    await submit(page);
    for (const m of ['First name is required', 'Last name is required', 'Email is required', 'Password is required', 'Confirm password is required', 'Restaurant Name is required']) {
      await expect(page.getByText(m, { exact: true })).toBeVisible();
    }
    await expect(page).toHaveURL(/\/register$/);
  });

  test('weak password and mismatched confirmation are refused inline', async ({ page }) => {
    await fill(page, { first: 'Auto', last: 'Test', email: `autotest-${runId}-weak@example.test`, pw: 'weakpass', confirm: 'different', rest: `autotest-${runId}-weak` });
    await submit(page);
    await expect(page.getByText('Must contain uppercase, lowercase, number and special character')).toBeVisible();
    await expect(page.getByText('Passwords must match')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Check your email' })).toHaveCount(0);
  });

  test('an email that already has an account is refused', async ({ page, tenant, consoleGuard }) => {
    const pw = process.env.RH_TEST_USER_PASSWORD!;
    await fill(page, { first: 'Auto', last: 'Dup', email: tenant.users.ADMIN!.email, pw, confirm: pw, rest: `autotest-${runId}-dup` });
    await authGate();
    await submit(page);
    await expect(page.getByText(/already exists/i)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Check your email' })).toHaveCount(0);
    await expect(page).toHaveURL(/\/register$/);
    consoleGuard.length = 0; // the expected 4xx is logged by the browser as a resource error
  });

  // The real success path sends a verification mail, so the API call is stubbed: this proves the
  // form payload and the confirmation screen only. The real flow is exercised by the bootstrap.
  test('success shows the check-your-email confirmation (API stubbed, no mail sent)', async ({ page }) => {
    let body: Record<string, string> | undefined;
    await page.route('**/public/api/v1/auth/register', (r) => {
      body = r.request().postDataJSON();
      return r.fulfill({ json: { success: true, data: { username: 'stub' } } });
    });
    const pw = process.env.RH_TEST_USER_PASSWORD!;
    const email = `autotest-${runId}-stubreg@example.test`;
    await fill(page, { first: 'Auto', last: 'Stub', email, pw, confirm: pw, rest: `autotest-${runId}-stubreg` });
    await submit(page);
    await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();
    await expect(page.getByText(email)).toBeVisible();
    expect(body).toMatchObject({ email, restaurantName: `autotest-${runId}-stubreg` });
    expect(body).not.toHaveProperty('confirmPassword');
  });
});
