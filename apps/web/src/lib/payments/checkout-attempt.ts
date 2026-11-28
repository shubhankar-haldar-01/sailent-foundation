import type { CheckoutHandoff } from './razorpay-checkout';

/**
 * One donation attempt in the checkout (Phase 11).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE SAME BASKET REUSES THE SAME DONATION AND ORDER.
 *
 * A donor who closes the payment window, or whose card is declined, and then
 * presses Donate again is paying for the SAME thing. Before this, every press
 * created a new donation and a new Razorpay order — a duplicate pending row
 * each time, holding the same stock, and a second order a donor could end up
 * paying as well as the first.
 *
 * Now the attempt is keyed on exactly what is sent (`basketKey`): the same
 * request reopens the same order, which Razorpay lets a donor try again on.
 * Anything different — another amount, item, name or email — is a new attempt
 * with a new `Idempotency-Key`. The key also makes a double submission, or a
 * retry after a network error, return the donation the server already made
 * rather than a second one (the API's `DonationIdempotencyService`).
 * ══════════════════════════════════════════════════════════════════════════
 */
export interface CheckoutAttempt {
  /** `basketKey` of the request this attempt was made for. */
  key: string;
  /** Sent as `Idempotency-Key` when the donation is created. */
  idempotencyKey: string;
  /** The donation and order, once created. */
  handoff: CheckoutHandoff | null;
}

/** A stable identity for one request: the exact body that is sent. */
export function basketKey(body: unknown): string {
  return JSON.stringify(body);
}

/** Tokens for claims on pages without `crypto.subtle`; held in memory only. */
const claimTokens = new Map<string, string>();

/**
 * A stand-in for a claim in the attempt key: its SHA-256, as hex.
 *
 * `crypto.subtle` exists only on secure pages (https, or localhost). On any
 * other — a phone opening the dev server by its network address — the claim
 * gets a random token remembered in memory for this page, never stored: the
 * same claim keeps the same attempt, and nothing of it reaches the tab's
 * storage either way.
 */
export async function claimDigest(value: string): Promise<string> {
  // Typed as always present; on an insecure page it is not.
  const subtle = globalThis.crypto?.subtle as SubtleCrypto | undefined;
  if (subtle) {
    const bytes = await subtle.digest('SHA-256', new TextEncoder().encode(value));
    return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
  }
  let token = claimTokens.get(value);
  if (!token) {
    token = newIdempotencyKey();
    claimTokens.set(value, token);
  }
  return token;
}

/**
 * The attempt key for a request that may carry an 80G claim (2026-11-27).
 *
 * The key is remembered by this tab (`checkout-session.ts`), so it must not
 * hold a PAN or an address: the claim is replaced by its SHA-256. A different
 * PAN is still a different request, and so a new attempt with a new key —
 * reusing the old key would be refused by the server as "a different
 * donation".
 */
export async function attemptKey(
  body: { taxClaim?: unknown } & Record<string, unknown>,
  digest: (value: string) => Promise<string> = claimDigest,
): Promise<string> {
  const { taxClaim, ...rest } = body;
  if (taxClaim === undefined) return basketKey(rest);
  return basketKey({ ...rest, taxClaim: await digest(JSON.stringify(taxClaim)) });
}

export function newIdempotencyKey(): string {
  return crypto.randomUUID();
}

/** The attempt to use for this request — the previous one if it is the same request. */
export function attemptFor(
  previous: CheckoutAttempt | null,
  key: string,
  makeKey: () => string = newIdempotencyKey,
): CheckoutAttempt {
  if (previous && previous.key === key) return previous;
  return { key, idempotencyKey: makeKey(), handoff: null };
}
