import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

export interface FlowEntry { id: string; name?: string; status?: string; tests?: string[]; gaps?: string[] }

export const FLOW_IDS = Array.from({ length: 14 }, (_, i) => `6.${i + 1}`);
// the reporters in playwright.config.ts write these under reports/<runid>/
export const REPORT_FILES = ['html/index.html', 'junit.xml', 'results.json', 'findings.json', 'coverage.md'];
const TEXT = /\.(html|json|xml|md|txt|log)$/;
const JWT = /eyJ[\w-]{5,}\.[\w-]{5,}\.[\w-]{3,}/;

/** Every flow 6.1-6.14 needs at least one test, or an explicit gap with a reason. */
export function checkFlows(flows: FlowEntry[]): string[] {
  return FLOW_IDS.flatMap((id) => {
    const f = flows.find((x) => x.id === id);
    if (!f) return [`flow ${id} is missing from coverage/flows.json`];
    if (f.tests?.length || f.gaps?.length) return [];
    return [`flow ${id} has no test and no gap reason`];
  });
}

/** A message when the newest report is older than `maxHours`: the check must judge a run just made, not an old one. */
export function staleReport(mtimeMs: number, nowMs: number, maxHours: number): string | undefined {
  const hours = (nowMs - mtimeMs) / 3600_000;
  return hours > maxHours ? `latest report is ${Math.floor(hours)} hours old: run a suite first` : undefined;
}

/** Names of the artefacts missing from a run's report folder. */
export function checkReportFiles(dir: string): string[] {
  return REPORT_FILES.filter((f) => !existsSync(join(dir, f)));
}

function* textFiles(dir: string): Generator<string> {
  if (!existsSync(dir)) return;
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) yield* textFiles(p);
    else if (TEXT.test(n)) yield p;
  }
}

/**
 * Files (never the matched value) that contain a secret or, when `jwt` is set, a JWT-shaped token.
 * Binary traces and videos cannot be scanned; the login specs switch them off instead.
 */
export function scanSecrets(dirs: string[], secrets: string[], jwt = true): string[] {
  const needles = secrets.filter(Boolean);
  const hits: string[] = [];
  for (const dir of dirs) {
    for (const file of textFiles(dir)) {
      const body = readFileSync(file, 'utf8');
      const why = needles.some((s) => body.includes(s)) ? 'secret value' : jwt && JWT.test(body) ? 'JWT-shaped token' : '';
      if (why) hits.push(`${file}: ${why}`);
    }
  }
  return hits;
}
