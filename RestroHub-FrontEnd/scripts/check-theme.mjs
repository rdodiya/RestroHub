// Raw colour check for admin and public UI.
//
// Every app colour lives in src/styles/theme.css and is used through the Tailwind
// token names (bg-surface, text-fg-2, bg-accent ...). This script lists anything
// that bypasses them: Tailwind palette classes, hex, rgb()/rgba()/hsl() literals,
// and the banned decorative motion (transition-all, hover:scale-, animate-bounce,
// animate-ping, bg-clip-text, bg-gradient-to-).
//
// Usage: node scripts/check-theme.mjs [--files] [--no-allow] [paths...]
//   paths      files or folders (default: src), walks .js .jsx .css
//   --files    print only the paths that have matches
//   --no-allow ignore ALLOW_FILES (used for the inventory count)
// Exit code 1 when anything is found, 0 otherwise.
//
// A line is skipped when it, or the line directly above, carries
// `theme-allow: <reason>` with one of these reasons:
//   google-brand    Google sign-in button colours
//   qr-color        QR code colours that must stay scannable
//   restaurant-theme colours that come from a restaurant's own theme
//   photo-overlay   text or scrims over photos
//   token-reader    code that turns --ui-* variables into colour strings
//   food-mark       the regulated veg (green) and non-veg (brown-red) symbol
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ALLOW_FILES = [
  'src/styles/theme.css',
  'src/styles/variables.css',
  'src/styles/global.css',
  'src/data/defaultTheme.js',
  'src/components/customer/',
  'src/layouts/CustomerLayout.jsx',
  'src/pages/customer/',
];

const REASONS = [
  'google-brand',
  'qr-color',
  'restaurant-theme',
  'photo-overlay',
  'token-reader',
  'food-mark',
];
const ALLOW_MARK = new RegExp(`theme-allow:\\s*(?:${REASONS.join('|')})\\b`);

const UTIL =
  'bg|text|border|ring|ring-offset|from|via|to|fill|stroke|divide|outline|placeholder|shadow|accent|caret|decoration';
const HUE =
  'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|brand';

const PATTERNS = [
  new RegExp(`(?<![\\w-])(?:[\\w-]+:)*(?:${UTIL})-(?:${HUE})(?:-\\d{2,3})?(?:\\/\\d+)?\\b`, 'g'),
  new RegExp(`(?<![\\w-])(?:[\\w-]+:)*(?:${UTIL})-(?:white|black)(?:\\/\\d+)?\\b`, 'g'),
  /#[0-9a-fA-F]{3,8}\b/g,
  /rgba?\((?!\s*var\()/g,
  /hsla?\(/g,
  /transition-all|hover:scale-|animate-bounce|animate-ping|bg-clip-text|bg-gradient-to-/g,
];

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function toPosixRel(filePath) {
  const abs = path.resolve(ROOT, filePath);
  return path.relative(ROOT, abs).split(path.sep).join('/');
}

export function findRawColours(text, filePath, { allow = true } = {}) {
  if (allow && ALLOW_FILES.some((p) => toPosixRel(filePath).startsWith(p))) return [];
  const lines = text.split(/\r?\n/);
  const found = [];
  lines.forEach((line, i) => {
    if (ALLOW_MARK.test(line) || (i > 0 && ALLOW_MARK.test(lines[i - 1]))) return;
    for (const re of PATTERNS) {
      for (const m of line.matchAll(re)) found.push({ line: i + 1, match: m[0] });
    }
  });
  return found;
}

function walk(p, out) {
  const stat = fs.statSync(p);
  if (stat.isDirectory()) {
    for (const name of fs.readdirSync(p)) walk(path.join(p, name), out);
  } else if (/\.(jsx?|css)$/.test(p)) {
    out.push(p);
  }
  return out;
}

function main(argv) {
  const filesOnly = argv.includes('--files');
  const allow = !argv.includes('--no-allow');
  const targets = argv.filter((a) => !a.startsWith('--'));
  const files = (targets.length ? targets : ['src']).flatMap((t) => walk(t, []));
  let hit = false;
  for (const file of files) {
    const rel = toPosixRel(file);
    const found = findRawColours(fs.readFileSync(file, 'utf8'), file, { allow });
    if (!found.length) continue;
    hit = true;
    if (filesOnly) console.log(rel);
    else for (const f of found) console.log(`${rel}:${f.line}: ${f.match}`);
  }
  process.exitCode = hit ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2));
}
