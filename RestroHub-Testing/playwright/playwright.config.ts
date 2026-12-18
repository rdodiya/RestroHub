import { defineConfig, devices } from '@playwright/test';
import 'dotenv/config';
import { loadEnv, EnvError } from './src/config/env';
import { promptMissingCreds } from './src/support/live';

await promptMissingCreds();

let env;
try {
  env = loadEnv(process.env);
} catch (e) {
  if (e instanceof EnvError) {
    console.error(e.message);
    process.exit(1);
  }
  throw e;
}
// share run id with workers so all processes agree
process.env.RH_RUN_ID = env.runId;
// generated password must be identical in every worker; never printed
process.env.RH_TEST_USER_PASSWORD = env.testUserPassword;

const grep = { smoke: /@smoke/, regression: /@smoke|@regression/, full: undefined }[env.suite];

export default defineConfig({
  testDir: './tests',
  timeout: 60_000, // logins queue behind the per-IP auth rate limit (authGate), so 30 s is too tight under load
  testIgnore: '**/_selfcheck/**', // seeded failure for verify:acceptance, run with playwright.selfcheck.config.ts
  globalSetup: './src/support/globalSetup.ts',
  globalTeardown: './src/support/globalTeardown.ts',
  // Login, register and forgot-password allow 10 POSTs a minute per IP and every worker queues behind
  // that limit (authGate), so many workers only lengthen the queue and trip timeouts.
  workers: env.live ? 1 : Number(process.env.RH_WORKERS) || 4,
  grep,
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: `reports/${env.runId}/html`, open: 'never' }],
    ['junit', { outputFile: `reports/${env.runId}/junit.xml` }],
    ['json', { outputFile: `reports/${env.runId}/results.json` }],
    ['./src/support/reporter.ts'],
  ],
  use: {
    baseURL: env.webUrl.origin,
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...(env.live ? { headless: false, launchOptions: { slowMo: 250 } } : {}),
  },
  projects: [
    { name: 'setup', testMatch: 'tests/setup/*.setup.ts', grep: /.*/ },
    ...env.browsers.map((b) => ({
      name: b,
      use: { browserName: b },
      dependencies: ['setup'],
    })),
    // phone browsers run the @smoke set only; opt in with RH_MOBILE=1 (they would otherwise double every run)
    ...(process.env.RH_MOBILE === '1'
      ? [
          { name: 'pixel7', use: { ...devices['Pixel 7'] }, grep: /@smoke/, dependencies: ['setup'] },
          { name: 'iphone14', use: { ...devices['iPhone 14'] }, grep: /@smoke/, dependencies: ['setup'] },
        ]
      : []),
  ],
});
