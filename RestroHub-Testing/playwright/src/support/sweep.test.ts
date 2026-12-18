import { test } from 'node:test';
import assert from 'node:assert/strict';
import { autotestPattern } from './sweep';

test('any run: only autotest-<8 chars>- tokens', () => {
  const re = autotestPattern();
  assert.ok(re.test('Autotest a-admin (autotest-ab12cd34-a-admin@example.test)'));
  assert.ok(re.test('autotest-ab12cd34-a-main'));
  assert.ok(!re.test('Asha Admin (admin.a@restroly.test)'));
  assert.ok(!re.test('autotest-short-x@example.test'));
  assert.ok(!re.test('my.autotest-ab12cd34-x@example.test'));
  assert.ok(!re.test('xautotest-ab12cd34-x'));
});

test('one run, and all runs except one', () => {
  assert.ok(autotestPattern('ab12cd34').test('autotest-ab12cd34-a'));
  assert.ok(!autotestPattern('ab12cd34').test('autotest-zz12cd34-a'));
  const stale = autotestPattern(undefined, 'ab12cd34');
  assert.ok(!stale.test('autotest-ab12cd34-a'));
  assert.ok(stale.test('autotest-zz12cd34-a'));
});
