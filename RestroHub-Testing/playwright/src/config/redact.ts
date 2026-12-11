const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function redact(input: string, secrets: string[]): string {
  let out = input
    .replace(/Authorization:\s*Bearer\s+\S+/gi, '[REDACTED]')
    .replace(/eyJ[\w-]*\.[\w-]+\.[\w-]*/g, '[REDACTED]')
    .replace(/Bearer\s+[\w.-]+/g, '[REDACTED]');
  for (const s of secrets.filter(Boolean)) out = out.replace(new RegExp(esc(s), 'g'), '[REDACTED]');
  return out;
}
