// Shared class strings for the tableside template. Colours only from the restaurant theme
// (site-* in tailwind.config.js -> --color-*), never app --ui-* tokens.
export const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-site-primary';

export const fieldClass =
  'block w-full rounded-lg border-site-line bg-site-bg-2 px-3 py-2.5 text-base text-site-fg caret-site-primary placeholder:text-site-fg-3 focus:border-site-primary focus:ring-1 focus:ring-site-primary sm:text-sm';

export const primaryButton = `inline-flex items-center justify-center gap-2 rounded-xl bg-site-button font-semibold text-site-on-button transition-[opacity,transform] duration-150 active:scale-[0.98] disabled:opacity-50 motion-reduce:transition-none ${focusRing}`;

export const quietButton = `inline-flex items-center justify-center gap-2 rounded-xl border border-site-line font-semibold text-site-fg transition-colors duration-150 hover:border-site-primary hover:text-site-primary ${focusRing}`;
