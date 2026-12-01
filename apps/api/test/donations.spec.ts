import { createHash, createHmac, randomUUID } from 'node:crypto';
import { inflateSync } from 'node:zlib';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { DATABASE } from '../src/modules/database/database.module.js';
import { ServiceUnavailableException } from '../src/common/exceptions.js';
import type { RazorpayPayment } from '../src/modules/donations/razorpay.client.js';
import { PaymentReconciliationService } from '../src/modules/donations/payment-reconciliation.service.js';
import { PasswordService } from '../src/modules/auth/password.service.js';
import {
  DONATION_TAX_ID_CONTEXT,
  FieldEncryptionService,
  TAX_ID_CONTEXT,
} from '../src/common/security/field-encryption.service.js';
import { DonationTaxClaimsService } from '../src/modules/donations/donation-tax-claims.service.js';
import { RedisService } from '../src/modules/redis/redis.service.js';
import { INTERNAL_AUTH_HEADER } from '@sailent/config';
import { deadlineCutoff } from '@sailent/validation';
import {
  TEST_PASSWORD,
  TEST_USERS,
  PREFIX,
  createTestApp,
  devTotpCode,
  errorCode,
  type Envelope,
} from './harness.js';

/**
 * Donations and payments, end to end.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE SUITE IS ORGANISED AROUND THE THINGS THAT MUST NEVER HAPPEN.
 *
 *   • money counted that was never paid
 *   • money counted twice because a webhook arrived twice
 *   • an amount the client chose rather than the server
 *   • a historical price rewritten by a catalogue edit
 *   • progress moving on a payment that failed
 *
 * Each has a test that fails loudly if the protection is removed. A suite that
 * only walks the happy path proves a donation can succeed, not that it cannot
 * succeed wrongly.
 *
 * Postgres and Redis are real. Only Razorpay's HTTP calls are faked — the
 * signature verification under test is the production code, given real HMACs
 * computed with the fake's own secrets.
 * ══════════════════════════════════════════════════════════════════════════
 */

/*
  The internal secret the worker presents to run reconciliation (Phase 11).
  Set before the app is built, because the API reads its config at startup.
*/
const INTERNAL_SECRET = 'internal-secret-for-donation-tests-0123456789';
process.env.INTERNAL_API_SECRET = INTERNAL_SECRET;

const KEY_SECRET = 'test_key_secret_abcdefghijklmnop';
const WEBHOOK_SECRET = 'test_webhook_secret_qrstuvwxyz12';

const DONOR = { name: 'Integration Donor', email: 'integration@example.test', phone: '9811100011' };

/**
 * Donors of their own, for the tests whose assertion depends on who has given
 * before. `donor_count` counts a donor once per campaign, so a test that
 * expects "+1" must use somebody who has not already given to that campaign in
 * this run. Every phone starts `98111` so the teardown removes them.
 */
const donorFor = (key: string, phone: string) => ({
  name: `Integration Donor ${key}`,
  email: `integration-${key}@example.test`,
  phone,
});

/** The campaigns whose counters this suite spends, restored in teardown. */
const COUNTED_CAMPAIGNS = ['school-kits-jharkhand', 'flood-relief-balasore'] as const;

/** A fake provider whose ids are deterministic, so assertions can name them. */
function fakeRazorpay(overrides: Partial<Record<string, unknown>> = {}) {
  const payments = new Map<string, RazorpayPayment>();
  // Further attempts on an order, beyond the first (Phase 11): a declined card
  // and then a payment that worked, or — in error — two captured payments.
  const extraAttempts = new Map<string, RazorpayPayment[]>();
  // Orders whose first payment never reached Razorpay at all.
  const withoutFirstAttempt = new Set<string>();
  let counter = 0;
  let attemptCounter = 0;
  // How many upcoming `fetchPayment` calls fail the way the real client does
  // when Razorpay cannot be reached.
  let failingFetches = 0;

  const client = {
    isConfigured: true,
    publicKeyId: 'rzp_test_integration',

    async createOrder(input: { amount: number; currency: string; receipt: string }) {
      counter += 1;
      const id = `order_TEST${String(counter).padStart(8, '0')}`;
      // Remember what the order was worth, so `fetchPayment` can return a
      // payment that genuinely matches — or, when a test asks, one that does not.
      payments.set(id, {
        id: `pay_TEST${String(counter).padStart(8, '0')}`,
        order_id: id,
        amount: input.amount,
        currency: input.currency,
        status: 'captured',
        method: 'upi',
        international: false,
      });
      return {
        id,
        amount: input.amount,
        currency: input.currency,
        status: 'created',
        receipt: input.receipt,
      };
    },

    async fetchPayment(paymentId: string): Promise<RazorpayPayment> {
      if (failingFetches > 0) {
        failingFetches -= 1;
        throw new ServiceUnavailableException(
          'We could not reach the payment provider. Please try again in a moment.',
        );
      }
      for (const payment of payments.values()) {
        if (payment.id === paymentId) return payment;
      }
      for (const attempts of extraAttempts.values()) {
        const found = attempts.find((payment) => payment.id === paymentId);
        if (found) return found;
      }
      throw new Error(`fake razorpay: unknown payment ${paymentId}`);
    },

    async fetchOrderPayments(orderId: string): Promise<RazorpayPayment[]> {
      if (failingFetches > 0) {
        failingFetches -= 1;
        throw new ServiceUnavailableException(
          'We could not reach the payment provider. Please try again in a moment.',
        );
      }
      const first = payments.get(orderId);
      return [
        ...(first && !withoutFirstAttempt.has(orderId) ? [first] : []),
        ...(extraAttempts.get(orderId) ?? []),
      ];
    },

    verifyCheckoutSignature(input: { orderId: string; paymentId: string; signature: string }) {
      const expected = createHmac('sha256', KEY_SECRET)
        .update(`${input.orderId}|${input.paymentId}`)
        .digest('hex');
      return expected === input.signature;
    },

    verifyWebhookSignature(rawBody: Buffer | string, signature: string | undefined) {
      if (!signature) return false;
      return createHmac('sha256', WEBHOOK_SECRET).update(rawBody).digest('hex') === signature;
    },

    /** Test hook: make the next fetch report something other than a clean capture. */
    __setPayment(orderId: string, patch: Partial<RazorpayPayment>) {
      const existing = payments.get(orderId);
      if (existing) payments.set(orderId, { ...existing, ...patch });
    },
    __paymentForOrder(orderId: string) {
      return payments.get(orderId)!;
    },
    /** Test hook: the next `count` fetches fail as if Razorpay were unreachable. */
    __failNextFetches(count: number) {
      failingFetches = count;
    },
    /** Test hook: another payment attempt on the same order. */
    __addAttempt(orderId: string, patch: Partial<RazorpayPayment>): RazorpayPayment {
      attemptCounter += 1;
      const first = payments.get(orderId)!;
      const attempt: RazorpayPayment = {
        ...first,
        id: `pay_TESTX${String(attemptCounter).padStart(7, '0')}`,
        ...patch,
      };
      extraAttempts.set(orderId, [...(extraAttempts.get(orderId) ?? []), attempt]);
      return attempt;
    },
    /** Test hook: the order exists, but no payment was ever attempted on it. */
    __noAttempts(orderId: string) {
      withoutFirstAttempt.add(orderId);
    },
    /** Test hook: how many payment orders have been created so far. */
    __ordersCreated() {
      return counter;
    },
    ...overrides,
  };

  return client;
}

describe('Donations (integration)', () => {
  let app: INestApplication;
  let server: unknown;
  let razorpay: ReturnType<typeof fakeRazorpay>;
  let superAdmin: string;
  let finance: string;
  let campaignManager: string;

  let campaignId: string;
  let kitId: string;
  let providedAtStart = new Map<string, number>();
  let countersAtStart = new Map<string, { raised: number; donors: number }>();
  let kitPrice: number;
  let bookId: string;
  let bookPrice: number;

  const checkoutSignature = (orderId: string, paymentId: string) =>
    createHmac('sha256', KEY_SECRET).update(`${orderId}|${paymentId}`).digest('hex');

  const webhookSignature = (body: string) =>
    createHmac('sha256', WEBHOOK_SECRET).update(body).digest('hex');

  async function login(email: string): Promise<string> {
    /*
        ALWAYS a second factor. SUPER_ADMIN mandates TOTP (decision A8) and
        since Phase 8 it is the only staff role, so there is no password-only
        staff login left to exercise.
      */
    const response = await request(server)
      .post(`${PREFIX}/auth/staff/login`)
      .send({ email, password: TEST_PASSWORD, totpCode: devTotpCode() });
    return (response.body as Envelope<{ accessToken: string }>).data!.accessToken;
  }

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  async function reauth(token: string): Promise<void> {
    await request(server)
      .post(`${PREFIX}/auth/reauth`)
      .set(auth(token))
      .send({ password: TEST_PASSWORD, totpCode: devTotpCode() });
  }

  /** Start a donation and return what the browser would receive. */
  async function startDonation(body: Record<string, unknown>) {
    const response = await request(server).post(`${PREFIX}/donations`).send(body);
    return {
      status: response.status,
      body: response.body as Envelope<Record<string, string | number>>,
    };
  }

  async function campaignState() {
    const database = app.get<{
      db: { execute(q: unknown): Promise<{ rows: Record<string, string>[] }> };
    }>(DATABASE);
    const result = await database.db.execute(
      sql`SELECT amount_raised, donor_count FROM campaigns WHERE id = ${campaignId}::uuid`,
    );
    const row = result.rows[0]!;
    return { raised: Number(row.amount_raised), donors: Number(row.donor_count) };
  }

  /** `amount_raised` and `donor_count` of any campaign, by slug. */
  async function countersFor(slug: string) {
    const database = app.get<{
      db: { execute(q: unknown): Promise<{ rows: Record<string, string>[] }> };
    }>(DATABASE);
    const result = await database.db.execute(
      sql`SELECT amount_raised, donor_count FROM campaigns WHERE slug = ${slug}`,
    );
    const row = result.rows[0]!;
    return { raised: Number(row.amount_raised), donors: Number(row.donor_count) };
  }

  /** The public impact total of distinct donors. */
  async function impactDonors() {
    const response = await request(server).get(`${PREFIX}/impact`).expect(200);
    return (response.body as Envelope<{ totals: { donorCount: number } }>).data!.totals.donorCount;
  }

  /** Start a donation and capture it through the browser's verify path. */
  async function startCapture(body: Record<string, unknown>) {
    const { body: started } = await startDonation(body);
    const orderId = started.data!.razorpayOrderId as string;
    const donationId = started.data!.donationId as string;
    const amount = started.data!.amount as number;
    const payment = razorpay.__paymentForOrder(orderId);
    const verify = () =>
      request(server)
        .post(`${PREFIX}/donations/${donationId}/verify-payment`)
        .send({
          razorpayOrderId: orderId,
          razorpayPaymentId: payment.id,
          razorpaySignature: checkoutSignature(orderId, payment.id),
        });
    return { amount, verify };
  }

  async function captureDonation(body: Record<string, unknown>) {
    const { amount, verify } = await startCapture(body);
    const verified = await verify();
    expect(verified.status).toBe(200);
    expect((verified.body as Envelope<{ applied: boolean }>).data!.applied).toBe(true);
    return amount;
  }

  async function providedFor(campaignProductId: string) {
    const database = app.get<{
      db: { execute(q: unknown): Promise<{ rows: Record<string, string>[] }> };
    }>(DATABASE);
    const result = await database.db.execute(
      sql`SELECT provided_quantity FROM campaign_products WHERE id = ${campaignProductId}::uuid`,
    );
    return Number(result.rows[0]!.provided_quantity);
  }

  beforeAll(async () => {
    razorpay = fakeRazorpay();
    app = await createTestApp({ razorpay: razorpay as never });
    server = app.getHttpServer();

    superAdmin = await login(TEST_USERS.superAdmin);
    finance = await login(TEST_USERS.superAdmin);
    campaignManager = await login(TEST_USERS.staff);

    const products = await request(server).get(
      `${PREFIX}/campaigns/school-kits-jharkhand/products`,
    );
    const items = (products.body as Envelope<{ id: string; price: number }[]>).data!;
    kitId = items[0]!.id;

    /*
      REMEMBER THE COUNTERS, BECAUSE THIS SUITE SPENDS THEM.

      Every captured donation here increments `provided_quantity` on a SEEDED
      campaign product, and deleting the donation rows in teardown does not put
      it back. So each full run permanently consumed a few more of the 500 the
      seed creates — invisible for weeks, and then the School Kit had six left
      and tests asking for two began failing on stock rather than on the
      behaviour under test.

      It presents as a flaky suite that passes alone and fails in a full run,
      which is the most expensive shape a test defect can take.
    */
    providedAtStart = new Map(
      await Promise.all(
        [kitId, ...items.slice(1).map((item) => item.id)].map(
          async (id) => [id, await providedFor(id)] as const,
        ),
      ),
    );
    kitPrice = items[0]!.price;
    bookId = items[1]!.id;
    bookPrice = items[1]!.price;

    const campaign = await request(server).get(`${PREFIX}/campaigns/school-kits-jharkhand`);
    campaignId = (campaign.body as Envelope<{ id: string }>).data!.id;

    /*
      The campaign counters too, for the same reason as `provided_quantity`:
      captures here raise `amount_raised` and `donor_count` on SEEDED
      campaigns, and deleting the donation rows does not lower them. Without
      this, every run left the development database's figures a little higher.
    */
    countersAtStart = new Map(
      await Promise.all(
        COUNTED_CAMPAIGNS.map(async (slug) => [slug, await countersFor(slug)] as const),
      ),
    );
  });

  afterAll(async () => {
    // Financial rows are ON DELETE RESTRICT all the way down, deliberately —
    // so the teardown removes them children-first, exactly as a real operator
    // would have to. Anything left behind would skew the next run's counters.
    const database = app.get<{ db: { execute(q: unknown): Promise<unknown> } }>(DATABASE);
    const mine = sql`(SELECT id FROM donors WHERE phone LIKE '98111%')`;
    await database.db.execute(
      sql`UPDATE donations SET receipt_id = NULL WHERE donor_id IN ${mine}`,
    );
    await database.db.execute(
      sql`DELETE FROM receipts WHERE donation_id IN (SELECT id FROM donations WHERE donor_id IN ${mine})`,
    );
    await database.db.execute(
      sql`DELETE FROM payment_transactions WHERE payment_id IN (SELECT id FROM payments WHERE donation_id IN (SELECT id FROM donations WHERE donor_id IN ${mine}))`,
    );
    await database.db.execute(
      sql`DELETE FROM payments WHERE donation_id IN (SELECT id FROM donations WHERE donor_id IN ${mine})`,
    );
    await database.db.execute(
      sql`DELETE FROM donation_items WHERE donation_id IN (SELECT id FROM donations WHERE donor_id IN ${mine})`,
    );
    await database.db.execute(sql`DELETE FROM donations WHERE donor_id IN ${mine}`);
    await database.db.execute(sql`DELETE FROM donors WHERE phone LIKE '98111%'`);
    /*
      Put the counters back, AFTER the donation rows are gone.

      Restored to the value observed in `beforeAll` rather than recomputed from
      surviving rows: the seed writes a starting `provided_quantity` that has no
      donations behind it at all, so recomputing would zero a figure the seed
      deliberately set and every later run would start from a different place.
    */
    for (const [campaignProductId, provided] of providedAtStart) {
      await database.db.execute(
        sql`UPDATE campaign_products SET provided_quantity = ${provided} WHERE id = ${campaignProductId}::uuid`,
      );
    }
    for (const [slug, counters] of countersAtStart) {
      await database.db.execute(
        sql`UPDATE campaigns SET amount_raised = ${counters.raised}, donor_count = ${counters.donors} WHERE slug = ${slug}`,
      );
    }

    await database.db.execute(
      sql`DELETE FROM payment_webhooks WHERE provider_event_id LIKE 'evt_TEST%'`,
    );
    await app?.close();
  });

  // =========================================================================
  describe('the server decides the amount', () => {
    it('totals a hybrid donation from database prices', async () => {
      const { status, body } = await startDonation({
        campaignSlug: 'school-kits-jharkhand',
        items: [
          { campaignProductId: kitId, quantity: 2 },
          { campaignProductId: bookId, quantity: 1 },
        ],
        customAmount: 50_000,
        donor: DONOR,
      });

      expect(status).toBe(201);
      expect(body.data!.amount).toBe(2 * kitPrice + bookPrice + 50_000);
      expect(body.data!.razorpayKeyId).toBe('rzp_test_integration');
    });

    /**
     * The attack: send a total. If it were believed, a ₹1,800 donation becomes
     * a ₹1 one and the campaign is credited ₹1,800 for a rupee.
     */
    it('ignores an amount sent by the client', async () => {
      const { body } = await startDonation({
        campaignSlug: 'school-kits-jharkhand',
        items: [{ campaignProductId: kitId, quantity: 2 }],
        amount: 100,
        total: 100,
        totalAmount: 100,
        donor: DONOR,
      });

      expect(body.data!.amount).toBe(2 * kitPrice);
    });

    it('types the donation by what it is made of', async () => {
      const custom = await startDonation({
        campaignSlug: 'school-kits-jharkhand',
        items: [],
        customAmount: 100_000,
        donor: DONOR,
      });
      const detail = await request(server).get(
        `${PREFIX}/donations/${custom.body.data!.reference as string}`,
      );
      expect((detail.body as Envelope<{ donationType: string }>).data!.donationType).toBe('custom');
    });

    it('never moves campaign progress when a donation is merely created', async () => {
      const before = await campaignState();
      await startDonation({
        campaignSlug: 'school-kits-jharkhand',
        items: [{ campaignProductId: kitId, quantity: 1 }],
        donor: DONOR,
      });
      expect(await campaignState()).toEqual(before);
    });
  });

  // =========================================================================
  /*
    A campaign set to stop at its goal (2026-12-01): once the goal is reached
    the checkout refuses before any payment order exists. Its own rows.
  */
  describe('a campaign set to stop at its goal', () => {
    const MET = 'stop-at-goal-test-met';

    const db = () => app.get<{ db: { execute(q: unknown): Promise<unknown> } }>(DATABASE).db;

    beforeAll(async () => {
      await db().execute(sql`
        INSERT INTO campaigns (title, slug, fundraising_goal, amount_raised, stop_at_goal,
                               status, published_at)
        VALUES ('Stop at goal test (met)', ${MET}, 100000, 100000, true, 'active', now())
        ON CONFLICT (slug) DO NOTHING
      `);
    }, 60_000);

    // The refusal creates nothing, so the campaign is all there is to remove.
    afterAll(async () => {
      await db().execute(sql`DELETE FROM campaigns WHERE slug = ${MET}`);
    });

    it('refuses a gift once the goal is reached, before any payment order', async () => {
      const ordersBefore = razorpay.__ordersCreated();
      const { status, body } = await startDonation({
        campaignSlug: MET,
        items: [],
        customAmount: 50_000,
        donor: DONOR,
      });

      expect(status).toBe(409);
      expect(body.error?.message).toBe(
        'This campaign has reached its goal and is no longer taking donations. Thank you.',
      );
      expect(razorpay.__ordersCreated()).toBe(ordersBefore);
      const rows = (await db().execute(
        sql`SELECT count(*)::int AS n FROM donations d JOIN campaigns c ON c.id = d.campaign_id
             WHERE c.slug = ${MET}`,
      )) as { rows: { n: number }[] };
      expect(rows.rows[0]!.n).toBe(0);
    });

    /*
      The admin dashboard's "Campaigns open for donations" uses the same rule
      (owner, 2026-12-01: "change this also"). Whole-database counts, and other
      suites insert campaigns while this one runs, so the database is counted
      just before and just after the call and each figure must lie between.
    */
    it('is not counted as open on the admin dashboard, but as stopped at its goal', async () => {
      const counts = async () =>
        (
          (await db().execute(sql`
            SELECT
              count(*) FILTER (WHERE status = 'active'
                AND (end_date IS NULL OR end_date >= ${deadlineCutoff().toISOString()}::timestamptz)
                AND NOT (stop_at_goal AND amount_raised >= fundraising_goal))::int AS open,
              count(*) FILTER (WHERE status = 'active'
                AND (end_date IS NULL OR end_date >= ${deadlineCutoff().toISOString()}::timestamptz)
                AND stop_at_goal AND amount_raised >= fundraising_goal)::int AS stopped
            FROM campaigns WHERE deleted_at IS NULL
          `)) as { rows: { open: number; stopped: number }[] }
        ).rows[0]!;

      const before = await counts();
      const response = await request(server)
        .get(`${PREFIX}/admin/dashboard`)
        .set(auth(superAdmin))
        .expect(200);
      const after = await counts();
      const figures = (
        response.body as Envelope<{ campaigns: { open: number; stoppedAtGoal: number } }>
      ).data!.campaigns;

      const between = (value: number, low: number, high: number) => {
        expect(value).toBeGreaterThanOrEqual(Math.min(low, high));
        expect(value).toBeLessThanOrEqual(Math.max(low, high));
      };
      between(figures.open, before.open, after.open);
      between(figures.stoppedAtGoal, before.stopped, after.stopped);
      // This describe's own campaign is one of them.
      expect(figures.stoppedAtGoal).toBeGreaterThanOrEqual(1);
    });
  });

  // =========================================================================
  describe('capture', () => {
    it('records the donation, the counters and a receipt — once', async () => {
      const before = await campaignState();
      const providedBefore = await providedFor(kitId);

      const { body } = await startDonation({
        campaignSlug: 'school-kits-jharkhand',
        items: [{ campaignProductId: kitId, quantity: 3 }],
        customAmount: 20_000,
        donor: DONOR,
      });

      const orderId = body.data!.razorpayOrderId as string;
      const donationId = body.data!.donationId as string;
      const amount = body.data!.amount as number;
      const payment = razorpay.__paymentForOrder(orderId);

      const verified = await request(server)
        .post(`${PREFIX}/donations/${donationId}/verify-payment`)
        .send({
          razorpayOrderId: orderId,
          razorpayPaymentId: payment.id,
          razorpaySignature: checkoutSignature(orderId, payment.id),
        });

      expect(verified.status).toBe(200);
      const outcome = (
        verified.body as Envelope<{ applied: boolean; status: string; receiptNumber: string }>
      ).data!;
      expect(outcome.applied).toBe(true);
      expect(outcome.status).toBe('successful');
      expect(outcome.receiptNumber).toMatch(/^SFL-\d{4}-\d{6}$/);

      const after = await campaignState();
      expect(after.raised).toBe(before.raised + amount);
      expect(after.donors).toBe(before.donors + 1);
      expect(await providedFor(kitId)).toBe(providedBefore + 3);
    });

    /**
     * THE MOST IMPORTANT TEST IN THIS FILE.
     *
     * The browser verifies, then the webhook arrives for the same payment —
     * which is what happens on essentially every real donation. If both applied
     * their side effects the campaign would be credited twice for one gift.
     */
    it('does not count a donation twice when the webhook follows the browser', async () => {
      const { body } = await startDonation({
        campaignSlug: 'school-kits-jharkhand',
        items: [{ campaignProductId: bookId, quantity: 2 }],
        // A donor who has not given to this campaign yet, so "+1 donor" below
        // is still the assertion that the second capture added nothing.
        donor: donorFor('race', '9811100012'),
      });

      const orderId = body.data!.razorpayOrderId as string;
      const donationId = body.data!.donationId as string;
      const amount = body.data!.amount as number;
      const payment = razorpay.__paymentForOrder(orderId);

      const before = await campaignState();
      const providedBefore = await providedFor(bookId);

      await request(server)
        .post(`${PREFIX}/donations/${donationId}/verify-payment`)
        .send({
          razorpayOrderId: orderId,
          razorpayPaymentId: payment.id,
          razorpaySignature: checkoutSignature(orderId, payment.id),
        })
        .expect(200);

      const webhookBody = JSON.stringify({
        event: 'payment.captured',
        payload: { payment: { entity: payment } },
      });

      await request(server)
        .post(`${PREFIX}/payments/razorpay/webhook`)
        .set('x-razorpay-signature', webhookSignature(webhookBody))
        .set('x-razorpay-event-id', `evt_TEST_${payment.id}_a`)
        .set('Content-Type', 'application/json')
        .send(webhookBody)
        .expect(200);

      const after = await campaignState();
      expect(after.raised).toBe(before.raised + amount);
      expect(after.donors).toBe(before.donors + 1);
      expect(await providedFor(bookId)).toBe(providedBefore + 2);
    });

    it('treats a repeated webhook delivery as a duplicate and does nothing', async () => {
      const { body } = await startDonation({
        campaignSlug: 'school-kits-jharkhand',
        items: [{ campaignProductId: kitId, quantity: 1 }],
        donor: DONOR,
      });

      const orderId = body.data!.razorpayOrderId as string;
      const payment = razorpay.__paymentForOrder(orderId);
      const webhookBody = JSON.stringify({
        event: 'payment.captured',
        payload: { payment: { entity: payment } },
      });
      const eventId = `evt_TEST_${payment.id}_dup`;

      const first = await request(server)
        .post(`${PREFIX}/payments/razorpay/webhook`)
        .set('x-razorpay-signature', webhookSignature(webhookBody))
        .set('x-razorpay-event-id', eventId)
        .set('Content-Type', 'application/json')
        .send(webhookBody);
      expect(first.body.status).toBe('received');

      const before = await campaignState();

      // Delivered three more times, as Razorpay will on a retry.
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const again = await request(server)
          .post(`${PREFIX}/payments/razorpay/webhook`)
          .set('x-razorpay-signature', webhookSignature(webhookBody))
          .set('x-razorpay-event-id', eventId)
          .set('Content-Type', 'application/json')
          .send(webhookBody);
        expect(again.status).toBe(200);
        expect(again.body.status).toBe('duplicate');
      }

      expect(await campaignState()).toEqual(before);
    });

    it('refuses a webhook whose signature does not verify, and records nothing', async () => {
      const webhookBody = JSON.stringify({
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: 'pay_FORGED',
              order_id: 'order_FORGED',
              amount: 900_000,
              status: 'captured',
            },
          },
        },
      });

      const response = await request(server)
        .post(`${PREFIX}/payments/razorpay/webhook`)
        .set('x-razorpay-signature', 'a'.repeat(64))
        .set('x-razorpay-event-id', 'evt_TEST_forged')
        .set('Content-Type', 'application/json')
        .send(webhookBody);

      // 401, not 200: a forged or misconfigured delivery is refused outright.
      expect(response.status).toBe(401);

      const database = app.get<{
        db: { execute(q: unknown): Promise<{ rows: unknown[] }> };
      }>(DATABASE);
      const stored = await database.db.execute(
        sql`SELECT 1 FROM payment_webhooks WHERE provider_event_id = 'evt_TEST_forged'`,
      );
      expect(stored.rows).toHaveLength(0);
    });

    it('refuses a checkout signature that does not verify', async () => {
      const { body } = await startDonation({
        campaignSlug: 'school-kits-jharkhand',
        items: [{ campaignProductId: kitId, quantity: 1 }],
        donor: DONOR,
      });

      const response = await request(server)
        .post(`${PREFIX}/donations/${body.data!.donationId as string}/verify-payment`)
        .send({
          razorpayOrderId: body.data!.razorpayOrderId as string,
          razorpayPaymentId: 'pay_MADEUP',
          razorpaySignature: 'b'.repeat(64),
        });

      expect(errorCode(response.body as Envelope)).toBe('VALIDATION_FAILED');
    });

    /**
     * A valid signature is not enough. It proves the browser saw a genuine
     * Razorpay response for this order; it says nothing about the amount. If
     * the provider reports a different figure from ours, something is wrong and
     * nothing should be credited.
     */
    it('refuses to capture when the provider’s amount disagrees with ours', async () => {
      const { body } = await startDonation({
        campaignSlug: 'school-kits-jharkhand',
        items: [{ campaignProductId: kitId, quantity: 2 }],
        donor: DONOR,
      });

      const orderId = body.data!.razorpayOrderId as string;
      const donationId = body.data!.donationId as string;
      const payment = razorpay.__paymentForOrder(orderId);
      razorpay.__setPayment(orderId, { amount: 100 });

      const before = await campaignState();

      const response = await request(server)
        .post(`${PREFIX}/donations/${donationId}/verify-payment`)
        .send({
          razorpayOrderId: orderId,
          razorpayPaymentId: payment.id,
          razorpaySignature: checkoutSignature(orderId, payment.id),
        });

      expect(errorCode(response.body as Envelope)).toBe('CONFLICT');
      expect(await campaignState()).toEqual(before);
    });
  });

  // =========================================================================
  /**
   * PHASE 11 — reconciliation, retries on the same order, idempotency, the
   * order/currency checks, and the read-only payment exceptions view.
   *
   * Every test makes its own donations with its own donors (phones 98111…,
   * removed in teardown), and ages them by moving `created_at` back, which is
   * the only thing reconciliation reads the clock from.
   */
  describe('phase 11', () => {
    type Db = { db: { execute(q: unknown): Promise<{ rows: Record<string, string>[] }> } };
    const db = () => app.get<Db>(DATABASE).db;
    const SCHOOL = 'school-kits-jharkhand';
    let phone = 9811100100;
    const freshDonor = (key: string) => {
      phone += 1;
      return donorFor(`p11-${key}`, String(phone));
    };

    async function pending(key: string, customAmount = 50_000) {
      const { status, body } = await startDonation({
        campaignSlug: SCHOOL,
        items: [],
        customAmount,
        donor: freshDonor(key),
      });
      expect(status).toBe(201);
      const orderId = body.data!.razorpayOrderId as string;
      return {
        donationId: body.data!.donationId as string,
        reference: body.data!.reference as string,
        amount: body.data!.amount as number,
        orderId,
        payment: razorpay.__paymentForOrder(orderId),
      };
    }

    const age = (donationId: string, interval: string) =>
      db().execute(
        sql`UPDATE donations SET created_at = now() - ${interval}::interval WHERE id = ${donationId}::uuid`,
      );

    const reconcile = (...donationIds: string[]) =>
      app.get(PaymentReconciliationService).run({ donationIds });

    async function records(donationId: string) {
      const result = await db().execute(sql`
        SELECT
          (SELECT status FROM donations WHERE id = ${donationId}::uuid) AS status,
          (SELECT count(*) FROM receipts WHERE donation_id = ${donationId}::uuid)::int AS receipts,
          (SELECT count(*) FROM payments WHERE donation_id = ${donationId}::uuid)::int AS payments,
          (SELECT status FROM payments WHERE donation_id = ${donationId}::uuid LIMIT 1) AS payment_status,
          (SELECT count(*) FROM payment_transactions t JOIN payments p ON p.id = t.payment_id
            WHERE p.donation_id = ${donationId}::uuid AND t.to_status = 'successful')::int AS successes,
          (SELECT string_agg(t.source, ',' ORDER BY t.occurred_at) FROM payment_transactions t
             JOIN payments p ON p.id = t.payment_id
            WHERE p.donation_id = ${donationId}::uuid) AS sources
      `);
      const row = result.rows[0]!;
      return {
        status: row.status,
        receipts: Number(row.receipts),
        payments: Number(row.payments),
        paymentStatus: row.payment_status,
        successes: Number(row.successes),
        sources: row.sources ?? '',
      };
    }

    const verify = (donationId: string, orderId: string, paymentId: string) =>
      request(server)
        .post(`${PREFIX}/donations/${donationId}/verify-payment`)
        .send({
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          razorpaySignature: checkoutSignature(orderId, paymentId),
        });

    const deliver = (event: string, payment: RazorpayPayment, eventId: string) => {
      const body = JSON.stringify({ event, payload: { payment: { entity: payment } } });
      return request(server)
        .post(`${PREFIX}/payments/razorpay/webhook`)
        .set('x-razorpay-signature', webhookSignature(body))
        .set('x-razorpay-event-id', eventId)
        .set('Content-Type', 'application/json')
        .send(body);
    };

    // -----------------------------------------------------------------------
    describe('reconciliation', () => {
      it('records a captured payment that neither the browser nor the webhook reported', async () => {
        const donation = await pending('recon-capture');
        await age(donation.donationId, '20 minutes');
        const before = await campaignState();

        const summary = await reconcile(donation.donationId);
        expect(summary.captured).toBe(1);

        const after = await campaignState();
        expect(after.raised).toBe(before.raised + donation.amount);
        expect(after.donors).toBe(before.donors + 1);
        const record = await records(donation.donationId);
        expect(record).toMatchObject({
          status: 'successful',
          receipts: 1,
          payments: 1,
          successes: 1,
        });
        expect(record.sources).toContain('reconciliation');

        // Again: a successful donation is no longer a candidate at all.
        const again = await reconcile(donation.donationId);
        expect(again.examined).toBe(0);
        expect(await campaignState()).toEqual(after);
      });

      it('leaves a donation younger than the reconcile window to the browser and webhook', async () => {
        const donation = await pending('recon-young');
        const summary = await reconcile(donation.donationId);
        expect(summary.examined).toBe(0);
        expect((await records(donation.donationId)).status).toBe('pending');
      });

      it('captures once when the webhook arrives after reconciliation', async () => {
        const donation = await pending('recon-then-webhook');
        await age(donation.donationId, '20 minutes');
        await reconcile(donation.donationId);
        const afterReconcile = await campaignState();

        const response = await deliver(
          'payment.captured',
          donation.payment,
          `evt_TEST_${donation.payment.id}_after_recon`,
        );
        expect(response.status).toBe(200);
        expect(await campaignState()).toEqual(afterReconcile);
        expect(await records(donation.donationId)).toMatchObject({ receipts: 1, successes: 1 });
      });

      it('captures once when reconciliation and the webhook race', async () => {
        const donation = await pending('recon-race');
        await age(donation.donationId, '20 minutes');
        const before = await campaignState();

        await Promise.all([
          reconcile(donation.donationId),
          deliver('payment.captured', donation.payment, `evt_TEST_${donation.payment.id}_race`),
          verify(donation.donationId, donation.orderId, donation.payment.id),
        ]);

        const after = await campaignState();
        expect(after.raised).toBe(before.raised + donation.amount);
        expect(after.donors).toBe(before.donors + 1);
        expect(await records(donation.donationId)).toMatchObject({
          status: 'successful',
          receipts: 1,
          payments: 1,
          successes: 1,
        });
      });

      it('keeps an unpaid donation pending until the expiry cutoff', async () => {
        const donation = await pending('recon-unpaid-young');
        razorpay.__setPayment(donation.orderId, { status: 'failed' });
        await age(donation.donationId, '2 hours');

        const summary = await reconcile(donation.donationId);
        expect(summary.skipped).toBe(1);
        expect((await records(donation.donationId)).status).toBe('pending');
      });

      it('cancels a donation nobody paid for after the cutoff, without deleting anything', async () => {
        const donation = await pending('recon-expire');
        razorpay.__setPayment(donation.orderId, { status: 'failed' });
        await age(donation.donationId, '25 hours');
        const before = await campaignState();

        const summary = await reconcile(donation.donationId);
        expect(summary.cancelled).toBe(1);

        const record = await records(donation.donationId);
        expect(record).toMatchObject({
          status: 'cancelled',
          paymentStatus: 'cancelled',
          receipts: 0,
          payments: 1,
        });
        expect(record.sources).toContain('reconciliation');
        expect(await campaignState()).toEqual(before);

        // Run again: a cancelled donation is not a candidate; nothing moves.
        expect((await reconcile(donation.donationId)).examined).toBe(0);
      });

      it('cancels a donation whose Razorpay order was never created', async () => {
        const donation = await pending('recon-no-order');
        await db().execute(
          sql`UPDATE payments SET provider_order_id = NULL WHERE donation_id = ${donation.donationId}::uuid`,
        );
        await age(donation.donationId, '25 hours');

        const summary = await reconcile(donation.donationId);
        expect(summary.cancelled).toBe(1);
        expect((await records(donation.donationId)).status).toBe('cancelled');
      });

      it('does not cancel while Razorpay holds an authorised payment', async () => {
        const donation = await pending('recon-authorised');
        razorpay.__setPayment(donation.orderId, { status: 'authorized' });
        await age(donation.donationId, '25 hours');

        const summary = await reconcile(donation.donationId);
        expect(summary.heldForAuthorisation).toBe(1);
        expect((await records(donation.donationId)).status).toBe('pending');
      });

      it('records money that arrives after a donation was cancelled, exactly once', async () => {
        const donation = await pending('recon-late');
        razorpay.__setPayment(donation.orderId, { status: 'failed' });
        await age(donation.donationId, '25 hours');
        await reconcile(donation.donationId);
        expect((await records(donation.donationId)).status).toBe('cancelled');
        const before = await campaignState();

        // The donor kept the window open and paid.
        razorpay.__setPayment(donation.orderId, { status: 'captured' });
        const response = await verify(donation.donationId, donation.orderId, donation.payment.id);
        expect(response.status).toBe(200);

        expect((await campaignState()).raised).toBe(before.raised + donation.amount);
        expect(await records(donation.donationId)).toMatchObject({
          status: 'successful',
          receipts: 1,
          successes: 1,
        });
      });

      it('never touches a successful donation, however old', async () => {
        const donation = await pending('recon-successful');
        await verify(donation.donationId, donation.orderId, donation.payment.id).expect(200);
        await age(donation.donationId, '25 hours');

        expect((await reconcile(donation.donationId)).examined).toBe(0);
        expect((await records(donation.donationId)).status).toBe('successful');
      });

      it('never captures a payment whose amount does not match, and never cancels it either', async () => {
        const donation = await pending('recon-mismatch');
        razorpay.__setPayment(donation.orderId, { amount: 100 });
        await age(donation.donationId, '25 hours');
        const before = await campaignState();

        const summary = await reconcile(donation.donationId);
        expect(summary.mismatches).toBe(1);
        expect((await records(donation.donationId)).status).toBe('pending');
        expect(await campaignState()).toEqual(before);
      });

      it('carries on, and changes nothing, when Razorpay cannot be reached', async () => {
        const donation = await pending('recon-unreachable');
        await age(donation.donationId, '25 hours');
        razorpay.__failNextFetches(1);

        const summary = await reconcile(donation.donationId);
        expect(summary.errors).toBe(1);
        expect((await records(donation.donationId)).status).toBe('pending');
      });

      it('runs only for the worker, through the internal secret', async () => {
        const endpoint = `${PREFIX}/internal/payments/reconcile`;
        await request(server).post(endpoint).expect(401);
        await request(server).post(endpoint).set(INTERNAL_AUTH_HEADER, 'wrong-secret').expect(401);

        const response = await request(server)
          .post(endpoint)
          .set(INTERNAL_AUTH_HEADER, INTERNAL_SECRET)
          .expect(200);
        const summary = (response.body as Envelope<Record<string, number>>).data!;
        expect(summary).toEqual(
          expect.objectContaining({ examined: expect.any(Number), cancelled: expect.any(Number) }),
        );
      });
    });

    // -----------------------------------------------------------------------
    describe('retrying on the same order', () => {
      it('records a retry that succeeds after a failed attempt, exactly once', async () => {
        const donation = await pending('retry-success');
        const before = await campaignState();

        // The first attempt fails, and Razorpay says so.
        const failedAttempt = { ...donation.payment, status: 'failed' as const };
        razorpay.__setPayment(donation.orderId, { status: 'failed' });
        await deliver('payment.failed', failedAttempt, `evt_TEST_${donation.payment.id}_failed`);
        expect((await records(donation.donationId)).status).toBe('failed');

        // The donor tries again in the same window, on the same order, and pays.
        const retry = razorpay.__addAttempt(donation.orderId, { status: 'captured' });
        const verified = await verify(donation.donationId, donation.orderId, retry.id);
        expect(verified.status).toBe(200);

        // The webhook for it, and a reconciliation run, add nothing more.
        await deliver('payment.captured', retry, `evt_TEST_${retry.id}_captured`);
        await age(donation.donationId, '20 minutes');
        await reconcile(donation.donationId);

        const after = await campaignState();
        expect(after.raised).toBe(before.raised + donation.amount);
        expect(after.donors).toBe(before.donors + 1);
        expect(await records(donation.donationId)).toMatchObject({
          status: 'successful',
          receipts: 1,
          payments: 1,
          successes: 1,
        });
      });

      it('records one donation when an order somehow holds two captured payments', async () => {
        const donation = await pending('retry-double');
        razorpay.__addAttempt(donation.orderId, { status: 'captured' });
        await age(donation.donationId, '20 minutes');
        const before = await campaignState();

        const summary = await reconcile(donation.donationId);
        expect(summary.multipleCaptured).toBe(1);
        expect(summary.captured).toBe(1);

        const after = await campaignState();
        expect(after.raised).toBe(before.raised + donation.amount);
        expect(after.donors).toBe(before.donors + 1);
        expect(await records(donation.donationId)).toMatchObject({ receipts: 1, successes: 1 });
      });

      it('leaves a failed donation failed when nothing was paid', async () => {
        const donation = await pending('retry-still-failed');
        razorpay.__setPayment(donation.orderId, { status: 'failed' });
        await deliver(
          'payment.failed',
          { ...donation.payment, status: 'failed' },
          `evt_TEST_${donation.payment.id}_failed_only`,
        );
        await age(donation.donationId, '25 hours');

        await reconcile(donation.donationId);
        expect((await records(donation.donationId)).status).toBe('failed');
      });
    });

    // -----------------------------------------------------------------------
    describe('create idempotency', () => {
      const body = (key: string, customAmount = 50_000) => ({
        campaignSlug: SCHOOL,
        items: [],
        customAmount,
        donor: donorFor(`p11-idem-${key}`, `98111009${key.length}${key.charCodeAt(0) % 10}`),
      });
      const create = (payload: unknown, key?: string) => {
        const call = request(server).post(`${PREFIX}/donations`);
        return (key ? call.set('Idempotency-Key', key) : call).send(payload as object);
      };
      const newKey = () => `test-${randomUUID()}`;

      it('returns the same donation and order for a repeated request', async () => {
        const key = newKey();
        const payload = body('same');
        const first = await create(payload, key);
        const second = await create(payload, key);

        expect(first.status).toBe(201);
        expect(second.status).toBe(201);
        expect(second.body.data.donationId).toBe(first.body.data.donationId);
        expect(second.body.data.razorpayOrderId).toBe(first.body.data.razorpayOrderId);
      });

      it('creates one donation when the same request arrives twice at once', async () => {
        const key = newKey();
        const payload = body('race');
        const [a, b] = await Promise.all([create(payload, key), create(payload, key)]);

        const created = [a, b].filter((response) => response.status === 201);
        const ids = new Set(created.map((response) => response.body.data.donationId));
        expect(ids.size).toBe(1);
        // The other either got the same donation or was told to wait.
        expect([a.status, b.status].every((status) => status === 201 || status === 409)).toBe(true);
      });

      it('refuses a key reused for a different donation', async () => {
        const key = newKey();
        await create(body('diff'), key).expect(201);
        const reused = await create(body('diff', 70_000), key);
        expect(reused.status).toBe(422);
      });

      it('still allows separate donations without a key', async () => {
        const payload = body('nokey');
        const first = await create(payload);
        const second = await create(payload);
        expect(first.status).toBe(201);
        expect(second.status).toBe(201);
        expect(second.body.data.donationId).not.toBe(first.body.data.donationId);
      });

      it('starts nothing new under a key whose donation was already paid', async () => {
        const key = newKey();
        const payload = body('paid');
        const first = await create(payload, key);
        const orderId = first.body.data.razorpayOrderId as string;
        const payment = razorpay.__paymentForOrder(orderId);
        await verify(first.body.data.donationId as string, orderId, payment.id).expect(200);

        const again = await create(payload, key);
        expect(again.status).toBe(409);
      });

      it('refuses a malformed key', async () => {
        await create(body('bad'), 'short').expect(422);
      });
    });

    // -----------------------------------------------------------------------
    describe('payment hardening', () => {
      it('refuses a payment in another currency, and sends the webhook to review', async () => {
        const donation = await pending('hard-currency');
        razorpay.__setPayment(donation.orderId, { currency: 'USD' });
        const before = await campaignState();

        const verified = await verify(donation.donationId, donation.orderId, donation.payment.id);
        expect(errorCode(verified.body as Envelope)).toBe('CONFLICT');

        const eventId = `evt_TEST_${donation.payment.id}_currency`;
        const response = await deliver(
          'payment.captured',
          { ...donation.payment, currency: 'USD' },
          eventId,
        );
        expect(response.status).toBe(200);
        const flagged = await db().execute(
          sql`SELECT processing_status FROM payment_webhooks WHERE provider_event_id = ${eventId}`,
        );
        expect(flagged.rows[0]?.processing_status).toBe('needs_review');
        expect((await records(donation.donationId)).status).toBe('pending');
        expect(await campaignState()).toEqual(before);
      });

      it('refuses a payment that belongs to a different order', async () => {
        const donation = await pending('hard-order');
        razorpay.__setPayment(donation.orderId, { order_id: 'order_SOMEONE_ELSE' });

        const verified = await verify(donation.donationId, donation.orderId, donation.payment.id);
        expect(errorCode(verified.body as Envelope)).toBe('CONFLICT');
        expect((await records(donation.donationId)).status).toBe('pending');
      });
    });

    // -----------------------------------------------------------------------
    describe('payment exceptions (admin)', () => {
      const EXCEPTIONS = `${PREFIX}/admin/payments/exceptions`;

      it('lists flagged webhooks and stuck donations to an administrator, read-only', async () => {
        const donation = await pending('exceptions-stuck');
        await age(donation.donationId, '2 hours');

        const flagged = await pending('exceptions-flagged');
        razorpay.__setPayment(flagged.orderId, { amount: 100 });
        const eventId = `evt_TEST_${flagged.payment.id}_exceptions`;
        await deliver('payment.captured', { ...flagged.payment, amount: 100 }, eventId);

        const response = await request(server).get(EXCEPTIONS).set(auth(superAdmin)).expect(200);
        const data = (
          response.body as Envelope<{
            summary: Record<string, number>;
            webhooks: {
              providerEventId: string;
              processingStatus: string;
              donationReference: string;
            }[];
            stuckDonations: { reference: string }[];
          }>
        ).data!;

        const webhook = data.webhooks.find((row) => row.providerEventId === eventId);
        expect(webhook?.processingStatus).toBe('needs_review');
        expect(webhook?.donationReference).toBe(flagged.reference);
        expect(data.stuckDonations.map((row) => row.reference)).toContain(donation.reference);
        expect(data.summary.needsReview).toBeGreaterThanOrEqual(1);

        // Identifiers only: no raw payload, no donor details.
        const text = JSON.stringify(data);
        expect(text).not.toContain('rawBody');
        expect(text).not.toContain('@example.test');
      });

      it('is refused without a staff session', async () => {
        await request(server).get(EXCEPTIONS).expect(401);
      });

      it('is refused to a staff account without payment.read', async () => {
        const email = `no-role-${randomUUID()}@sailent.test`;
        const hash = await app.get(PasswordService).hash(TEST_PASSWORD);
        await db().execute(sql`
          INSERT INTO users (email, password_hash, first_name, last_name, status, email_verified_at)
          VALUES (${email}, ${hash}, 'No', 'Role', 'active', now())
        `);
        try {
          const token = await login(email);
          expect(token).toBeTruthy();
          await request(server).get(EXCEPTIONS).set(auth(token)).expect(403);
        } finally {
          await db().execute(sql`
            DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email = ${email})
          `);
          await db().execute(sql`DELETE FROM users WHERE email = ${email}`);
        }
      });

      it('offers no way to change a payment from there', async () => {
        for (const method of ['post', 'patch', 'put', 'delete'] as const) {
          const response = await request(server)[method](EXCEPTIONS).set(auth(superAdmin));
          expect(response.status).toBe(404);
        }
      });
    });
  });

  // =========================================================================
  /**
   * Webhook REDELIVERY.
   *
   * An event that did not finish — a transient error, or a process that died
   * mid-way — must be processed when Razorpay delivers it again; one that did
   * finish must not be. Capture stays exactly-once throughout: a redelivery may
   * re-run the work, but it can never capture, count, receipt or record a
   * payment twice.
   */
  describe('webhook redelivery', () => {
    type Db = { db: { execute(q: unknown): Promise<{ rows: Record<string, string>[] }> } };
    const db = () => app.get<Db>(DATABASE).db;

    /** A pending donation with its order, and the signed `payment.captured` body for it. */
    async function pendingDonationWithEvent() {
      const { body } = await startDonation({
        campaignSlug: 'school-kits-jharkhand',
        items: [],
        customAmount: 50_000,
        donor: DONOR,
      });
      const orderId = body.data!.razorpayOrderId as string;
      const payment = razorpay.__paymentForOrder(orderId);
      return {
        donationId: body.data!.donationId as string,
        reference: body.data!.reference as string,
        amount: body.data!.amount as number,
        orderId,
        payment,
        webhookBody: JSON.stringify({
          event: 'payment.captured',
          payload: { payment: { entity: payment } },
        }),
      };
    }

    const deliver = (webhookBody: string, eventId: string) =>
      request(server)
        .post(`${PREFIX}/payments/razorpay/webhook`)
        .set('x-razorpay-signature', webhookSignature(webhookBody))
        .set('x-razorpay-event-id', eventId)
        .set('Content-Type', 'application/json')
        .send(webhookBody);

    async function webhookStatus(eventId: string) {
      const result = await db().execute(
        sql`SELECT processing_status, error FROM payment_webhooks WHERE provider_event_id = ${eventId}`,
      );
      return result.rows[0];
    }

    /** Everything a capture writes for one donation, counted. */
    async function captureRecords(donationId: string) {
      const result = await db().execute(sql`
        SELECT
          (SELECT status FROM donations WHERE id = ${donationId}::uuid) AS status,
          (SELECT count(*) FROM receipts WHERE donation_id = ${donationId}::uuid)::int AS receipts,
          (SELECT count(*) FROM payments WHERE donation_id = ${donationId}::uuid)::int AS payments,
          (SELECT count(*) FROM payment_transactions t
             JOIN payments p ON p.id = t.payment_id
            WHERE p.donation_id = ${donationId}::uuid AND t.to_status = 'successful')::int
            AS successful_transitions
      `);
      const row = result.rows[0]!;
      return {
        status: row.status,
        receipts: Number(row.receipts),
        payments: Number(row.payments),
        successfulTransitions: Number(row.successful_transitions),
      };
    }

    it('answers 503 on a transient failure and leaves the event to be retried', async () => {
      const event = await pendingDonationWithEvent();
      const eventId = `evt_TEST_${event.payment.id}_transient`;
      const before = await campaignState();

      razorpay.__failNextFetches(1);
      const response = await deliver(event.webhookBody, eventId);

      // Non-2xx, so Razorpay delivers it again.
      expect(response.status).toBe(503);
      // Stored as `failed` — retryable, not processed and not ignored.
      expect((await webhookStatus(eventId))?.processing_status).toBe('failed');
      expect((await captureRecords(event.donationId)).status).toBe('pending');
      expect(await campaignState()).toEqual(before);
    });

    it('processes a redelivery of a failed event, capturing once, and then stops', async () => {
      const event = await pendingDonationWithEvent();
      const eventId = `evt_TEST_${event.payment.id}_retry`;
      const before = await campaignState();

      razorpay.__failNextFetches(1);
      expect((await deliver(event.webhookBody, eventId)).status).toBe(503);

      // Razorpay's retry.
      const retried = await deliver(event.webhookBody, eventId);
      expect(retried.status).toBe(200);
      expect(retried.body.status).toBe('received');
      expect((await webhookStatus(eventId))?.processing_status).toBe('processed');

      const afterRetry = await campaignState();
      expect(afterRetry.raised).toBe(before.raised + event.amount);
      expect(await captureRecords(event.donationId)).toEqual({
        status: 'successful',
        receipts: 1,
        payments: 1,
        successfulTransitions: 1,
      });

      // Now finished: further deliveries are duplicates and change nothing.
      const again = await deliver(event.webhookBody, eventId);
      expect(again.status).toBe(200);
      expect(again.body.status).toBe('duplicate');
      expect(await campaignState()).toEqual(afterRetry);
      expect((await captureRecords(event.donationId)).receipts).toBe(1);
    });

    it('never captures twice when the browser captured between the attempts', async () => {
      const event = await pendingDonationWithEvent();
      const eventId = `evt_TEST_${event.payment.id}_raced`;

      razorpay.__failNextFetches(1);
      expect((await deliver(event.webhookBody, eventId)).status).toBe(503);

      // The donor's browser verifies in the meantime.
      await request(server)
        .post(`${PREFIX}/donations/${event.donationId}/verify-payment`)
        .send({
          razorpayOrderId: event.orderId,
          razorpayPaymentId: event.payment.id,
          razorpaySignature: checkoutSignature(event.orderId, event.payment.id),
        })
        .expect(200);
      const afterBrowser = await campaignState();

      // The retry finds it already captured: processed, and nothing added.
      const retried = await deliver(event.webhookBody, eventId);
      expect(retried.status).toBe(200);
      expect((await webhookStatus(eventId))?.processing_status).toBe('processed');
      expect(await campaignState()).toEqual(afterBrowser);
      expect(await captureRecords(event.donationId)).toEqual({
        status: 'successful',
        receipts: 1,
        payments: 1,
        successfulTransitions: 1,
      });
    });

    /**
     * A CRASH, at the service level. The process stored the event and died
     * before finishing it, so the row is `pending` with nothing done. Razorpay
     * got no answer and delivers it again; that delivery must do the work.
     */
    it('processes a redelivery of an event a crash left pending', async () => {
      const event = await pendingDonationWithEvent();
      const eventId = `evt_TEST_${event.payment.id}_crashed`;
      await db().execute(sql`
        INSERT INTO payment_webhooks
          (provider, provider_event_id, event_type, raw_body, signature, signature_valid,
           processing_status)
        VALUES ('razorpay', ${eventId}, 'payment.captured', ${event.webhookBody},
                ${webhookSignature(event.webhookBody)}, true, 'pending')
      `);
      const before = await campaignState();

      const redelivered = await deliver(event.webhookBody, eventId);
      expect(redelivered.status).toBe(200);
      expect(redelivered.body.status).toBe('received');
      expect((await webhookStatus(eventId))?.processing_status).toBe('processed');
      expect((await campaignState()).raised).toBe(before.raised + event.amount);
      expect((await captureRecords(event.donationId)).receipts).toBe(1);
    });

    /**
     * The other crash: the capture COMMITTED, then the process died before
     * marking the event processed. The redelivery re-runs the work and the
     * capture gate makes it a no-op.
     */
    it('adds nothing when a crash came after the capture committed', async () => {
      const event = await pendingDonationWithEvent();
      const eventId = `evt_TEST_${event.payment.id}_crashed_late`;

      // The capture that committed before the crash.
      await request(server)
        .post(`${PREFIX}/donations/${event.donationId}/verify-payment`)
        .send({
          razorpayOrderId: event.orderId,
          razorpayPaymentId: event.payment.id,
          razorpaySignature: checkoutSignature(event.orderId, event.payment.id),
        })
        .expect(200);
      await db().execute(sql`
        INSERT INTO payment_webhooks
          (provider, provider_event_id, event_type, raw_body, signature, signature_valid,
           processing_status)
        VALUES ('razorpay', ${eventId}, 'payment.captured', ${event.webhookBody},
                ${webhookSignature(event.webhookBody)}, true, 'pending')
      `);
      const afterCapture = await campaignState();

      const redelivered = await deliver(event.webhookBody, eventId);
      expect(redelivered.status).toBe(200);
      expect((await webhookStatus(eventId))?.processing_status).toBe('processed');
      expect(await campaignState()).toEqual(afterCapture);
      expect(await captureRecords(event.donationId)).toEqual({
        status: 'successful',
        receipts: 1,
        payments: 1,
        successfulTransitions: 1,
      });
    });

    /**
     * An amount mismatch is not retryable — no redelivery changes what was
     * charged — so it goes to a human, answers 200, and stays finished.
     */
    it('sends an amount mismatch to review instead of retrying it', async () => {
      const event = await pendingDonationWithEvent();
      const eventId = `evt_TEST_${event.payment.id}_mismatch`;
      razorpay.__setPayment(event.orderId, { amount: 100 });
      const before = await campaignState();

      const response = await deliver(event.webhookBody, eventId);
      expect(response.status).toBe(200);
      expect((await webhookStatus(eventId))?.processing_status).toBe('needs_review');
      expect((await captureRecords(event.donationId)).status).toBe('pending');

      const again = await deliver(event.webhookBody, eventId);
      expect(again.body.status).toBe('duplicate');
      expect(await campaignState()).toEqual(before);
    });
  });

  // =========================================================================
  /**
   * "Donors" counts PEOPLE, once per campaign — not donations.
   *
   * The identity is `donor_id`: one donor row per email address. A repeat gift
   * adds to the money and not to the head count; the same person giving to a
   * second campaign is a new donor THERE. The public impact total counts
   * distinct donors across everything.
   */
  describe('donor count', () => {
    const SCHOOL = 'school-kits-jharkhand';
    const FLOOD = 'flood-relief-balasore';

    it('counts a repeat donation in the money, not in the donors', async () => {
      const donor = donorFor('repeat', '9811100021');
      const before = await countersFor(SCHOOL);
      const impactBefore = await impactDonors();

      const first = await captureDonation({
        campaignSlug: SCHOOL,
        items: [],
        customAmount: 50_000,
        donor,
      });
      const afterFirst = await countersFor(SCHOOL);
      expect(afterFirst.raised).toBe(before.raised + first);
      expect(afterFirst.donors).toBe(before.donors + 1);
      expect(await impactDonors()).toBe(impactBefore + 1);

      const second = await captureDonation({
        campaignSlug: SCHOOL,
        items: [],
        customAmount: 70_000,
        donor,
      });
      const afterSecond = await countersFor(SCHOOL);
      expect(afterSecond.raised).toBe(afterFirst.raised + second);
      expect(afterSecond.donors).toBe(afterFirst.donors);
      // The public total is distinct donors too: a repeat gift leaves it alone.
      expect(await impactDonors()).toBe(impactBefore + 1);
    });

    it('counts a different donor', async () => {
      const before = await countersFor(SCHOOL);
      await captureDonation({
        campaignSlug: SCHOOL,
        items: [],
        customAmount: 50_000,
        donor: donorFor('different', '9811100022'),
      });
      expect((await countersFor(SCHOOL)).donors).toBe(before.donors + 1);
    });

    it('treats the same email, written differently, as the same donor', async () => {
      const before = await countersFor(SCHOOL);
      await captureDonation({
        campaignSlug: SCHOOL,
        items: [],
        customAmount: 50_000,
        donor: donorFor('normalised', '9811100023'),
      });
      await captureDonation({
        campaignSlug: SCHOOL,
        items: [],
        customAmount: 50_000,
        donor: {
          ...donorFor('normalised', '9811100023'),
          email: '  Integration-Normalised@Example.TEST ',
        },
      });
      expect((await countersFor(SCHOOL)).donors).toBe(before.donors + 1);
    });

    it('counts the same donor again on a different campaign', async () => {
      const donor = donorFor('two-campaigns', '9811100024');
      const school = await countersFor(SCHOOL);
      const flood = await countersFor(FLOOD);

      await captureDonation({ campaignSlug: SCHOOL, items: [], customAmount: 50_000, donor });
      const floodAmount = await captureDonation({
        campaignSlug: FLOOD,
        items: [],
        customAmount: 50_000,
        donor,
      });

      expect((await countersFor(SCHOOL)).donors).toBe(school.donors + 1);
      const floodAfter = await countersFor(FLOOD);
      expect(floodAfter.donors).toBe(flood.donors + 1);
      expect(floodAfter.raised).toBe(flood.raised + floodAmount);
    });

    it('does not count an anonymous repeat gift from the same donor again', async () => {
      const donor = donorFor('anonymous', '9811100025');
      const before = await countersFor(SCHOOL);

      await captureDonation({ campaignSlug: SCHOOL, items: [], customAmount: 50_000, donor });
      const anonymousAmount = await captureDonation({
        campaignSlug: SCHOOL,
        items: [],
        customAmount: 60_000,
        donor: { ...donor, anonymous: true },
      });

      const after = await countersFor(SCHOOL);
      expect(after.donors).toBe(before.donors + 1);
      expect(after.raised).toBe(before.raised + 50_000 + anonymousAmount);
    });

    /**
     * Two gifts from one new donor, captured at the same moment. The campaign
     * row lock serialises them, and the second sees the first's committed row,
     * so the donor is counted exactly once and both amounts land.
     */
    it('counts one new donor once when two of their captures race', async () => {
      const donor = donorFor('concurrent', '9811100026');
      const before = await countersFor(SCHOOL);

      const a = await startCapture({
        campaignSlug: SCHOOL,
        items: [],
        customAmount: 50_000,
        donor,
      });
      const b = await startCapture({
        campaignSlug: SCHOOL,
        items: [],
        customAmount: 80_000,
        donor,
      });

      const [first, second] = await Promise.all([a.verify(), b.verify()]);
      expect(first.status).toBe(200);
      expect(second.status).toBe(200);

      const after = await countersFor(SCHOOL);
      expect(after.donors).toBe(before.donors + 1);
      expect(after.raised).toBe(before.raised + a.amount + b.amount);
    });
  });

  // =========================================================================
  describe('payments that do not succeed', () => {
    it('marks a failed payment failed and moves no counter', async () => {
      const { body } = await startDonation({
        campaignSlug: 'school-kits-jharkhand',
        items: [{ campaignProductId: kitId, quantity: 4 }],
        donor: DONOR,
      });

      const orderId = body.data!.razorpayOrderId as string;
      const reference = body.data!.reference as string;
      const payment = razorpay.__paymentForOrder(orderId);

      const before = await campaignState();
      const providedBefore = await providedFor(kitId);

      const webhookBody = JSON.stringify({
        event: 'payment.failed',
        payload: {
          payment: {
            entity: {
              ...payment,
              status: 'failed',
              error_description: 'Card declined by issuer',
              error_code: 'BAD_REQUEST_ERROR',
            },
          },
        },
      });

      await request(server)
        .post(`${PREFIX}/payments/razorpay/webhook`)
        .set('x-razorpay-signature', webhookSignature(webhookBody))
        .set('x-razorpay-event-id', `evt_TEST_${payment.id}_failed`)
        .set('Content-Type', 'application/json')
        .send(webhookBody)
        .expect(200);

      const detail = await request(server).get(`${PREFIX}/donations/${reference}`);
      expect((detail.body as Envelope<{ status: string }>).data!.status).toBe('failed');

      expect(await campaignState()).toEqual(before);
      expect(await providedFor(kitId)).toBe(providedBefore);
    });

    it('leaves an abandoned checkout pending, and credits nothing', async () => {
      const before = await campaignState();
      const { body } = await startDonation({
        campaignSlug: 'school-kits-jharkhand',
        items: [{ campaignProductId: kitId, quantity: 1 }],
        donor: DONOR,
      });

      // The donor closed the Razorpay window. Nothing else happens.
      const detail = await request(server).get(
        `${PREFIX}/donations/${body.data!.reference as string}`,
      );
      expect((detail.body as Envelope<{ status: string }>).data!.status).toBe('pending');
      expect(await campaignState()).toEqual(before);
    });
  });

  // =========================================================================
  describe('historical prices', () => {
    /**
     * The claim Phase 5 made and Phase 6 has to keep: a donation records what
     * the donor was charged, and a later catalogue or campaign edit does not
     * reach back into it.
     */
    it('keeps the price the donor paid after the campaign price changes', async () => {
      const { body } = await startDonation({
        campaignSlug: 'school-kits-jharkhand',
        items: [{ campaignProductId: kitId, quantity: 2 }],
        donor: DONOR,
      });

      const reference = body.data!.reference as string;
      const paidPrice = kitPrice;

      await request(server)
        .patch(`${PREFIX}/admin/campaigns/${campaignId}/products/${kitId}`)
        .set(auth(superAdmin))
        .send({ price: paidPrice + 25_000 })
        .expect(200);

      const detail = await request(server).get(`${PREFIX}/donations/${reference}`);
      const items = (
        detail.body as Envelope<{ items: { unitPrice: number; totalPrice: number }[] }>
      ).data!.items;
      const line = items.find((item) => item.unitPrice === paidPrice);

      expect(line).toBeDefined();
      expect(line!.totalPrice).toBe(2 * paidPrice);

      // Put it back, so later assertions in this file see the seeded price.
      await request(server)
        .patch(`${PREFIX}/admin/campaigns/${campaignId}/products/${kitId}`)
        .set(auth(superAdmin))
        .send({ price: paidPrice })
        .expect(200);
    });
  });

  // =========================================================================
  describe('administration', () => {
    /*
      ══════════════════════════════════════════════════════════════════════
      REMOVED IN PHASE 8 — the donor-PII split needed a role that lacked `donation.read_pii`.

      It asserted that a Campaign Manager saw donation AGGREGATES but not who gave
      — running a campaign means knowing whether it is working, not who funded
      it. SUPER_ADMIN holds both permissions, so there is nobody left to be the
      caller "without" one.

      The split itself still exists in `admin-donors.service.ts`, enforced
      inside the SELECT rather than by a serialiser, and `me.spec.ts` still
      asserts that one donor cannot reach another donor’s record.

      The permission strings are untouched and are still what the guard checks;
      what is gone is the role that held some of them and not others.
      Reintroducing a narrower role is a seed change, and this test returns
      with it. The guard's own denial logic is covered with synthetic actors in
      `src/common/guards/auth.guard.spec.ts`.
      ══════════════════════════════════════════════════════════════════════
    */

    it('shows donor identity to Finance, who holds the sensitive permission', async () => {
      const response = await request(server)
        .get(`${PREFIX}/admin/donations?limit=20&q=${DONOR.email}`)
        .set(auth(finance));

      const rows = (response.body as Envelope<{ items: { donorEmail: string | null }[] }>).data!
        .items;
      expect(rows.length).toBeGreaterThan(0);
      expect(rows.some((row) => row.donorEmail === DONOR.email)).toBe(true);
    });

    it('offers no way to mark a donation successful by hand', async () => {
      const listed = await request(server)
        .get(`${PREFIX}/admin/donations?limit=1`)
        .set(auth(superAdmin));
      const id = (listed.body as Envelope<{ items: { id: string }[] }>).data!.items[0]!.id;

      // None of the shapes an administrator might reach for exists.
      for (const [method, path] of [
        ['patch', `${PREFIX}/admin/donations/${id}`],
        ['post', `${PREFIX}/admin/donations/${id}/status`],
        ['post', `${PREFIX}/admin/donations/${id}/mark-paid`],
        ['post', `${PREFIX}/admin/donations/${id}/capture`],
      ] as const) {
        const response = await (
          request(server) as never as Record<string, (p: string) => request.Test>
        )
          [method](path)
          .set(auth(superAdmin))
          .send({ status: 'successful' });
        expect(response.status).toBe(404);
      }
    });
  });

  // =========================================================================
  describe('a refund raised outside this platform', () => {
    /**
     * This platform does not offer refunds — there is no refund table, no
     * refund permission and no code that moves a counter back down.
     *
     * But somebody with the Razorpay dashboard can still return a donor's money
     * in three clicks, and Razorpay will tell us about it. The danger is that
     * the event is filed alongside every other unhandled notification and
     * nobody ever finds out the books have drifted.
     *
     * So the event must do two things and no more: change nothing, and be
     * impossible to miss. That is what this pins down.
     */
    it('changes nothing, and flags itself for a human', async () => {
      const { body } = await startDonation({
        campaignSlug: 'school-kits-jharkhand',
        items: [{ campaignProductId: kitId, quantity: 2 }],
        donor: DONOR,
      });

      const orderId = body.data!.razorpayOrderId as string;
      const donationId = body.data!.donationId as string;
      const reference = body.data!.reference as string;
      const amount = body.data!.amount as number;
      const payment = razorpay.__paymentForOrder(orderId);

      await request(server)
        .post(`${PREFIX}/donations/${donationId}/verify-payment`)
        .send({
          razorpayOrderId: orderId,
          razorpayPaymentId: payment.id,
          razorpaySignature: checkoutSignature(orderId, payment.id),
        })
        .expect(200);

      const afterCapture = await campaignState();
      const providedAfterCapture = await providedFor(kitId);

      const eventId = `evt_TEST_refund_${payment.id}`;
      const refundBody = JSON.stringify({
        event: 'refund.processed',
        payload: {
          refund: {
            entity: {
              id: `rfnd_DASHBOARD_${payment.id.slice(-6)}`,
              payment_id: payment.id,
              amount,
              status: 'processed',
            },
          },
        },
      });

      // Still 200: the event is ours to store, and making Razorpay retry it
      // forever would not help.
      await request(server)
        .post(`${PREFIX}/payments/razorpay/webhook`)
        .set('x-razorpay-signature', webhookSignature(refundBody))
        .set('x-razorpay-event-id', eventId)
        .set('Content-Type', 'application/json')
        .send(refundBody)
        .expect(200);

      // Nothing moved. The donation is still a successful donation, because as
      // far as this platform is concerned it is one.
      const detail = await request(server).get(`${PREFIX}/donations/${reference}`);
      expect((detail.body as Envelope<{ status: string }>).data!.status).toBe('successful');
      expect(await campaignState()).toEqual(afterCapture);
      expect(await providedFor(kitId)).toBe(providedAfterCapture);

      // And it is one query away from Finance rather than buried among every
      // other event Razorpay sends that we do not act on.
      const database = app.get<{ db: { execute(q: unknown): Promise<unknown> } }>(DATABASE);
      const flagged = (await database.db.execute(
        sql`SELECT processing_status FROM payment_webhooks WHERE provider_event_id = ${eventId}`,
      )) as { rows?: { processing_status: string }[] };
      expect(flagged.rows?.[0]?.processing_status).toBe('needs_review');
    });
  });

  // =========================================================================
  describe('receipts', () => {
    it('issues one receipt per donation, reachable by its reference', async () => {
      const { body } = await startDonation({
        campaignSlug: 'school-kits-jharkhand',
        items: [{ campaignProductId: bookId, quantity: 1 }],
        customAmount: 10_000,
        donor: DONOR,
      });

      const orderId = body.data!.razorpayOrderId as string;
      const reference = body.data!.reference as string;
      const payment = razorpay.__paymentForOrder(orderId);

      await request(server)
        .post(`${PREFIX}/donations/${body.data!.donationId as string}/verify-payment`)
        .send({
          razorpayOrderId: orderId,
          razorpayPaymentId: payment.id,
          razorpaySignature: checkoutSignature(orderId, payment.id),
        })
        .expect(200);

      const receipt = await request(server).get(`${PREFIX}/donations/${reference}/receipt`);
      expect(receipt.status).toBe(200);

      const data = (
        receipt.body as Envelope<{
          receiptNumber: string;
          amount: number;
          lineItems: { itemName: string; unitPrice: number }[];
        }>
      ).data!;

      expect(data.receiptNumber).toMatch(/^SFL-\d{4}-\d{6}$/);
      expect(data.amount).toBe(body.data!.amount);
      // The line items are the SNAPSHOT, stored on the receipt itself.
      expect(data.lineItems.length).toBe(2);
      expect(data.lineItems.some((line) => line.itemName === 'Additional donation')).toBe(true);
    });

    /*
      "Download receipt" on the donation's page. Reached through the same
      public link as the receipt above, so it follows the same rule: no payment
      identifier (owner, 2026-11-19). The emailed copy keeps it.
    */
    describe('as a PDF', () => {
      /** Every drawn string in the PDF, as the hex pdf-lib writes it, upper-case. */
      const drawnText = (pdf: Buffer) => {
        const raw = pdf.toString('latin1');
        let text = '';
        for (const match of raw.matchAll(/stream\r?\n/g)) {
          const start = match.index + match[0].length;
          try {
            text += inflateSync(pdf.subarray(start, raw.indexOf('endstream', start))).toString(
              'latin1',
            );
          } catch {
            // Not a compressed content stream (an image, say).
          }
        }
        return text.toUpperCase();
      };
      const hex = (value: string) => Buffer.from(value, 'latin1').toString('hex').toUpperCase();
      const binary = (res: NodeJS.ReadableStream, done: (error: null, body: Buffer) => void) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => done(null, Buffer.concat(chunks)));
      };

      it('downloads the receipt, with its number and without the payment id', async () => {
        const { body } = await startDonation({
          campaignSlug: 'school-kits-jharkhand',
          items: [{ campaignProductId: bookId, quantity: 1 }],
          customAmount: 10_000,
          donor: DONOR,
        });
        const orderId = body.data!.razorpayOrderId as string;
        const reference = body.data!.reference as string;
        const payment = razorpay.__paymentForOrder(orderId);
        await request(server)
          .post(`${PREFIX}/donations/${body.data!.donationId as string}/verify-payment`)
          .send({
            razorpayOrderId: orderId,
            razorpayPaymentId: payment.id,
            razorpaySignature: checkoutSignature(orderId, payment.id),
          })
          .expect(200);
        const { receiptNumber } = (
          (await request(server).get(`${PREFIX}/donations/${reference}/receipt`)).body as Envelope<{
            receiptNumber: string;
          }>
        ).data!;

        const response = await request(server)
          .get(`${PREFIX}/donations/${reference}/receipt/pdf`)
          .buffer(true)
          .parse(binary);

        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toBe('application/pdf');
        expect(response.headers['content-disposition']).toBe(
          `attachment; filename="Donation-receipt-${receiptNumber}.pdf"`,
        );
        expect(response.headers['cache-control']).toBe('no-store');
        const pdf = response.body as Buffer;
        expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');

        const text = drawnText(pdf);
        expect(text).toContain(hex(receiptNumber));
        expect(text).toContain(hex(reference));
        expect(text).not.toContain(hex(payment.id));
        expect(pdf.toString('latin1')).not.toContain(payment.id);
        // Nor the donor's email or phone, not even masked.
        expect(text).not.toContain(hex('@example.test'));
        expect(text).not.toContain(hex(DONOR.phone.slice(-4)));
        expect(text).not.toContain(hex('Email'));
      });

      /**
       * The Indian receipt standard (owner, 2026-11-23): the receipt freezes
       * the organisation, the donor's address and MASKED PAN, and the mode of
       * payment at issue — and the public copy shows none of the donor's.
       */
      describe('what the receipt freezes at issue', () => {
        const STANDARD_DONOR = {
          name: 'Receipt Standard',
          email: 'receipt-standard@example.test',
          phone: '9811100091',
        };
        const TAMPERED_DONOR = {
          name: 'Receipt Tampered',
          email: 'receipt-tampered@example.test',
          phone: '9811100092',
        };
        const hexMasked = (value: string) =>
          Buffer.from(value.replace(/•/g, '\x95'), 'latin1').toString('hex').toUpperCase();

        const db = () =>
          app.get<{
            db: { execute(q: unknown): Promise<{ rows: Record<string, unknown>[] }> };
          }>(DATABASE).db;

        /** Starts a donation, gives its donor `profile`, then pays it. */
        async function paidWith(donor: typeof STANDARD_DONOR, profile: ReturnType<typeof sql>) {
          const { body } = await startDonation({
            campaignSlug: 'school-kits-jharkhand',
            items: [{ campaignProductId: bookId, quantity: 1 }],
            donor,
          });
          await db().execute(sql`UPDATE donors SET ${profile} WHERE email = ${donor.email}`);
          const orderId = body.data!.razorpayOrderId as string;
          const donationId = body.data!.donationId as string;
          const payment = razorpay.__paymentForOrder(orderId);
          await request(server)
            .post(`${PREFIX}/donations/${donationId}/verify-payment`)
            .send({
              razorpayOrderId: orderId,
              razorpayPaymentId: payment.id,
              razorpaySignature: checkoutSignature(orderId, payment.id),
            })
            .expect(200);
          return { donationId, reference: body.data!.reference as string };
        }

        async function receiptRow(donationId: string) {
          const { rows } = await db().execute(
            sql`SELECT r.*, row_to_json(r)::text AS whole FROM receipts r WHERE donation_id = ${donationId}::uuid`,
          );
          return rows[0]!;
        }

        let standard: { donationId: string; reference: string };

        beforeAll(async () => {
          const pan = app.get(FieldEncryptionService).encrypt('ABCDE1234F', TAX_ID_CONTEXT);
          standard = await paidWith(
            STANDARD_DONOR,
            sql`tax_id_type = 'pan', tax_id_number = ${pan},
                address_line1 = '14 Lake Road', city = 'Pune', postal_code = '411001', state = 'Maharashtra'`,
          );
        });

        it('stores the donor’s PAN masked — never in full — with the address and the mode of payment', async () => {
          const row = await receiptRow(standard.donationId);

          expect(row.donor_pan_masked).toBe('ABCDE••••F');
          expect(row.donor_address).toBe('14 Lake Road, Pune 411001, Maharashtra');
          expect(row.donor_phone_masked).toBe('•••••• 0091');
          // The fake Razorpay pays by UPI.
          expect(row.payment_mode).toBe('UPI');
          expect(row.organisation_snapshot).toMatchObject({ name: expect.any(String) });
          // The full PAN is nowhere on the receipt row.
          expect(row.whole).not.toContain('ABCDE1234F');
          expect(row.whole).not.toContain('1234');
        });

        it('refuses a full PAN on a receipt, in the database itself', async () => {
          await expect(
            db().execute(
              sql`UPDATE receipts SET donor_pan_masked = 'ABCDE1234F' WHERE donation_id = ${standard.donationId}::uuid`,
            ),
          ).rejects.toThrow(/receipts_donor_pan_masked_no_digits/);
        });

        it('still captures — without a PAN — when the stored PAN cannot be read', async () => {
          const tampered = await paidWith(
            TAMPERED_DONOR,
            sql`tax_id_type = 'pan', tax_id_number = 'enc:v1:AAAA:BBBB:CCCC'`,
          );
          const row = await receiptRow(tampered.donationId);

          expect(row.receipt_number).toMatch(/^SFL-\d{4}-\d{6}$/);
          expect(row.donor_pan_masked).toBeNull();
        });

        it('keeps the donor’s address and PAN off the public receipt and its PDF', async () => {
          const json = await request(server).get(
            `${PREFIX}/donations/${standard.reference}/receipt`,
          );
          const receipt = (json.body as Envelope<Record<string, unknown>>).data!;
          expect(receipt.paymentMode).toBe('UPI');
          for (const key of [
            'donorAddress',
            'donorPanMasked',
            'donorPhoneMasked',
            'organisationSnapshot',
          ]) {
            expect(receipt).not.toHaveProperty(key);
          }
          expect(JSON.stringify(json.body)).not.toContain('ABCDE');

          const response = await request(server)
            .get(`${PREFIX}/donations/${standard.reference}/receipt/pdf`)
            .buffer(true)
            .parse(binary);
          const text = drawnText(response.body as Buffer);
          expect(text).toContain(hex('UPI'));
          expect(text).not.toContain(hexMasked('ABCDE••••F'));
          expect(text).not.toContain(hex('14 Lake Road'));
        });

        it('draws a receipt from before the snapshots from the live settings, as before', async () => {
          await db().execute(
            sql`UPDATE receipts
                   SET organisation_snapshot = NULL, donor_address = NULL, donor_phone_masked = NULL,
                       donor_pan_masked = NULL, payment_mode = NULL
                 WHERE donation_id = ${standard.donationId}::uuid`,
          );

          const response = await request(server)
            .get(`${PREFIX}/donations/${standard.reference}/receipt/pdf`)
            .buffer(true)
            .parse(binary);

          expect(response.status).toBe(200);
          expect(drawnText(response.body as Buffer)).toContain(hex('Online · Razorpay'));
        });
      });

      it('answers 404, in the usual envelope, for a donation with no receipt', async () => {
        const { body } = await startDonation({
          campaignSlug: 'school-kits-jharkhand',
          items: [{ campaignProductId: bookId, quantity: 1 }],
          donor: DONOR,
        });

        const unpaid = await request(server).get(
          `${PREFIX}/donations/${body.data!.reference as string}/receipt/pdf`,
        );
        expect(unpaid.status).toBe(404);
        expect(errorCode(unpaid.body as Envelope)).toBe('NOT_FOUND');

        const unknown = await request(server).get(`${PREFIX}/donations/DON-ZZZZZZZZ/receipt/pdf`);
        expect(unknown.status).toBe(404);
      });
    });

    /**
     * What "gapless" actually means, tested precisely.
     *
     * ══════════════════════════════════════════════════════════════════════
     * It does NOT mean the table always reads 1..n. A number is consumed when a
     * receipt COMMITS, and a committed receipt is never deleted by the
     * application — there is no delete path. This suite's teardown removes its
     * own rows, which no operator could do, and the counter correctly does not
     * wind back afterwards.
     *
     * What the guarantee means is that a number is never SKIPPED by a failed
     * transaction and never issued TWICE. So this issues two receipts in a row
     * and asserts they are consecutive, which is the property a sequence would
     * have broken.
     * ══════════════════════════════════════════════════════════════════════
     */
    it('issues consecutive numbers, with no gap between them', async () => {
      const issue = async () => {
        const { body } = await startDonation({
          campaignSlug: 'school-kits-jharkhand',
          items: [{ campaignProductId: bookId, quantity: 1 }],
          donor: DONOR,
        });
        const orderId = body.data!.razorpayOrderId as string;
        const payment = razorpay.__paymentForOrder(orderId);
        const verified = await request(server)
          .post(`${PREFIX}/donations/${body.data!.donationId as string}/verify-payment`)
          .send({
            razorpayOrderId: orderId,
            razorpayPaymentId: payment.id,
            razorpaySignature: checkoutSignature(orderId, payment.id),
          })
          .expect(200);
        return (verified.body as Envelope<{ receiptNumber: string }>).data!.receiptNumber;
      };

      const first = await issue();
      const second = await issue();

      const parse = (value: string) => {
        const [, year, sequence] = /^SFL-(\d{4})-(\d{6})$/.exec(value)!;
        return { year: Number(year), sequence: Number(sequence) };
      };

      const a = parse(first);
      const b = parse(second);

      expect(b.year).toBe(a.year);
      expect(b.sequence).toBe(a.sequence + 1);
    });

    /**
     * The same guarantee under simultaneous captures (2026-11-27): six
     * donations paid at the same moment take six DIFFERENT numbers, and the
     * receipt book skips none. Spec files run in parallel and may issue
     * receipts in the same instant, so "skips none" is asserted as it is
     * meant — every number from the lowest to the highest exists, whoever it
     * was issued to — not as "these six are adjacent".
     */
    it('gives captures at the same moment distinct numbers, skipping none', async () => {
      // Requests fired together need one listening socket: supertest binds an
      // unbound server afresh per request, and racing binds reset connections.
      const http = app.getHttpServer() as import('node:http').Server;
      if (!http.listening) await new Promise<void>((resolve) => http.listen(0, resolve));

      const started = await Promise.all(
        Array.from({ length: 6 }, () =>
          startDonation({
            campaignSlug: 'school-kits-jharkhand',
            items: [{ campaignProductId: bookId, quantity: 1 }],
            donor: DONOR,
          }),
        ),
      );
      const verified = await Promise.all(
        started.map(({ body }) => {
          const orderId = body.data!.razorpayOrderId as string;
          const payment = razorpay.__paymentForOrder(orderId);
          return request(server)
            .post(`${PREFIX}/donations/${body.data!.donationId as string}/verify-payment`)
            .send({
              razorpayOrderId: orderId,
              razorpayPaymentId: payment.id,
              razorpaySignature: checkoutSignature(orderId, payment.id),
            });
        }),
      );
      expect(verified.map((response) => response.status)).toEqual([200, 200, 200, 200, 200, 200]);

      const numbers = verified.map(
        (response) => (response.body as Envelope<{ receiptNumber: string }>).data!.receiptNumber,
      );
      expect(new Set(numbers).size).toBe(6);

      const parsed = numbers.map((value) => {
        const [, year, sequence] = /^SFL-(\d{4})-(\d{6})$/.exec(value)!;
        return { year, sequence: Number(sequence) };
      });
      const year = parsed[0]!.year;
      expect(parsed.every((entry) => entry.year === year)).toBe(true);

      const sequences = parsed.map((entry) => entry.sequence);
      const lowest = Math.min(...sequences);
      const highest = Math.max(...sequences);
      const range = Array.from(
        { length: highest - lowest + 1 },
        (_, index) => `SFL-${year}-${String(lowest + index).padStart(6, '0')}`,
      );
      const database = app.get<{
        db: { execute(q: unknown): Promise<{ rows: Record<string, unknown>[] }> };
      }>(DATABASE);
      const issued = await database.db.execute(sql`
        SELECT count(DISTINCT receipt_number)::int AS n
          FROM receipts
         WHERE receipt_number IN (${sql.join(
           range.map((number) => sql`${number}`),
           sql`, `,
         )})
      `);
      expect(Number(issued.rows[0]!.n)).toBe(range.length);
    });

    it('never issues the same number twice', async () => {
      const database = app.get<{
        db: { execute(q: unknown): Promise<{ rows: Record<string, string>[] }> };
      }>(DATABASE);
      const result = await database.db.execute(sql`
        SELECT financial_year, sequence, count(*)::int AS n
          FROM receipts
      GROUP BY financial_year, sequence
        HAVING count(*) > 1
      `);

      // The unique index would refuse a repeat anyway. This asserts the index
      // is doing its job rather than assuming it.
      expect(result.rows).toEqual([]);
    });

    it('binds exactly one receipt to each donation', async () => {
      const database = app.get<{
        db: { execute(q: unknown): Promise<{ rows: Record<string, string>[] }> };
      }>(DATABASE);
      const result = await database.db.execute(sql`
        SELECT donation_id FROM receipts GROUP BY donation_id HAVING count(*) > 1
      `);
      expect(result.rows).toEqual([]);
    });
  });

  /**
   * 80G claims (owner, 2026-11-27): a PAN and address given at checkout, or
   * added after paying from the donation's page.
   *
   * `offers80G` is SPIED rather than written into Settings: spec files run in
   * parallel against one database, and others assert what the registration
   * settings hold.
   */
  describe('claiming 80G', () => {
    const PAN = 'PQRST7391K';
    const CLAIM = {
      pan: 'pqrst7391k',
      addressLine1: '7 Station Road',
      city: 'Motihari',
      state: 'Bihar',
      postalCode: '845401',
    };
    const claimDonor = (key: string, phone: string) => ({
      name: `Claim Donor ${key}`,
      email: `claim-${key}@example.test`,
      phone,
    });

    let offers: ReturnType<typeof vi.spyOn>;

    const db = () =>
      app.get<{
        db: { execute(q: unknown): Promise<{ rows: Record<string, unknown>[] }> };
      }>(DATABASE).db;
    const encryption = () => app.get(FieldEncryptionService);

    async function donationRow(donationId: string) {
      const { rows } = await db().execute(
        sql`SELECT d.*, row_to_json(d)::text AS whole FROM donations d WHERE id = ${donationId}::uuid`,
      );
      return rows[0]!;
    }

    async function donorRow(email: string) {
      const { rows } = await db().execute(
        sql`SELECT d.*, row_to_json(d)::text AS whole FROM donors d WHERE lower(email) = ${email.toLowerCase()}`,
      );
      return rows[0];
    }

    async function donationsFor(email: string) {
      const { rows } = await db().execute(
        sql`SELECT count(*)::int AS n FROM donations WHERE donor_id IN (SELECT id FROM donors WHERE lower(email) = ${email.toLowerCase()})`,
      );
      return Number(rows[0]!.n);
    }

    function bodyFor(donor: ReturnType<typeof claimDonor>, taxClaim?: Record<string, unknown>) {
      return {
        campaignSlug: 'school-kits-jharkhand',
        items: [{ campaignProductId: bookId, quantity: 1 }],
        donor,
        ...(taxClaim ? { taxClaim } : {}),
      };
    }

    /** Start and pay a donation; returns its id and reference. */
    async function paid(
      body: Record<string, unknown>,
      beforePaying?: (id: string) => Promise<void>,
    ) {
      const { status, body: started } = await startDonation(body);
      expect(status).toBe(201);
      const orderId = started.data!.razorpayOrderId as string;
      const donationId = started.data!.donationId as string;
      await beforePaying?.(donationId);
      const payment = razorpay.__paymentForOrder(orderId);
      await request(server)
        .post(`${PREFIX}/donations/${donationId}/verify-payment`)
        .send({
          razorpayOrderId: orderId,
          razorpayPaymentId: payment.id,
          razorpaySignature: checkoutSignature(orderId, payment.id),
        })
        .expect(200);
      return { donationId, reference: started.data!.reference as string };
    }

    async function receiptFor(donationId: string) {
      const { rows } = await db().execute(
        sql`SELECT r.*, row_to_json(r)::text AS whole FROM receipts r WHERE donation_id = ${donationId}::uuid`,
      );
      return rows[0]!;
    }

    const addDetails = (reference: string, body: Record<string, unknown>) =>
      request(server).post(`${PREFIX}/donations/${reference}/tax-details`).send(body);

    const statusOf = async (reference: string) =>
      (
        (await request(server).get(`${PREFIX}/donations/${reference}`)).body as Envelope<{
          taxDetails: { recorded: boolean; canAdd: boolean; deadline: string } | null;
        }>
      ).data!.taxDetails;

    beforeAll(() => {
      offers = vi.spyOn(app.get(DonationTaxClaimsService), 'offers80G').mockResolvedValue(true);
    });

    afterAll(() => {
      offers.mockRestore();
    });

    describe('at checkout', () => {
      it('stores the claim on the donation, encrypted under its own context — never on the donor', async () => {
        const donor = claimDonor('checkout', '9811102001');
        const { status, body } = await startDonation(bodyFor(donor, CLAIM));
        expect(status).toBe(201);

        // Never echoed back.
        const echoed = JSON.stringify(body);
        expect(echoed).not.toContain(PAN);
        expect(echoed).not.toContain('Station Road');
        expect(echoed).not.toContain('845401');

        const row = await donationRow(body.data!.donationId as string);
        expect(row.tax_id_captured).toBe(true);
        expect(row.tax_details_source).toBe('checkout');
        expect(row.tax_name).toBe(donor.name);
        expect(row.tax_address_line1).toBe('7 Station Road');
        expect(row.tax_state).toBe('Bihar');
        expect(String(row.tax_id_number)).toMatch(/^enc:v1:/);
        expect(row.whole).not.toContain(PAN);
        expect(encryption().decrypt(String(row.tax_id_number), DONATION_TAX_ID_CONTEXT)).toBe(PAN);
        // Bound to the donation column: it does not decrypt as a donor's PAN.
        expect(() => encryption().decrypt(String(row.tax_id_number), TAX_ID_CONTEXT)).toThrow();

        const profile = await donorRow(donor.email);
        expect(profile!.tax_id_number).toBeNull();
        expect(profile!.address_line1).toBeNull();
      });

      it('leaves an existing donor exactly as they were, and answers alike for a PAN another donor holds', async () => {
        const owner = claimDonor('owner', '9811102002');
        await startDonation(bodyFor(owner));
        const profilePan = encryption().encrypt(PAN, TAX_ID_CONTEXT);
        const hash = createHash('sha256').update(PAN).digest('hex');
        await db().execute(
          sql`UPDATE donors SET tax_id_type = 'pan', tax_id_number = ${profilePan}, tax_id_hash = ${hash}
               WHERE lower(email) = ${owner.email}`,
        );
        const before = await donorRow(owner.email);

        // Somebody else, claiming with the PAN on the owner's profile: no 409,
        // so checkout cannot be used to ask whether a PAN is on file.
        const other = await startDonation(bodyFor(claimDonor('other', '9811102003'), CLAIM));
        expect(other.status).toBe(201);

        // The owner's email, a different name, a claim: attached, not changed.
        const attached = await startDonation(
          bodyFor({ ...owner, name: 'Not The Owner' }, { ...CLAIM, addressLine1: '1 Elsewhere' }),
        );
        expect(attached.status).toBe(201);
        expect((await donorRow(owner.email))!.whole).toBe(before!.whole);
      });

      it('keeps the PAN out of the idempotency record, and a key cannot be reused for another PAN', async () => {
        const donor = claimDonor('idem', '9811102004');
        const key = randomUUID();
        const first = await request(server)
          .post(`${PREFIX}/donations`)
          .set('Idempotency-Key', key)
          .send(bodyFor(donor, CLAIM));
        expect(first.status).toBe(201);

        const stored = await app
          .get(RedisService)
          .getClient()
          .get(`idem:donation:v2:${createHash('sha256').update(key).digest('hex')}`);
        expect(stored).toBeTruthy();
        expect(stored).not.toContain(PAN);
        expect(stored).not.toContain('Station Road');
        // The fingerprint is keyed: not the plain SHA-256 of the body.
        const plain = createHash('sha256')
          .update(JSON.stringify(bodyFor(donor, { ...CLAIM, pan: PAN })))
          .digest('hex');
        expect(stored).not.toContain(plain);

        const again = await request(server)
          .post(`${PREFIX}/donations`)
          .set('Idempotency-Key', key)
          .send(bodyFor(donor, { ...CLAIM, pan: 'PQRST7392K' }));
        expect(again.status).toBe(422);
      });

      it('refuses a claim the foundation cannot accept, creating nothing', async () => {
        const donor = claimDonor('not-offered', '9811102005');
        offers.mockResolvedValueOnce(false);
        const { status, body } = await startDonation(bodyFor(donor, CLAIM));
        expect(status).toBe(422);
        expect(body.error?.details?.[0]).toMatchObject({ field: 'taxClaim', code: 'not_offered' });
        expect(await donationsFor(donor.email)).toBe(0);
      });

      it.each([
        ['pan', { pan: 'ABCDE12345' }, 'taxClaim.pan'],
        ['PIN', { postalCode: '012345' }, 'taxClaim.postalCode'],
        ['state', { state: 'Atlantis' }, 'taxClaim.state'],
        ['address', { addressLine1: '' }, 'taxClaim.addressLine1'],
      ])('refuses a malformed %s on its own field', async (_label, patch, field) => {
        const { status, body } = await startDonation(
          bodyFor(claimDonor('malformed', '9811102006'), { ...CLAIM, ...patch }),
        );
        expect(status).toBe(422);
        expect(body.error?.details?.map((detail) => detail.field)).toContain(field);
      });

      it('refuses anything else riding along with the claim', async () => {
        const { status } = await startDonation(
          bodyFor(claimDonor('extra', '9811102007'), { ...CLAIM, aadhaar: '123412341234' }),
        );
        expect(status).toBe(422);
      });

      it('refuses the claim — and the donation — on a server with no encryption key', async () => {
        const donor = claimDonor('no-key', '9811102008');
        const noKey = vi.spyOn(encryption(), 'isConfigured', 'get').mockReturnValue(false);
        try {
          const { status } = await startDonation(bodyFor(donor, CLAIM));
          expect(status).toBe(503);
        } finally {
          noKey.mockRestore();
        }
        expect(await donationsFor(donor.email)).toBe(0);
      });
    });

    describe('on the receipt', () => {
      it('prints the claim’s PAN and address, not the profile’s', async () => {
        const donor = claimDonor('receipt', '9811102010');
        await startDonation(bodyFor(donor));
        const profilePan = encryption().encrypt('LMNOP2468Q', TAX_ID_CONTEXT);
        await db().execute(
          sql`UPDATE donors SET tax_id_type = 'pan', tax_id_number = ${profilePan},
                 address_line1 = 'Old Address', city = 'Patna', postal_code = '800001', state = 'Bihar'
               WHERE lower(email) = ${donor.email}`,
        );

        const { donationId } = await paid(bodyFor(donor, CLAIM));
        const receipt = await receiptFor(donationId);
        expect(receipt.donor_pan_masked).toBe('PQRST••••K');
        expect(receipt.donor_address).toBe('7 Station Road, Motihari 845401, Bihar');
        expect(receipt.whole).not.toContain(PAN);
      });

      it('captures without a PAN when the claim’s cannot be read — never the profile’s instead', async () => {
        const donor = claimDonor('unreadable', '9811102011');
        await startDonation(bodyFor(donor));
        const profilePan = encryption().encrypt('LMNOP2468Q', TAX_ID_CONTEXT);
        await db().execute(
          sql`UPDATE donors SET tax_id_type = 'pan', tax_id_number = ${profilePan} WHERE lower(email) = ${donor.email}`,
        );

        const { donationId } = await paid(bodyFor(donor, CLAIM), (id) =>
          db()
            .execute(
              sql`UPDATE donations SET tax_id_number = 'enc:v1:AAAA:BBBB:CCCC' WHERE id = ${id}::uuid`,
            )
            .then(() => undefined),
        );
        const receipt = await receiptFor(donationId);
        expect(receipt.receipt_number).toMatch(/^SFL-\d{4}-\d{6}$/);
        expect(receipt.donor_pan_masked).toBeNull();
      });
    });

    describe('on the donation’s page', () => {
      it('says whether a PAN is recorded or can be added, and nothing more', async () => {
        const without = await paid(bodyFor(claimDonor('status-none', '9811102020')));
        const status = await statusOf(without.reference);
        expect(status).toMatchObject({ recorded: false, canAdd: true });
        expect(Date.parse(status!.deadline)).toBeGreaterThan(Date.now());

        const withClaim = await paid(bodyFor(claimDonor('status-claim', '9811102021'), CLAIM));
        expect(await statusOf(withClaim.reference)).toMatchObject({
          recorded: true,
          canAdd: false,
        });
        const page = await request(server).get(`${PREFIX}/donations/${withClaim.reference}`);
        expect(JSON.stringify(page.body)).not.toMatch(/PQRST|Station Road|845401|enc:v1/);

        offers.mockResolvedValueOnce(false);
        expect(await statusOf(without.reference)).toMatchObject({ canAdd: false });

        const pending = await startDonation(bodyFor(claimDonor('status-pending', '9811102022')));
        expect(await statusOf(pending.body.data!.reference as string)).toBeNull();
      });

      it('does not offer it when the receipt already printed the profile’s PAN', async () => {
        const donor = claimDonor('status-profile', '9811102023');
        await startDonation(bodyFor(donor));
        const profilePan = encryption().encrypt('LMNOP2468Q', TAX_ID_CONTEXT);
        await db().execute(
          sql`UPDATE donors SET tax_id_type = 'pan', tax_id_number = ${profilePan} WHERE lower(email) = ${donor.email}`,
        );
        const { reference } = await paid(bodyFor(donor));
        expect(await statusOf(reference)).toMatchObject({ recorded: false, canAdd: false });

        const response = await addDetails(reference, { email: donor.email, claim: CLAIM });
        expect(response.status).toBe(409);
        expect((response.body as Envelope).error?.details?.[0]?.code).toBe('on_receipt');
      });
    });

    describe('after paying', () => {
      it('records it once, from the donation’s email, without touching the receipt or the donor', async () => {
        const donor = claimDonor('after', '9811102030');
        const { donationId, reference } = await paid(bodyFor(donor));
        const receiptBefore = (await receiptFor(donationId)).whole;
        const donorBefore = (await donorRow(donor.email))!.whole;

        const response = await addDetails(reference, {
          email: `  ${donor.email.toUpperCase()} `,
          claim: CLAIM,
        });
        expect(response.status).toBe(200);
        expect((response.body as Envelope<{ recorded: boolean }>).data).toEqual({
          recorded: true,
        });

        const row = await donationRow(donationId);
        expect(row.tax_details_source).toBe('after_payment');
        expect(row.tax_id_captured).toBe(true);
        expect(row.tax_name).toBe((await receiptFor(donationId)).donor_name);
        expect(encryption().decrypt(String(row.tax_id_number), DONATION_TAX_ID_CONTEXT)).toBe(PAN);

        // The receipt stays as issued; the account is not touched.
        expect((await receiptFor(donationId)).whole).toBe(receiptBefore);
        expect((await donorRow(donor.email))!.whole).toBe(donorBefore);

        const { rows } = await db().execute(
          sql`SELECT coalesce(new_values::text, '') AS v FROM audit_logs
               WHERE entity_id = ${donationId}::uuid AND action = 'donation.tax_details_added'`,
        );
        expect(rows).toHaveLength(1);
        expect(String(rows[0]!.v)).not.toMatch(/PQRST|Station Road|845401/);

        const again = await addDetails(reference, { email: donor.email, claim: CLAIM });
        expect(again.status).toBe(409);
        expect((again.body as Envelope).error?.details?.[0]?.code).toBe('already_recorded');
        expect(await statusOf(reference)).toMatchObject({ recorded: true, canAdd: false });
      });

      it('gives one success to two submissions racing', async () => {
        const donor = claimDonor('race', '9811102031');
        const { reference } = await paid(bodyFor(donor));
        const results = await Promise.all([
          addDetails(reference, { email: donor.email, claim: CLAIM }),
          addDetails(reference, { email: donor.email, claim: { ...CLAIM, pan: 'PQRST7392K' } }),
        ]);
        expect(results.map((result) => result.status).sort()).toEqual([200, 409]);
      });

      it('refuses the wrong email, and locks the donation after five', async () => {
        const donor = claimDonor('wrong-email', '9811102032');
        const { donationId, reference } = await paid(bodyFor(donor));

        for (let attempt = 0; attempt < 5; attempt += 1) {
          const wrong = await addDetails(reference, {
            email: 'someone-else@example.test',
            claim: CLAIM,
          });
          expect(wrong.status).toBe(422);
          expect((wrong.body as Envelope).error?.details?.[0]?.field).toBe('email');
        }
        // Locked for the day, even with the right email.
        const locked = await addDetails(reference, { email: donor.email, claim: CLAIM });
        expect(locked.status).toBe(429);
        expect((await donationRow(donationId)).tax_id_number).toBeNull();
      });

      it('refuses an unknown or malformed reference', async () => {
        expect((await addDetails('DON-ZZZZZZZZ', { email: 'a@b.test', claim: CLAIM })).status).toBe(
          404,
        );
        expect(
          (await addDetails('not a reference', { email: 'a@b.test', claim: CLAIM })).status,
        ).toBe(422);
      });

      it('refuses a donation that has not been paid', async () => {
        const donor = claimDonor('unpaid', '9811102033');
        const started = await startDonation(bodyFor(donor));
        const response = await addDetails(started.body.data!.reference as string, {
          email: donor.email,
          claim: CLAIM,
        });
        expect(response.status).toBe(409);
        expect((response.body as Envelope).error?.details?.[0]?.code).toBe('not_paid');
      });

      it('refuses once the Form 10BD deadline has passed', async () => {
        const donor = claimDonor('closed', '9811102034');
        const { donationId, reference } = await paid(bodyFor(donor));
        await db().execute(
          sql`UPDATE receipts SET financial_year = 2024 WHERE donation_id = ${donationId}::uuid`,
        );
        const response = await addDetails(reference, { email: donor.email, claim: CLAIM });
        expect(response.status).toBe(409);
        expect((response.body as Envelope).error?.details?.[0]?.code).toBe('closed');
        expect(await statusOf(reference)).toMatchObject({ canAdd: false });
      });

      it('refuses when the foundation cannot accept a claim for that year', async () => {
        const donor = claimDonor('lapsed', '9811102035');
        const { reference } = await paid(bodyFor(donor));
        offers.mockResolvedValueOnce(false);
        const response = await addDetails(reference, { email: donor.email, claim: CLAIM });
        expect(response.status).toBe(409);
        expect((response.body as Envelope).error?.details?.[0]?.code).toBe('not_offered');
      });

      it('refuses malformed details on their own field', async () => {
        const donor = claimDonor('after-malformed', '9811102036');
        const { reference } = await paid(bodyFor(donor));
        const response = await addDetails(reference, {
          email: donor.email,
          claim: { ...CLAIM, postalCode: '12345' },
        });
        expect(response.status).toBe(422);
        expect((response.body as Envelope).error?.details?.map((detail) => detail.field)).toContain(
          'claim.postalCode',
        );
      });

      it('refuses on a server with no encryption key, writing nothing', async () => {
        const donor = claimDonor('after-no-key', '9811102037');
        const { donationId, reference } = await paid(bodyFor(donor));
        const noKey = vi.spyOn(encryption(), 'isConfigured', 'get').mockReturnValue(false);
        try {
          const response = await addDetails(reference, { email: donor.email, claim: CLAIM });
          expect(response.status).toBe(503);
        } finally {
          noKey.mockRestore();
        }
        expect((await donationRow(donationId)).tax_id_number).toBeNull();
      });
    });
  });
});
