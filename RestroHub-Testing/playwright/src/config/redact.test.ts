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
test('empty secrets ok, empty and short secrets ignored', () => {
  assert.equal(redact('hello', []), 'hello');
  assert.equal(redact('hello', ['']), 'hello');
  assert.equal(redact('abc abc', ['abc']), 'abc abc');
});
test('regex metacharacter secret masked', () => {
  assert.equal(redact('x a+b( y', ['a+b(']), 'x [REDACTED] y');
});
test('escaped variants masked', () => {
  const s = 'p"w<&>\'\\9z';
  for (const text of [JSON.stringify({ p: s }), 'p&quot;w&lt;&amp;&gt;&#39;\\9z', 'p&quot;w&lt;&amp;&gt;\'\\9z']) {
    assert.ok(!redact(text, [s]).includes('9z'), text);
  }
});
test('longest secret first', () => {
  assert.equal(redact('abcdXYZ', ['abcd', 'abcdXYZ']), '[REDACTED]');
});
test('Basic auth and cookie headers masked', () => {
  const o = redact('Authorization: Basic dXNlcjpwdw==\nCookie: sid=abc; x=y\nSet-Cookie: sid=zzz; Path=/', []);
  assert.ok(!/dXNl|sid=/.test(o));
});
