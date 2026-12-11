import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { redact } from '../config/redact';

export type Severity = 'Critical' | 'Medium' | 'Low';
// "High" is intentionally unused: @p0 maps to Critical.
export const severityFor = (tags: string[]): Severity =>
  tags.includes('@p0') ? 'Critical' : tags.includes('@p2') ? 'Low' : 'Medium';
export const areaFor = (lastStatus?: number): 'frontend' | 'backend' =>
  lastStatus !== undefined && lastStatus >= 500 ? 'backend' : 'frontend';
/** Extract a 5xx status mentioned near "status"/"response" in an error message. */
export const statusFromMessage = (msg = ''): number | undefined => {
  const m = /(?:status|response).{0,30}?\b(5\d\d)\b|\b(5\d\d)\b\D{0,15}(?:status|response)/i.exec(msg);
  return m ? Number(m[1] ?? m[2]) : undefined;
};

interface Flow { id: string; name: string; status: string; tests: string[] }
interface Opts { outDir?: string; flowsFile?: string }
const SCRUB = /\.(html|json|xml|md)$/;

function scrub(dir: string, secrets: string[]) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) scrub(p, secrets);
    else if (SCRUB.test(n)) writeFileSync(p, redact(readFileSync(p, 'utf8'), secrets));
  }
}

// errors go to stderr without content and never escape the reporter
function guard(label: string, fn: () => void) {
  try {
    fn();
  } catch (e) {
    const code = (e as NodeJS.ErrnoException)?.code ?? (e as Error)?.name ?? 'error';
    process.stderr.write(`reporter: ${label} failed (${code})\n`);
  }
}

export default class FindingsReporter implements Reporter {
  private findings: object[] = [];
  private flowResults = new Map<string, { pass: number; fail: number }>();
  private flowTests = new Map<string, Set<string>>();
  constructor(private opts: Opts = {}) {}

  onTestEnd(test: TestCase, result: TestResult) {
    const tags = test.tags;
    const flow = tags.find((t) => t.startsWith('@flow-'))?.slice(6) ?? '';
    const passed = result.status === 'passed';
    const bad = result.status === 'failed' || result.status === 'timedOut';
    // only the final attempt counts; a pass on any attempt is final
    if (!passed && !(bad && result.retry === test.retries)) return;
    if (flow) {
      const r = this.flowResults.get(flow) ?? { pass: 0, fail: 0 };
      if (bad) r.fail++;
      else r.pass++;
      this.flowResults.set(flow, r);
      (this.flowTests.get(flow) ?? this.flowTests.set(flow, new Set()).get(flow)!).add(test.title);
    }
    const flaky = passed && result.retry > 0;
    if (!bad && !flaky) return;
    const err = result.errors[0];
    const ann = Number(result.annotations?.find((a) => a.type === 'lastStatus')?.description);
    const status = Number.isNaN(ann) ? statusFromMessage(err?.message) : ann;
    const stepTitle = result.steps.find((s) => s.error)?.title;
    this.findings.push({
      test: test.titlePath().slice(1).join(' > '),
      flow,
      priority: tags.find((t) => /^@p[012]$/.test(t))?.slice(1) ?? 'p1',
      severity: severityFor(tags),
      step: stepTitle ?? (err?.location ? `${err.location.file}:${err.location.line}` : ''),
      area: areaFor(status),
      ...(flaky ? { flaky: true } : {}),
    });
  }

  onEnd() {
    const dir = this.opts.outDir ?? join('reports', process.env.RH_RUN_ID ?? 'unknown');
    guard('findings.json', () => {
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'findings.json'), JSON.stringify(this.findings, null, 2));
    });
    guard('coverage.md', () => {
      const file = this.opts.flowsFile ?? 'coverage/flows.json';
      if (!existsSync(file)) return;
      const flows: Flow[] = JSON.parse(readFileSync(file, 'utf8'));
      const rows = flows.map((f) => {
        const tests = [...new Set([...f.tests, ...(this.flowTests.get(f.id) ?? [])])];
        return `| ${f.id} | ${f.name} | ${this.flowStatus(f, tests)} | ${tests.join('; ')} |`;
      });
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'coverage.md'), ['| Flow | Name | Status | Tests |', '|---|---|---|---|', ...rows, ''].join('\n'));
    });
    // Limit: the Playwright HTML report embeds data as a base64 zip, and videos/traces are binary;
    // none can be text-scrubbed. Task 4's secret scan must cover them.
    guard('scrub', () => {
      if (existsSync(dir)) scrub(dir, [process.env.RH_SA_PASSWORD ?? '', process.env.RH_TEST_USER_PASSWORD ?? '']);
    });
  }

  private flowStatus(f: Flow, tests: string[]): string {
    const r = this.flowResults.get(f.id);
    if (r) return r.fail ? 'failing' : 'covered';
    return tests.length ? 'not run in this suite' : 'gap';
  }
}
