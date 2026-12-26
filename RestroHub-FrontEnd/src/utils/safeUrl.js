// Tenant-controlled links (site config) render on the same origin as the admin app, so only
// http(s), mailto, tel and relative links may reach href/src. Anything else gets the fallback.
const SAFE_SCHEMES = ['http', 'https', 'mailto', 'tel'];

export const safeUrl = (value, fallback = '#') => {
  if (typeof value !== 'string' || value.trim() === '') return fallback;
  // Browsers ignore whitespace and control characters inside a scheme ("java\tscript:").
  const compact = value.replace(/[\u0000-\u0020\u007f]/g, '').toLowerCase();
  const scheme = /^([a-z][a-z0-9+.-]*):/.exec(compact);
  return !scheme || SAFE_SCHEMES.includes(scheme[1]) ? value : fallback;
};
