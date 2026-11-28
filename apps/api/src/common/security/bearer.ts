/**
 * The bearer token on a request, or null — read the same way by the auth
 * guard and by the throttler (which needs it to count a gate phone's requests
 * against its own session; 2026-11-28).
 */
export function extractBearer(request: {
  headers: { authorization?: string | string[] | undefined };
}): string | null {
  const header = request.headers.authorization;
  if (typeof header !== 'string' || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}
