import { defineConfig } from '@playwright/test';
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
  globalSetup: './src/support/globalSetup.ts',
  globalTeardown: './src/support/globalTeardown.ts',
  workers: env.live ? 1 : undefined,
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
  ],
});
