const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const xml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const html = (s: string) => xml(s).replace(/'/g, '&#39;');

/** Secrets under 4 chars are ignored (would mask ordinary text). */
function variants(secrets: string[]): string[] {
  const all = new Set<string>();
  for (const s of secrets) {
    if (!s || s.length < 4) continue;
    [s, JSON.stringify(s).slice(1, -1), xml(s), html(s), encodeURIComponent(s)].forEach((v) => all.add(v));
  }
  return [...all].sort((a, b) => b.length - a.length);
}

export function redact(input: string, secrets: string[]): string {
  let out = input
    .replace(/Authorization:\s*(Bearer|Basic)\s+[^\s"]+/gi, '[REDACTED]')
    .replace(/(Set-Cookie|Cookie):[^\r\n"]*/gi, '$1: [REDACTED]')
    .replace(/eyJ[\w-]*\.[\w-]+\.[\w-]*/g, '[REDACTED]')
    .replace(/Bearer\s+[\w.-]+/g, '[REDACTED]');
  for (const v of variants(secrets)) out = out.replace(new RegExp(esc(v), 'g'), '[REDACTED]');
  return out;
}
