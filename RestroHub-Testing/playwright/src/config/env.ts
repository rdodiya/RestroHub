import { randomBytes, randomInt } from 'node:crypto';

export type Suite = 'smoke' | 'regression' | 'full';
export type Browser = 'chromium' | 'firefox' | 'webkit';

export interface Env {
  saEmail: string;
  saPassword: string;
  webUrl: URL;
  suite: Suite;
  browsers: Browser[];
  allowWrites: boolean;
  testUserPassword: string;
  allowedHosts: string[];
  runId: string;
  live: boolean;
}

export class EnvError extends Error {
  constructor(public problems: string[]) {
    super(`Invalid test environment:\n - ${problems.join('\n - ')}`);
    this.name = 'EnvError';
  }
}

const LOCAL = new Set(['localhost', '127.0.0.1', '[::1]']);
const list = (v?: string) => (v ?? '').split(',').map((s) => s.trim()).filter(Boolean);
// empty/undefined -> fallback; anything other than true/false/1/0 is recorded as a problem
function bool(name: string, v: string | undefined, fallback: boolean, p: string[]): boolean {
  const t = (v ?? '').trim().toLowerCase();
  if (!t) return fallback;
  if (['true', '1'].includes(t)) return true;
  if (['false', '0'].includes(t)) return false;
  p.push(`${name} must be true, false, 1 or 0`);
  return fallback;
}

function genPassword(): string {
  const pick = (s: string) => s[randomInt(s.length)];
  const chars = [pick('ABCDEFGHJKLMNPQRSTUVWXYZ'), pick('abcdefghijkmnpqrstuvwxyz'), pick('23456789'), pick('!@#$%^&*')];
  return chars.join('') + randomBytes(9).toString('base64url') + 'aA1!';
}

function genRunId(): string {
  const a = 'abcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from({ length: 8 }, () => a[randomInt(a.length)]).join('');
}

export function loadEnv(raw: NodeJS.ProcessEnv): Env {
  const p: string[] = [];
  const saEmail = raw.RH_SA_EMAIL?.trim() ?? '';
  const saPassword = raw.RH_SA_PASSWORD ?? '';
  if (!saEmail) p.push('RH_SA_EMAIL is required');
  if (!saPassword) p.push('RH_SA_PASSWORD is required');

  const allowedHosts = list(raw.RH_ALLOWED_HOSTS).map((h) => h.toLowerCase());
  let webUrl: URL | undefined;
  if (!raw.RH_WEB_URL) p.push('RH_WEB_URL is required');
  else {
    try {
      webUrl = new URL(raw.RH_WEB_URL);
      if (!LOCAL.has(webUrl.hostname) && !allowedHosts.includes(webUrl.hostname)) {
        p.push(`RH_WEB_URL host not allowed: ${webUrl.hostname} (add to RH_ALLOWED_HOSTS)`);
      }
    } catch {
      p.push('RH_WEB_URL is not a valid URL');
    }
  }

  const suite = (raw.RH_SUITE?.trim() || 'smoke') as Suite;
  if (!['smoke', 'regression', 'full'].includes(suite)) p.push('RH_SUITE must be smoke, regression or full');

  const browsers = [...new Set(list(raw.RH_BROWSERS).length ? list(raw.RH_BROWSERS) : ['chromium'])] as Browser[];
  if (browsers.some((b) => !['chromium', 'firefox', 'webkit'].includes(b))) {
    p.push('RH_BROWSERS must be a comma list of chromium, firefox, webkit');
  }

  const runId = raw.RH_RUN_ID?.trim() || genRunId();
  if (!/^[a-z0-9]{8}$/.test(runId)) p.push('RH_RUN_ID must match [a-z0-9]{8}');

  const isLocal = !!webUrl && LOCAL.has(webUrl.hostname);
  const allowWrites = bool('RH_ALLOW_WRITES', raw.RH_ALLOW_WRITES, isLocal, p);
  const live = bool('RH_LIVE', raw.RH_LIVE, false, p);

  if (p.length || !webUrl) throw new EnvError(p);

  return {
    saEmail,
    saPassword,
    webUrl,
    suite,
    browsers,
    allowWrites,
    testUserPassword: raw.RH_TEST_USER_PASSWORD || genPassword(),
    allowedHosts,
    runId,
    live,
  };
}
