import { test } from 'node:test';
import assert from 'node:assert/strict';
import { redact } from './redact';

test('masks secret', () => {
  assert.ok(!redact('pw=Hunter2!x', ['Hunter2!x']).includes('Hunter2'));
});
test('masks JWT and bearer', () => {
  const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig_nature-1';
  assert.ok(!redact(`t=${jwt}`, []).includes('eyJ'));
  assert.ok(!redact('Authorization: Bearer abc.def.ghi', []).includes('abc.def'));
});
test('empty secrets ok, empty-string secret ignored', () => {
  assert.equal(redact('hello', []), 'hello');
  assert.equal(redact('hello', ['']), 'hello');
});
test('regex metacharacter secret masked', () => {
  assert.equal(redact('x a+b( y', ['a+b(']), 'x [REDACTED] y');
});
