// Console messages the guard tolerates. Every entry needs a comment with the reason.
export const allowlist: RegExp[] = [
  // Chrome logs this on the clean /login page when a bundled library (e.g. sockjs-client)
  // registers an `unload` handler. It is browser policy noise, not an app error.
  /Permissions policy violation: unload is not allowed/,
];
