import { SetMetadata } from '@nestjs/common';

export const STAFF_GATE_THROTTLE_KEY = 'sailent:staff-gate-throttle';

/** Per signed-in session (phone), per gate route, per minute. */
export const STAFF_GATE_THROTTLE = { limit: 600, ttl: 60_000 } as const;

/**
 * A route the GATE SCREENS call — the hub, the desk's guest list and catch-up,
 * pass look-up and admission (owner, 2026-11-28: a higher limit for
 * logged-in staff on the gate screens, not per Wi-Fi).
 *
 * On these routes a request whose bearer token VERIFIES as a staff access
 * token is counted against ITS SESSION — one signed-in phone — at
 * `STAFF_GATE_THROTTLE`, instead of against the address every phone on a
 * venue's Wi-Fi shares. Anything else (no token, a forged, expired or donor
 * token) is counted per address at the ordinary limit, as everywhere.
 *
 * Per session rather than per account: phones signed in to one shared gate
 * login each keep their own allowance, so one faulty or signed-out phone
 * cannot use it up for the others. See `ClientThrottlerGuard`.
 *
 * A `@Throttle()` on the same route is replaced by this allowance for a
 * verified staff session — do not combine the two.
 */
export const StaffGateThrottle = () => SetMetadata(STAFF_GATE_THROTTLE_KEY, true);
