import 'dotenv/config';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { checkFlows, checkReportFiles, scanSecrets, staleReport } from './acceptance';

// npm run verify:acceptance — TESTING-PRD section 12 for Track A. Run a suite first; this checks
// the most recent reports/<runid>/ folder. Prints problems only, never a secret value.
const problems: string[] = [];

// (a) flow coverage
problems.push(...checkFlows(JSON.parse(readFileSync('coverage/flows.json', 'utf8'))));

// (b) report artefacts of the latest run
// a folder's own mtime does not change when files inside are rewritten, so rank by its findings.json
const stamp = (p: string) => statSync(existsSync(join(p, 'findings.json')) ? join(p, 'findings.json') : p).mtimeMs;
const runs = existsSync('reports')
  ? readdirSync('reports').map((n) => join('reports', n)).filter((p) => statSync(p).isDirectory())
      .sort((a, b) => stamp(b) - stamp(a))
  : [];
const latest = runs.find((r) => existsSync(join(r, 'findings.json'))) ?? runs[0];
if (!latest) problems.push('no reports/<runid>/ folder: run a suite first');
else {
  problems.push(...checkReportFiles(latest).map((f) => `${latest} is missing ${f}`));
  const stale = staleReport(stamp(latest), Date.now(), 6);
  if (stale) problems.push(stale);
}

// (c) secrets: passwords nowhere; JWTs only allowed in .auth (storageState needs them)
const secrets = [process.env.RH_SA_PASSWORD ?? '', process.env.RH_TEST_USER_PASSWORD ?? ''];
if (latest) problems.push(...scanSecrets([latest], secrets));
problems.push(...scanSecrets(['.auth'], secrets, false));
const ignored = spawnSync('git', ['check-ignore', '-q', '.auth/x']).status === 0;
if (!ignored) problems.push('.auth/ is not git-ignored');

// (d) a seeded @p0 failure must give a non-zero exit code (own config: no app, no tenant needed)
const seeded = spawnSync('npx', ['playwright', 'test', '-c', 'playwright.selfcheck.config.ts'], { shell: true, stdio: 'ignore' });
if (seeded.status === 0) problems.push('a seeded failing @p0 test exited with code 0');

if (problems.length) {
  console.error(`acceptance: ${problems.length} problem(s)\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`acceptance: OK (flows 6.1-6.14, ${latest}, no secrets, seeded @p0 failure exits non-zero)`);
