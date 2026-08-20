/**
 * Guards against open-redirect: only same-origin relative paths are
 * accepted from a `next` query param. Rejects absolute URLs and
 * protocol-relative paths (`//evil.com`, `/\evil.com`).
 */
export function safeRedirectPath(next: string | null, fallback: string): string {
  if (!next) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
