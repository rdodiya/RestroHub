import type { Page } from '@playwright/test';

// Fake third parties so tests never call the real service.
export const stubs = {
  /** Image upload (backend uses Cloudinary; these cover any direct browser call and delivery URLs). */
  async cloudinary(page: Page) {
    const url = 'https://res.cloudinary.com/stub/image/upload/stub.png';
    await page.route(/https:\/\/api\.cloudinary\.com\/.*/, (r) =>
      r.fulfill({ json: { secure_url: url, url, public_id: 'stub' } }));
    await page.route(/https:\/\/res\.cloudinary\.com\/.*/, (r) =>
      r.fulfill({ contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64') }));
  },
  /** @react-oauth/google loads https://accounts.google.com/gsi/client on /login. */
  async googleOAuth(page: Page) {
    await page.route(/https:\/\/accounts\.google\.com\/.*/, (r) =>
      r.fulfill({ contentType: 'application/javascript', body: '/* stubbed google gsi */' }));
  },
  /**
   * Fake Google Identity Services: renders a "Sign in with Google" button; a click hands
   * `credential` to the app ('select') or does nothing ('cancel', like closing the chooser).
   */
  async googleSignIn(page: Page, mode: 'select' | 'cancel', credential = 'stub-credential') {
    const body = `window.google={accounts:{id:{
      initialize(c){window.__gsi=c},
      renderButton(el){const b=document.createElement('button');b.type='button';b.textContent='Sign in with Google';
        b.onclick=()=>{${mode === 'select' ? `window.__gsi.callback({credential:${JSON.stringify(credential)}})` : ''}};el.appendChild(b)},
      prompt(){},cancel(){},disableAutoSelect(){},revoke(){}}}};`;
    await page.route(/https:\/\/accounts\.google\.com\/.*/, (r) =>
      r.fulfill({ contentType: 'application/javascript', body }));
  },
  /** upi:// is a browser scheme and cannot be routed, so record attempts instead (window.__upiOpened). */
  async upi(page: Page) {
    await page.addInitScript(() => {
      (window as any).__upiOpened = [];
      document.addEventListener('click', (e) => {
        const a = (e.target as Element).closest?.('a[href^="upi:"]') as HTMLAnchorElement | null;
        if (a) { e.preventDefault(); (window as any).__upiOpened.push(a.href); }
      }, true);
      const open = window.open;
      window.open = (u?: string | URL, ...rest) =>
        String(u).startsWith('upi:') ? ((window as any).__upiOpened.push(String(u)), null) : open(u, ...rest);
    });
  },
};
