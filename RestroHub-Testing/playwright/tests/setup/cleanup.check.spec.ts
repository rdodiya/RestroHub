import { test, expect } from '../../src/support/fixtures';
import { countLeftovers, autotestPattern } from '../../src/support/sweep';

// Review Focus 4: earlier runs (crashed or not) must leave nothing behind. This run's own rows are
// excluded, so the check is parallel-safe; teardown removes them after the run.
test('no autotest rows from earlier runs remain @smoke @p1', async ({ asRole }) => {
  const sa = await asRole('SUPER_ADMIN');
  const stale = autotestPattern(undefined, process.env.RH_RUN_ID);
  expect(await countLeftovers(sa, stale)).toEqual({ registrations: 0, roles: 0, branches: 0 });
});
