import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEnv, EnvError } from './env.ts';

const base = { RH_SA_EMAIL: 'a@b.test', RH_SA_PASSWORD: 'sekret-pw', RH_WEB_URL: 'http://localhost:3001' };

test('missing RH_SA_EMAIL names var, never values', () => {
  assert.throws(
    () => loadEnv({ ...base, RH_SA_EMAIL: undefined }),
    (e: Error) => e instanceof EnvError && e.message.includes('RH_SA_EMAIL') && !e.message.includes('sekret-pw'),
  );
});
test('reports all problems at once', () => {
  assert.throws(() => loadEnv({}), (e: Error) => /RH_SA_EMAIL/.test(e.message) && /RH_SA_PASSWORD/.test(e.message) && /RH_WEB_URL/.test(e.message));
});
test('non-allowed host throws', () => {
  assert.throws(() => loadEnv({ ...base, RH_WEB_URL: 'https://example.com' }), /host not allowed/);
});
test('localhost passes; writes default true', () => {
  const e = loadEnv(base);
  assert.equal(e.allowWrites, true);
  assert.equal(e.suite, 'smoke');
  assert.deepEqual(e.browsers, ['chromium']);
  assert.equal(e.live, false);
});
test('allowed remote host: writes default false, explicit override works', () => {
  const r = { ...base, RH_WEB_URL: 'https://example.com', RH_ALLOWED_HOSTS: 'example.com' };
  assert.equal(loadEnv(r).allowWrites, false);
  assert.equal(loadEnv({ ...r, RH_ALLOW_WRITES: 'true' }).allowWrites, true);
});
test('bogus suite throws', () => {
  assert.throws(() => loadEnv({ ...base, RH_SUITE: 'bogus' }), /RH_SUITE/);
});
test('runId format', () => {
  assert.match(loadEnv(base).runId, /^[a-z0-9]{8}$/);
});
test('generated password is strong', () => {
  const p = loadEnv(base).testUserPassword;
  assert.ok(p.length >= 12 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p) && /[^A-Za-z0-9]/.test(p));
});
test('allowed hosts are lowercased', () => {
  assert.doesNotThrow(() => loadEnv({ ...base, RH_WEB_URL: 'https://example.com', RH_ALLOWED_HOSTS: 'Example.COM' }));
});
test('bad boolean throws, empty uses default', () => {
  assert.throws(() => loadEnv({ ...base, RH_ALLOW_WRITES: 'maybe' }), /RH_ALLOW_WRITES/);
  assert.throws(() => loadEnv({ ...base, RH_LIVE: 'yes' }), /RH_LIVE/);
  assert.equal(loadEnv({ ...base, RH_ALLOW_WRITES: '' }).allowWrites, true);
  assert.equal(loadEnv({ ...base, RH_ALLOW_WRITES: '0' }).allowWrites, false);
});
test('browsers deduped', () => {
  assert.deepEqual(loadEnv({ ...base, RH_BROWSERS: 'chromium,chromium,firefox' }).browsers, ['chromium', 'firefox']);
});
