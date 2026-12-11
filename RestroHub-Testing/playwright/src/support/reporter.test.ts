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

import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Reporter, { statusFromMessage } from './reporter';

test('status from error message', () => {
  assert.equal(statusFromMessage('Expected response status 200, got 503'), 503);
  assert.equal(statusFromMessage('locator not found'), undefined);
  assert.equal(statusFromMessage('timeout 5000ms'), undefined);
});

const fakeTest = (o: object) => ({ title: 't', tags: ['@flow-6.1', '@p0'], retries: 1, titlePath: () => ['', 'f', 't'], ...o }) as any;
const fakeRes = (o: object) => ({ status: 'failed', retry: 1, errors: [{ message: 'response status 502' }], steps: [{ title: 'click go', error: {} }], annotations: [], ...o }) as any;

test('retry handling, step, area, flaky, coverage and scrub', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rep-'));
  const flows = join(dir, 'flows.json');
  writeFileSync(flows, JSON.stringify([
    { id: '6.1', name: 'a', status: 'gap', tests: [] },
    { id: '6.2', name: 'b', status: 'gap', tests: ['mapped'] },
    { id: '6.3', name: 'c', status: 'gap', tests: [] },
  ]));
  const out = join(dir, 'out');
  const secret = 'SuperSecret!9';
  process.env.RH_SA_PASSWORD = secret;
  const r = new Reporter({ outDir: out, flowsFile: flows });
  r.onTestEnd(fakeTest({}), fakeRes({ retry: 0 })); // non-final: ignored
  r.onTestEnd(fakeTest({}), fakeRes({}));
  r.onTestEnd(fakeTest({ title: 'fl', tags: ['@p1'] }), fakeRes({ status: 'passed', retry: 1 }));
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'x.json'), `pw ${secret}`);
  r.onEnd();
  const f = JSON.parse(readFileSync(join(out, 'findings.json'), 'utf8'));
  assert.equal(f.length, 2);
  assert.deepEqual([f[0].step, f[0].area, f[0].severity], ['click go', 'backend', 'Critical']);
  assert.equal(f[1].flaky, true);
  const md = readFileSync(join(out, 'coverage.md'), 'utf8');
  assert.match(md, /\| 6\.1 \| a \| failing \| t \|/);
  assert.match(md, /\| 6\.2 \| b \| not run in this suite \| mapped \|/);
  assert.match(md, /\| 6\.3 \| c \| gap \|/);
  assert.ok(!readFileSync(join(out, 'x.json'), 'utf8').includes(secret));
});

test('write failure never throws', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rep-'));
  const blocker = join(dir, 'file');
  writeFileSync(blocker, 'x');
  const r = new Reporter({ outDir: join(blocker, 'sub') });
  assert.doesNotThrow(() => r.onEnd());
  assert.ok(!existsSync(join(blocker, 'sub')));
});
