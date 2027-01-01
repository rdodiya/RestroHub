import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../src/styles/theme.css', import.meta.url), 'utf8');

function block(selector) {
  const start = css.indexOf(`${selector} {`);
  assert.ok(start >= 0, `missing ${selector} block`);
  const body = css.slice(start, css.indexOf('}', start));
  const vars = {};
  for (const m of body.matchAll(/--ui-([\w-]+):\s*(\d+)\s+(\d+)\s+(\d+)\s*;/g)) {
    vars[m[1]] = [m[2], m[3], m[4]].map(Number);
  }
  return vars;
}

function luminance([r, g, b]) {
  const c = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const STATUSES = [
  'pending',
  'confirmed',
  'preparing',
  'ready',
  'served',
  'billed',
  'completed',
  'cancelled',
];
const PAIRS = [
  ['fg', 'canvas'],
  ['fg', 'surface'],
  ['fg-2', 'surface'],
  ['fg-2', 'raised'],
  ['fg-3', 'raised'],
  ['fg-3', 'surface'],
  ['on-accent', 'accent'],
  ['accent-ink', 'raised'],
  ['accent-ink', 'accent-soft'],
  ['ok', 'ok-bg'],
  ['warn', 'warn-bg'],
  ['danger', 'danger-bg'],
  ['canvas', 'danger'],
  ...STATUSES.map((s) => [`st-${s}`, `st-${s}-bg`]),
];

const themes = { light: block(':root'), dark: block(':root.dark') };

test('light and dark define the same tokens', () => {
  assert.deepEqual(Object.keys(themes.dark).sort(), Object.keys(themes.light).sort());
  assert.ok(Object.keys(themes.light).length > 30);
});

for (const [name, vars] of Object.entries(themes)) {
  test(`${name} theme text pairs reach 4.5:1`, () => {
    for (const [fg, bg] of PAIRS) {
      assert.ok(vars[fg] && vars[bg], `${name}: missing ${fg} or ${bg}`);
      const ratio = contrast(vars[fg], vars[bg]);
      assert.ok(ratio >= 4.5, `${name}: ${fg} on ${bg} is ${ratio.toFixed(2)}`);
    }
  });
}
