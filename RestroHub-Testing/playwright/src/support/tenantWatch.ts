import type { Page } from '@playwright/test';

/**
 * Observes what the browser itself receives (no calls of our own): every /api/ response body is
 * scanned for the markers (names/emails of the other tenant), and statuses are kept per URL.
 */
export function watchResponses(page: Page, markers: string[]) {
  const leaks: string[] = [];
  const statuses: { url: string; status: number }[] = [];
  const pending: Promise<void>[] = [];
  page.on('response', (r) => {
    if (!r.url().includes('/api/')) return;
    statuses.push({ url: r.url(), status: r.status() });
    pending.push(
      r.text().then((t) => {
        for (const m of markers) if (t.includes(m)) leaks.push(`${r.status()} ${r.url()} carried "${m}"`);
      }, () => { /* body gone after navigation */ }),
    );
  });
  return {
    leaks,
    statuses,
    /** Waits for body scans still running; call after the page settled. */
    settled: () => Promise.all(pending).then(() => undefined),
  };
}
