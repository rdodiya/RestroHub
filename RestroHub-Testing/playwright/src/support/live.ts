import type { Page } from '@playwright/test';
import { createInterface } from 'node:readline';

const on = (v?: string) => ['1', 'true'].includes((v ?? '').trim().toLowerCase());

/** In live mode log the step label; pause only when RH_LIVE_PAUSE=1. */
export async function liveStep(page: Page, label: string): Promise<void> {
  if (!on(process.env.RH_LIVE)) return;
  console.log(`[live] ${label}`);
  if (process.env.RH_LIVE_PAUSE === '1') await page.pause();
}

/** Live mode only: prompt once for missing super admin creds (password not echoed). Memory only. */
export async function promptMissingCreds(): Promise<void> {
  if (!on(process.env.RH_LIVE) || !process.stdin.isTTY) return;
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  const ask = (q: string, hide: boolean) =>
    new Promise<string>((res) => {
      const w = (rl as any)._writeToOutput;
      if (hide) (rl as any)._writeToOutput = () => {};
      rl.question(q, (a) => {
        (rl as any)._writeToOutput = w;
        if (hide) process.stdout.write('\n');
        res(a);
      });
      if (hide) process.stdout.write(q);
    });
  if (!process.env.RH_SA_EMAIL) process.env.RH_SA_EMAIL = (await ask('Super admin email: ', false)).trim();
  if (!process.env.RH_SA_PASSWORD) process.env.RH_SA_PASSWORD = await ask('Super admin password: ', true);
  rl.close();
}
