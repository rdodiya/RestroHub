// tailwind.config.js
// App colours come from CSS variables in src/styles/theme.css (light and dark).
// Use the semantic names below (bg-surface, text-fg-2, bg-accent ...), never raw palette classes.
const ui = (name) => `rgb(var(--ui-${name}) / <alpha-value>)`;
const names = [
  'canvas',
  'surface',
  'surface-2',
  'raised',
  'line',
  'line-strong',
  'rail',
  'rail-2',
  'rail-fg',
  'rail-muted',
  'fg',
  'fg-2',
  'fg-3',
  'accent',
  'accent-hover',
  'on-accent',
  'accent-ink',
  'accent-soft',
  'accent-line',
  'turq',
  'turq-ink',
  'turq-soft',
  'ok',
  'ok-bg',
  'warn',
  'warn-bg',
  'danger',
  'danger-bg',
  'danger-line',
  'veg',
  'nonveg',
  'scrim',
  ...[
    'pending',
    'confirmed',
    'preparing',
    'ready',
    'served',
    'billed',
    'completed',
    'cancelled',
  ].flatMap((s) => [`st-${s}`, `st-${s}-bg`]),
];

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  // .admin-dark  → toggled by AdminThemeContext (admin panel only)
  // .dark        → toggled by PublicLayout based on system preference (login / public pages)
  // Both activate Tailwind's dark: variants; CSS-variable-based customer template is unaffected.
  darkMode: ['selector', ['.dark', '.admin-dark']],
  theme: {
    extend: {
      colors: {
        ...Object.fromEntries(names.map((n) => [n, ui(n)])),
        // Customer pages: a restaurant's own theme (--color-* set by SiteContext.applyTheme).
        // Plain var() values, so opacity modifiers (/50) do not apply; use color-mix in CSS.
        site: {
          primary: 'var(--color-primary)',
          'primary-hover': 'var(--color-primary-hover)',
          // Not in variables.css: only set when the theme has them, hence the fallbacks.
          button: 'var(--color-button-bg, var(--color-primary))',
          'on-button': 'var(--color-button-text, var(--color-bg-primary))',
          header: 'var(--color-header-bg, var(--color-bg-primary))',
          bg: 'var(--color-bg-primary)',
          'bg-2': 'var(--color-bg-secondary)',
          'bg-3': 'var(--color-bg-tertiary)',
          fg: 'var(--color-text-primary)',
          'fg-2': 'var(--color-text-secondary)',
          'fg-3': 'var(--color-text-muted)',
          line: 'var(--color-border-primary)',
          'line-2': 'var(--color-border-secondary)',
        },
      },
      boxShadow: { card: 'var(--ui-shadow-card)', pop: 'var(--ui-shadow-pop)' },
      fontFamily: {
        ui: ['"Plus Jakarta Sans"', 'Montserrat', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Arbutus Slab"', 'Georgia', 'serif'],
      },
      transitionTimingFunction: { ui: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'none' },
        },
      },
      animation: { 'fade-up': 'fade-up 200ms cubic-bezier(0.22, 1, 0.36, 1) both' },
    },
  },
  plugins: [require('@tailwindcss/forms')],
};
