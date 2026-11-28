import { type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { ThrottlerGuard, type ThrottlerRequest } from '@nestjs/throttler';

import { AppConfig } from '../../config/app.config.js';
import { TokenService } from '../../modules/auth/token.service.js';
import {
  STAFF_GATE_THROTTLE,
  STAFF_GATE_THROTTLE_KEY,
} from '../decorators/staff-gate-throttle.decorator.js';
import { extractBearer } from '../security/bearer.js';
import { trustedClientIp } from '../security/internal-request.js';

/**
 * The throttler, keyed on the REAL client.
 *
 * The stock guard keys on `req.ip`, which behind the Next.js server is that
 * server's address for every visitor — so every limit was site-wide. This one
 * uses the address the web server vouched for (`trustedClientIp`), and falls
 * back to `req.ip` exactly as before when there is none.
 *
 * Trusted and untrusted keys are kept in separate namespaces, so a forwarded
 * address can never share a bucket with — or be used to drain — the bucket of
 * a direct connection that happens to have the same address.
 *
 * The limits themselves are unchanged: every `@Throttle()` means what it said,
 * now per donor rather than for everyone.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE GATE SCREENS COUNT PER SIGNED-IN PHONE (owner, 2026-11-28).
 *
 * Every phone on a venue's Wi-Fi shares one address, so the gate's look-ups,
 * admissions and 5-second catch-ups all drew on the same per-address budget.
 * On the routes marked `@StaffGateThrottle()`, a request whose bearer token
 * VERIFIES as a staff access token is counted against its own session
 * (`staff-session:<sid>`) at `STAFF_GATE_THROTTLE`, and not against the
 * address. Everything else on those routes — no token, a forged, expired or
 * donor token — is counted per address exactly as before, and AuthGuard
 * refuses it.
 *
 *   • The throttler runs BEFORE AuthGuard (both global guards, in that order;
 *     app.module.ts), so it verifies the token itself: signature, expiry and
 *     audience, with no database read. A token is never believed unverified,
 *     so nobody can pick their own bucket or drain someone else's.
 *   • Only with a configured `JWT_ACCESS_SECRET` (production requires one).
 *     Without it the signing key is a public development default, a token
 *     could be minted at will, and the allowance is not offered at all.
 *   • No rate-limit headers on this allowance: a different limit in the
 *     headers would tell a direct caller whether a token verifies.
 *   • A revoked session's token still verifies until it expires (15 minutes)
 *     — it spends only ITS OWN session's allowance, and AuthGuard refuses it.
 * ══════════════════════════════════════════════════════════════════════════
 */
@Injectable()
export class ClientThrottlerGuard extends ThrottlerGuard {
  // Property injection: the parent's constructor already takes the throttler's
  // own dependencies, and re-declaring them here would couple this class to
  // that library's internals.
  @Inject(AppConfig) private readonly appConfig!: AppConfig;
  @Inject(TokenService) private readonly tokens!: TokenService;

  protected override async handleRequest(requestProps: ThrottlerRequest): Promise<boolean> {
    const session = this.gateSession(requestProps.context);
    if (!session) return super.handleRequest(requestProps);
    return super.handleRequest({
      ...requestProps,
      limit: STAFF_GATE_THROTTLE.limit,
      ttl: STAFF_GATE_THROTTLE.ttl,
      blockDuration: STAFF_GATE_THROTTLE.ttl,
      throttler: { ...requestProps.throttler, setHeaders: false },
      getTracker: async () => `staff-session:${session}`,
    });
  }

  /** The staff session a gate request is counted against, or null to count it per address. */
  private gateSession(context: ExecutionContext): string | null {
    const gate = this.reflector.getAllAndOverride<boolean>(STAFF_GATE_THROTTLE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!gate) return null; // no token work on any other route
    if (!this.appConfig.env.JWT_ACCESS_SECRET) return null;
    const token = extractBearer(
      context.switchToHttp().getRequest<{ headers: Record<string, string | undefined> }>(),
    );
    if (!token) return null;
    const claims = this.tokens.verifyAccessToken(token, 'staff');
    return claims?.sid ? claims.sid : null;
  }

  protected override async getTracker(req: Record<string, unknown>): Promise<string> {
    const headers = (req.headers ?? {}) as Record<string, string | string[] | undefined>;
    const forwarded = trustedClientIp(headers, this.appConfig.env.INTERNAL_API_SECRET);
    if (forwarded) return `client:${forwarded}`;
    return `direct:${String(req.ip ?? 'unknown')}`;
  }
}
