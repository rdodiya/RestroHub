import type { Browser } from '@playwright/test';
import { RegisterPage } from '../pages/RegisterPage';
import { markEmailVerified } from './db';

const runId = () => process.env.RH_RUN_ID!;
export const testEmail = (who: string) => `autotest-${runId()}-${who}@example.test`;
export const testRestaurant = (tag: string) => `autotest-${runId()}-${tag}`;
const origin = () => new URL(process.env.RH_WEB_URL!).origin;

/**
 * Real sign-up through the UI, then the DB-assisted email verification (no inbox; see db.ts).
 * The request then waits in the super admin queue. A restaurant name that already exists makes it
 * a join request. Returns the email; the password is RH_TEST_USER_PASSWORD.
 */
export async function signUpVerified(browser: Browser, who: string, restaurantName: string): Promise<string> {
  const page = await browser.newPage({ baseURL: origin() });
  try {
    await new RegisterPage(page).register({
      firstName: 'Autotest', lastName: who, email: testEmail(who),
      password: process.env.RH_TEST_USER_PASSWORD!, restaurantName,
    });
  } finally {
    await page.close();
  }
  markEmailVerified(testEmail(who));
  return testEmail(who);
}
