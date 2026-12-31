import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findRawColours } from './check-theme.mjs';

test('flags palette classes with variants', () => {
  const found = findRawColours(
    '<div className="bg-gray-50 dark:hover:text-blue-600 border-red-500/40 text-white">',
    'src/x.jsx'
  );
  assert.equal(found.length, 4);
  assert.ok(found.every((f) => f.line === 1));
});

test('flags hex and rgba but not rgb(var())', () => {
  assert.equal(findRawColours("color: '#f97316'", 'src/x.jsx').length, 1);
  assert.equal(findRawColours("bg: 'rgba(0,0,0,.5)'", 'src/x.jsx').length, 1);
  assert.deepEqual(findRawColours('"rgb(var(--ui-accent) / 0.2)"', 'src/x.jsx'), []);
});

test('flags banned motion', () => {
  assert.equal(findRawColours('transition-all hover:scale-105', 'src/x.jsx').length, 2);
});

test('ignores tokens and anchors', () => {
  assert.deepEqual(
    findRawColours(
      'bg-surface text-fg-3 border-line-strong href="#features" transition-colors',
      'src/x.jsx'
    ),
    []
  );
});

test('honours theme-allow on same and previous line', () => {
  const text = '{/* theme-allow: google-brand */}\nclassName="bg-white"\n<div />';
  assert.deepEqual(findRawColours(text, 'src/x.jsx'), []);
  assert.deepEqual(findRawColours('bg-white // theme-allow: photo-overlay', 'src/x.jsx'), []);
});

test('skips allow-listed files', () => {
  assert.deepEqual(findRawColours('bg-gray-50', 'src/components/customer/HeroSection.jsx'), []);
});
