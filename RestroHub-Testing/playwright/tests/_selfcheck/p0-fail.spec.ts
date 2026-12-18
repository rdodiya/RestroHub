import { test, expect } from '@playwright/test';

// Fails on purpose. Excluded from every normal run (playwright.config.ts testIgnore).
test('seeded p0 failure @p0', () => {
  expect(1).toBe(2);
});
