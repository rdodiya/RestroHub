import { defineConfig } from '@playwright/test';

// Used only by `npm run verify:acceptance`: proves a failing @p0 test makes the process exit non-zero.
// No app, tenant or env is needed, so it does not share playwright.config.ts.
export default defineConfig({
  testDir: './tests/_selfcheck',
  reporter: 'null',
  retries: 0,
  projects: [{ name: 'selfcheck' }],
});
