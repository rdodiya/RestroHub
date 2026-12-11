import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { redact } from '../config/redact';

export type Severity = 'Critical' | 'Medium' | 'Low';
export const severityFor = (tags: string[]): Severity =>
  tags.includes('@p0') ? 'Critical' : tags.includes('@p2') ? 'Low' : 'Medium';
export const areaFor = (lastStatus?: number): 'frontend' | 'backend' =>
  lastStatus !== undefined && lastStatus >= 500 ? 'backend' : 'frontend';

interface Flow { id: string; name: string; status: string; tests: string[] }
const SCRUB = /\.(html|json|xml|md)$/;

function scrub(dir: string, secrets: string[]) {
  if (!existsSync(dir)) return;
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) scrub(p, secrets);
    else if (SCRUB.test(n)) writeFileSync(p, redact(readFileSync(p, 'utf8'), secrets));
  }
}

export default class FindingsReporter implements Reporter {
  private findings: object[] = [];
  private flowResults = new Map<string, { pass: number; fail: number }>();

  onTestEnd(test: TestCase, result: TestResult) {
    const tags = test.tags;
    const flow = tags.find((t) => t.startsWith('@flow-'))?.slice(6) ?? '';
    const bad = result.status === 'failed' || result.status === 'timedOut';
    if (flow && (bad || result.status === 'passed')) {
      const r = this.flowResults.get(flow) ?? { pass: 0, fail: 0 };
      bad ? r.fail++ : r.pass++;
      this.flowResults.set(flow, r);
    }
    if (!bad) return;
    const status = Number(result.annotations?.find((a) => a.type === 'lastStatus')?.description);
    this.findings.push({
      test: test.titlePath().slice(1).join(' > '),
      flow,
      priority: tags.find((t) => /^@p[012]$/.test(t))?.slice(1) ?? 'p1',
      severity: severityFor(tags),
      step: result.errors[0]?.location ? `${result.errors[0].location.file}:${result.errors[0].location.line}` : '',
      area: areaFor(Number.isNaN(status) ? undefined : status),
    });
  }

  onEnd() {
    const dir = join('reports', process.env.RH_RUN_ID ?? 'unknown');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'findings.json'), JSON.stringify(this.findings, null, 2));
    if (existsSync('coverage/flows.json')) {
      const flows: Flow[] = JSON.parse(readFileSync('coverage/flows.json', 'utf8'));
      const rows = flows.map((f) => {
        return `| ${f.id} | ${f.name} | ${this.flowStatus(f.id)} |`;
      });
      writeFileSync(join(dir, 'coverage.md'), ['| Flow | Name | Status |', '|---|---|---|', ...rows, ''].join('\n'));
    }
    scrub(dir, [process.env.RH_SA_PASSWORD ?? '', process.env.RH_TEST_USER_PASSWORD ?? '']);
  }

  private flowStatus(id: string): string {
    const r = this.flowResults.get(id);
    if (!r) return 'gap';
    return r.fail ? 'failing' : 'covered';
  }
}
