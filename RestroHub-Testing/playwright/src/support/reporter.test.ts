import { test } from 'node:test';
import assert from 'node:assert/strict';
import { severityFor, areaFor } from './reporter';

test('severity from priority tag', () => {
  assert.equal(severityFor(['@p0']), 'Critical');
  assert.equal(severityFor(['@p1']), 'Medium');
  assert.equal(severityFor(['@p2']), 'Low');
  assert.equal(severityFor([]), 'Medium');
});
test('area from last status', () => {
  assert.equal(areaFor(500), 'backend');
  assert.equal(areaFor(503), 'backend');
  assert.equal(areaFor(404), 'frontend');
  assert.equal(areaFor(undefined), 'frontend');
});
