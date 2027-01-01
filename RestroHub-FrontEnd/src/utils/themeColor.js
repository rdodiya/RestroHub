/**
 * Reads an app colour token (--ui-<name> in src/styles/theme.css) for libraries that need a
 * colour string instead of a class, such as recharts. Call it during render so it follows
 * the current light/dark theme.
 * @param {string} name token name without the prefix, e.g. 'accent', 'fg-3'
 * @param {number} [alpha=1]
 * @returns {string} an rgba colour string
 */
export function tokenColor(name, alpha = 1) {
  const channels = getComputedStyle(document.documentElement)
    .getPropertyValue(`--ui-${name}`)
    .trim()
    .split(/\s+/)
    .join(', ');
  return `rgba(${channels}, ${alpha})`; // theme-allow: token-reader
}
