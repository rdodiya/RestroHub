import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkFlows, checkReportFiles, scanSecrets, staleReport } from './acceptance';

test('staleReport flags a report older than the limit and accepts a fresh one', () => {
  const now = Date.parse('2026-12-18T12:00:00Z');
  assert.match(staleReport(now - 7 * 3600_000, now, 6) ?? '', /7 hours old/);
  assert.equal(staleReport(now - 5 * 3600_000, now, 6), undefined);
});

const ids = ['6.1', '6.2', '6.3', '6.4', '6.5', '6.6', '6.7', '6.8', '6.9', '6.10', '6.11', '6.12', '6.13', '6.14'];
const covered = ids.map((id) => ({ id, name: id, status: 'covered', tests: ['tests/x.spec.ts'] }));

test('checkFlows passes when every flow has a test', () => {
  assert.deepEqual(checkFlows(covered), []);
});

test('checkFlows reports a flow with no test and no gap reason', () => {
  const flows = covered.map((f) => (f.id === '6.8' ? { ...f, tests: [], status: 'gap' } : f));
  const problems = checkFlows(flows);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /6\.8/);
});

test('checkFlows accepts a flow that is an explicit gap with a reason', () => {
  const flows = covered.map((f) => (f.id === '6.8' ? { ...f, tests: [], status: 'gap', gaps: ['needs keys'] } : f));
  assert.deepEqual(checkFlows(flows), []);
});

test('checkFlows reports a missing flow id', () => {
  assert.match(checkFlows(covered.slice(1))[0], /6\.1\b/);
});

function reportDir(files: string[]) {
  const dir = mkdtempSync(join(tmpdir(), 'acc-'));
  for (const f of files) {
    mkdirSync(join(dir, f, '..'), { recursive: true });
    writeFileSync(join(dir, f), 'x');
  }
  return dir;
}

test('checkReportFiles lists every missing artefact', () => {
  const dir = reportDir(['html/index.html', 'junit.xml']);
  assert.deepEqual(checkReportFiles(dir), ['results.json', 'findings.json', 'coverage.md']);
});

test('checkReportFiles passes when all artefacts exist', () => {
  const dir = reportDir(['html/index.html', 'junit.xml', 'results.json', 'findings.json', 'coverage.md']);
  assert.deepEqual(checkReportFiles(dir), []);
});

test('scanSecrets finds a secret in a text file but never returns its value', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sec-'));
  writeFileSync(join(dir, 'a.json'), '{"p":"Hunter2!x"}');
  writeFileSync(join(dir, 'b.html'), 'clean');
  const hits = scanSecrets([dir], ['Hunter2!x']);
  assert.equal(hits.length, 1);
  assert.match(hits[0], /a\.json/);
  assert.ok(!hits[0].includes('Hunter2'));
});

test('scanSecrets ignores empty secrets and flags JWT-shaped tokens in reports', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sec-'));
  writeFileSync(join(dir, 'a.json'), 'token eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.abc123_-xyz');
  assert.equal(scanSecrets([dir], ['']).length, 1);
});
