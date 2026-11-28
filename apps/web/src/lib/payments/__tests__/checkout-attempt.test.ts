import { describe, expect, it, vi } from 'vitest';

import {
  attemptFor,
  attemptKey,
  basketKey,
  claimDigest,
  newIdempotencyKey,
} from '../checkout-attempt';
import type { CheckoutHandoff } from '../razorpay-checkout';

const request = {
  campaignSlug: 'school-kits',
  items: [{ campaignProductId: 'p1', quantity: 2 }],
  customAmount: 50_000,
  donor: { name: 'A Donor', email: 'a@example.test', phone: '9811100000', anonymous: false },
};

/**
 * Phase 11: pressing Donate again for the same basket reuses the donation and
 * order already made, instead of creating another.
 */
describe('attemptFor', () => {
  it('reuses the previous attempt — and its order — for the same request', () => {
    const first = attemptFor(null, basketKey(request), () => 'key-1');
    first.handoff = { donationId: 'd1', razorpayOrderId: 'order_1' } as CheckoutHandoff;

    const retry = attemptFor(first, basketKey({ ...request }), () => 'key-2');
    expect(retry).toBe(first);
    expect(retry.idempotencyKey).toBe('key-1');
    expect(retry.handoff?.razorpayOrderId).toBe('order_1');
  });

  it('starts a new attempt, with a new key, when anything in the request changes', () => {
    const first = attemptFor(null, basketKey(request), () => 'key-1');
    first.handoff = { donationId: 'd1' } as CheckoutHandoff;

    for (const changed of [
      { ...request, customAmount: 60_000 },
      { ...request, items: [{ campaignProductId: 'p1', quantity: 3 }] },
      { ...request, donor: { ...request.donor, email: 'b@example.test' } },
    ]) {
      const next = attemptFor(first, basketKey(changed), () => 'key-new');
      expect(next).not.toBe(first);
      expect(next.idempotencyKey).toBe('key-new');
      expect(next.handoff).toBeNull();
    }
  });

  it('makes keys the API accepts', () => {
    expect(newIdempotencyKey()).toMatch(/^[A-Za-z0-9_-]{16,128}$/);
    expect(newIdempotencyKey()).not.toBe(newIdempotencyKey());
  });

  /*
    An 80G claim (2026-11-27): the attempt key is kept in this tab's storage,
    so it carries the claim's digest — never the PAN or the address.
  */
  describe('with an 80G claim', () => {
    const body = {
      campaignSlug: 'school-kits',
      items: [],
      donor: { name: 'A', email: 'a@example.test', phone: '9876543210' },
    };
    const claim = {
      pan: 'PQRST7391K',
      addressLine1: '7 Station Road',
      city: 'Motihari',
      state: 'Bihar',
      postalCode: '845401',
    };

    it('holds no PAN, PIN or address', async () => {
      const key = await attemptKey({ ...body, taxClaim: claim });
      expect(key).not.toMatch(/PQRST|7391|Station|Motihari|845401/);
    });

    it('is the plain request key when there is no claim', async () => {
      expect(await attemptKey(body)).toBe(basketKey(body));
    });

    it('keeps the attempt for the same claim, and starts a new one for another PAN', async () => {
      const first = attemptFor(null, await attemptKey({ ...body, taxClaim: claim }), () => 'k1');
      const same = attemptFor(
        first,
        await attemptKey({ ...body, taxClaim: { ...claim } }),
        () => 'k2',
      );
      expect(same).toBe(first);
      const other = attemptFor(
        first,
        await attemptKey({ ...body, taxClaim: { ...claim, pan: 'PQRST7392K' } }),
        () => 'k3',
      );
      expect(other.idempotencyKey).toBe('k3');
    });

    it('falls back to a token kept in memory where the page has no crypto.subtle', async () => {
      const original = globalThis.crypto;
      vi.stubGlobal('crypto', { randomUUID: () => 'token-0123456789abcdef' });
      try {
        const a = await claimDigest('{"pan":"PQRST7391K"}');
        expect(a).toBe('token-0123456789abcdef');
        expect(await claimDigest('{"pan":"PQRST7391K"}')).toBe(a);
      } finally {
        vi.stubGlobal('crypto', original);
        vi.unstubAllGlobals();
      }
    });
  });
});
