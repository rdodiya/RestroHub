import { existsSync, mkdirSync, readFileSync, rmdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/*
 * The API rate-limits POST login/register/forgot-password/... to 10 per 60s per client IP
 * (SpamProtectionFilter, app.spam-protection.rate-limit.*). All workers share one IP, so every
 * real call to those endpoints first takes a slot here (shared file + lock dir across processes)
 * and waits only as long as the window requires. Budget is 8 of 10, leaving room for retries.
 */
const FILE = join(tmpdir(), 'rh-auth-gate.json');
const LOCK = join(tmpdir(), 'rh-auth-gate.lock');
const MAX = 8;
const WINDOW_MS = 61_000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function withLock<T>(fn: () => T): Promise<T> {
  for (let i = 0; ; i++) {
    try { mkdirSync(LOCK); break; } catch {
      if (i > 400) { try { rmdirSync(LOCK); } catch { /* stale lock */ } }
      await sleep(25);
    }
  }
  try { return fn(); } finally { try { rmdirSync(LOCK); } catch { /* gone */ } }
}

/** Resolves when a request to a rate-limited auth endpoint may be sent. */
export async function authGate(): Promise<void> {
  for (;;) {
    const wait = await withLock(() => {
      const now = Date.now();
      const hits: number[] = (existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : []).filter((t: number) => now - t < WINDOW_MS);
      if (hits.length < MAX) { hits.push(now); writeFileSync(FILE, JSON.stringify(hits)); return 0; }
      writeFileSync(FILE, JSON.stringify(hits));
      return hits[0] + WINDOW_MS - now;
    });
    if (!wait) return;
    await sleep(Math.min(wait, 2000));
  }
}
