import { expect, type Locator, type Page } from '@playwright/test';

// /admin/marketing/website (Website.jsx + ThemeSelector.jsx). The Template section lists four
// buttons; on a Free plan (or no plan) the premium two are disabled and carry an "Upgrade" badge.
// Save sends PATCH /sites/<slug>/config with fetch; a refused save shows the server message.
export type TemplateName = 'Modern' | 'Luxury' | 'Classic' | 'Vibrant';

export class WebsitePage {
  constructor(private page: Page) {}

  /** Opens the builder; resolves once the template buttons and the plan lookup both settled. */
  async goto() {
    const plan = this.page.waitForResponse((r) => /\/restaurant\/\d+\/subscription$/.test(r.url()));
    await this.page.goto('/admin/marketing/website', { waitUntil: 'domcontentloaded' });
    await expect(this.page.getByRole('heading', { name: 'Website Customization' })).toBeVisible();
    await plan;
    await expect(this.template('Modern')).toBeVisible();
  }

  template(name: TemplateName): Locator {
    return this.page.getByRole('button', { name: new RegExp(`^${name}`) });
  }
  upgradeBadge(name: TemplateName): Locator { return this.template(name).getByText('Upgrade'); }
  saveButton() { return this.page.getByRole('button', { name: /Save Changes|Retry Save|Saved Successfully/ }); }

  async pick(name: TemplateName) {
    await this.template(name).click();
    await expect(this.template(name)).toHaveAttribute('aria-pressed', 'true');
  }

  async save() {
    await this.page.getByRole('button', { name: 'Save Changes' }).click();
  }

  // ---- live preview (WebsitePreview.jsx): an iframe of /Restrohub/<slug>/<branchId>?preview=1 ----
  iframe() { return this.page.locator('iframe[title="Restaurant website preview"]'); }
  /** The address text in the fake browser bar above the iframe. */
  addressBar() { return this.page.locator('div.truncate.font-mono'); }
  device(name: 'Desktop' | 'Tablet' | 'Mobile') { return this.page.getByRole('button', { name }); }
  viewportBadge() { return this.page.getByText(/^Viewport: /); }
  reload() { return this.page.getByRole('button', { name: /Reload/ }); }
  openLiveSite() { return this.page.getByRole('link', { name: /Open Live Site/ }); }
  async iframeWidth(): Promise<number> { return (await this.iframe().boundingBox())!.width; }

  /** The preview as a Frame (same locator API as a Page, so CustomerMenuPage can drive it). */
  async frame(): Promise<Page> {
    await expect(this.iframe()).toBeVisible();
    const handle = await this.iframe().elementHandle();
    const frame = (await handle!.contentFrame())!;
    await frame.waitForLoadState('load');
    return frame as unknown as Page;
  }
}
