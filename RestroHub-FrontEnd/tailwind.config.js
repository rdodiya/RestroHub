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
  'fg',
  'fg-2',
  'fg-3',
  'accent',
  'accent-hover',
  'on-accent',
  'accent-ink',
  'accent-soft',
  'accent-line',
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
      colors: Object.fromEntries(names.map((n) => [n, ui(n)])),
      boxShadow: { card: 'var(--ui-shadow-card)', pop: 'var(--ui-shadow-pop)' },
      fontFamily: { ui: ['Montserrat', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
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
