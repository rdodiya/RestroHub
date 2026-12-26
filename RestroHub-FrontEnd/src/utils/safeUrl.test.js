import test from 'node:test';
import assert from 'node:assert/strict';
import { safeUrl } from './safeUrl.js';

test('keeps http(s), mailto, tel and relative links', () => {
  for (const url of [
    'https://maps.google.com/?q=Goa',
    'http://x.test',
    'mailto:a@b.c',
    'tel:+91123',
    '#menu',
    '/privacy',
    'menu',
  ]) {
    assert.equal(safeUrl(url), url);
  }
});

test('replaces script and data links with the fallback', () => {
  assert.equal(safeUrl('javascript:alert(1)', '#menu'), '#menu');
  assert.equal(safeUrl(' JavaScript:alert(1)'), '#');
  assert.equal(safeUrl('java\tscript:alert(1)'), '#');
  assert.equal(safeUrl('data:text/html,<script>alert(1)</script>'), '#');
  assert.equal(safeUrl(undefined, '#menu'), '#menu');
});
