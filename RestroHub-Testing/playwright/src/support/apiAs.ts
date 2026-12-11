import type { Page } from '@playwright/test';

// Direct API calls with the logged-in page's own bearer token, for cases the UI cannot express
// (non-existent ids) and for reading what another account would see. Sent from the page so CORS
// and the token match a real browser call. Default is the local dev API (RH_API_URL overrides).
const API = (process.env.RH_API_URL || 'http://localhost:8181/restroly').replace(/\/$/, '');

export async function apiAs(page: Page, method: string, path: string, body?: unknown) {
  return page.evaluate(async ({ url, method, body }) => {
    const token = localStorage.getItem('accessToken') || sessionStorage.getItem('accessToken');
    const r = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await r.text();
    let json: any; try { json = JSON.parse(text); } catch { json = text; }
    return { status: r.status, body: json };
  }, { url: `${API}${path}`, method, body });
}
