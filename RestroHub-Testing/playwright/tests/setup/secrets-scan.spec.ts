import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Review Focus 1: typed passwords must never reach reports or saved auth state.
// Reports of the current run are written after the tests, so this scans earlier runs' reports;
// run the suite twice to cover a run's own output.
const files = (dir: string): string[] =>
  !existsSync(dir)
    ? []
    : readdirSync(dir).flatMap((f) => {
        const p = join(dir, f);
        return statSync(p).isDirectory() ? files(p) : [p];
      });
const TEXT = /\.(html|json|xml|txt|md|log|js|css)$/i;

test('passwords never appear in reports/ or .auth/ @smoke @p0', () => {
  const secrets = [process.env.RH_SA_PASSWORD, process.env.RH_TEST_USER_PASSWORD].filter((s): s is string => !!s && s.length >= 4);
  const hits: string[] = [];
  for (const f of [...files('reports'), ...files('.auth')].filter((f) => TEXT.test(f))) {
    const text = readFileSync(f, 'utf8');
    for (const s of secrets) if (text.includes(s)) hits.push(f);
  }
  expect(hits).toEqual([]);
});

test('JWTs only live in git-ignored .auth/ @smoke @p0', () => {
  const jwt = /eyJ[\w-]*\.[\w-]+\.[\w-]*/;
  const hits = files('reports').filter((f) => TEXT.test(f) && jwt.test(readFileSync(f, 'utf8')));
  expect(hits).toEqual([]);
  // throws (exit 1) when the path is not ignored
  for (const p of ['.auth/x.json', 'reports/x.html']) execFileSync('git', ['check-ignore', '-q', p]);
});
