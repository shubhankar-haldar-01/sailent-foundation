import { createHash, createHmac, randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { DATABASE } from '../src/modules/database/database.module.js';
import { PaymentOrderHandlers } from '../src/modules/donations/payment-order-handlers.js';
import { PasswordService } from '../src/modules/auth/password.service.js';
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
 * Events, registration and attendance, end to end.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE SUITE EXISTS FOR ONE TEST, AND THE REST SUPPORT IT.
 *
 * "Capacity 100, 99 registrations, two users register simultaneously. The
 * system must not create 101 registrations."
 *
 * That is not a test you can write against a mock. A mocked database has no
 * row locks, so a broken check-then-write passes every time. So this suite
 * boots the real application against the real Postgres, and the race test
 * fires genuinely concurrent requests from genuinely different sessions.
 *
 * `capacity` is small deliberately — filling three seats from eight requests
 * exercises exactly the same lock as filling the hundredth from two, and it
 * fails loudly if the lock is missing rather than occasionally.
 * ══════════════════════════════════════════════════════════════════════════
 */

interface DonorFixture {
  donorId: string;
  email: string;
  token: string;
}

const STAMP = Date.now().toString(36);

/** The fake Razorpay's webhook secret: deliveries are signed with it, as Razorpay signs them. */
const WEBHOOK_SECRET = 'events_webhook_secret_for_tests';

interface FakePayment {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
  method: string;
  international: boolean;
}

describe('Events (integration)', () => {
  let app: INestApplication;
  let server: Parameters<typeof request>[0];
  let staffToken: string;
  let contentToken: string;
  let otherStaffToken: string;

  /** Events created by this suite, torn down at the end. */
  const createdEvents: string[] = [];
  const createdDonors: string[] = [];

  /*
    What the fake Razorpay knows was paid (2026-11-27): payments by id, and the
    payments made on each order — so the webhook, the browser and
    reconciliation all see the same payment, as they would with the real one.
  */
  const paidById = new Map<string, FakePayment>();
  const paidOnOrder = new Map<string, FakePayment[]>();
  let orderSeq = 0;
  let paymentSeq = 0;

  /** Pay `orderId`: what Razorpay would then report for it. */
  function pay(orderId: string, amount: number, patch: Partial<FakePayment> = {}): FakePayment {
    paymentSeq += 1;
    const payment: FakePayment = {
      id: `pay_EVTT${STAMP}${String(paymentSeq).padStart(4, '0')}`,
      order_id: orderId,
      amount,
      currency: 'INR',
      status: 'captured',
      method: 'upi',
      international: false,
      ...patch,
    };
    paidById.set(payment.id, payment);
    paidOnOrder.set(orderId, [...(paidOnOrder.get(orderId) ?? []), payment]);
    return payment;
  }

  const webhookSignature = (body: string) =>
    createHmac('sha256', WEBHOOK_SECRET).update(body).digest('hex');

  const db = () =>
    app.get<{ db: { execute(q: unknown): Promise<{ rows?: Record<string, unknown>[] }> } }>(
      DATABASE,
    ).db;

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  /** ISO-8601 with an offset, which is what the DTO accepts. */
  const iso = (offsetMs: number) => new Date(Date.now() + offsetMs).toISOString();

  const HOUR = 60 * 60 * 1000;
  const DAY = 24 * HOUR;

  /**
   * A donor with a live session.
   *
   * The `otp_codes` row is written by hand because the stored value is a hash
   * and cannot be read back — that is the only step here that is not production
   * code. `/auth/donor/otp/verify` and everything after it is real.
   */
  async function makeDonor(label: string): Promise<DonorFixture> {
    const email = `${label}-events-${STAMP}@example.test`;
    const phone = `98${Math.floor(10_000_000 + Math.random() * 89_999_999)}`;

    const donor = await db().execute(sql`
      INSERT INTO donors (donor_code, first_name, last_name, email, phone, email_opt_in)
      VALUES (${`DNR-EVT-${label}-${STAMP}`.slice(0, 24)}, ${label}, 'Tester',
              ${email}, ${phone}, true)
      RETURNING id
    `);
    const donorId = donor.rows![0]!.id as string;
    createdDonors.push(donorId);

    const code = '424242';
    await db().execute(sql`
      INSERT INTO otp_codes (identifier, purpose, code_hash, expires_at)
      VALUES (${email.toLowerCase()}, 'donor_login',
              ${createHash('sha256').update(code).digest('hex')},
              now() + interval '10 minutes')
    `);

    const response = await request(server)
      .post(`${PREFIX}/auth/donor/otp/verify`)
      .send({ email, code });

    expect(response.status).toBe(200);
    return {
      donorId,
      email,
      token: (response.body as Envelope<{ accessToken: string }>).data!.accessToken,
    };
  }

  /** Create, publish and open an event in one step, for the tests that need one. */
  async function makeOpenEvent(
    overrides: Record<string, unknown> = {},
  ): Promise<{ id: string; slug: string }> {
    const created = await request(server)
      .post(`${PREFIX}/admin/events`)
      .set(auth(staffToken))
      .send({
        title: `Health camp ${randomUUID().slice(0, 8)}`,
        summary: 'A one-day community health camp.',
        description: 'Screening, medicines and follow-up referrals.',
        startDate: iso(7 * DAY),
        endDate: iso(7 * DAY + 6 * HOUR),
        venueName: 'Ward 12 Community Hall',
        city: 'Pune',
        state: 'Maharashtra',
        ...overrides,
      })
      .expect(201);

    const event = (created.body as Envelope<{ id: string; slug: string }>).data!;
    createdEvents.push(event.id);

    await request(server)
      .patch(`${PREFIX}/admin/events/${event.id}/status`)
      .set(auth(staffToken))
      .send({ status: 'published' })
      .expect(200);

    await request(server)
      .patch(`${PREFIX}/admin/events/${event.id}/lifecycle`)
      .set(auth(staffToken))
      .send({ lifecycle: 'open' })
      .expect(200);

    return event;
  }

  /**
   * An open event the gate may admit to NOW: it starts within the hour. The
   * gate opens two hours before the start and closes at the end of the day
   * the event ends (owner, 2026-11-28; `gateWindow`), so the default event a
   * week away would be refused at the gate.
   */
  const makeGateEvent = (overrides: Record<string, unknown> = {}) =>
    makeOpenEvent({ startDate: iso(HOUR), endDate: iso(6 * HOUR), ...overrides });

  async function seatsHeld(eventId: string): Promise<number> {
    const result = await db().execute(sql`
      SELECT coalesce(sum(attendee_count), 0)::int AS seats
        FROM event_registrations
       WHERE event_id = ${eventId}::uuid
         AND status IN ('registered', 'confirmed', 'attended', 'no_show')
    `);
    return Number(result.rows![0]!.seats);
  }

  beforeAll(async () => {
    const fakeRazorpay = {
      isConfigured: true,
      publicKeyId: 'rzp_test_events',
      async createOrder(input: { amount: number; currency: string; receipt: string }) {
        // A counter, not the clock: two orders in one millisecond would share
        // an id, and order ids are unique (event_payment_orders, 2026-11-27).
        orderSeq += 1;
        return {
          id: `order_EVT_${STAMP}_${orderSeq}`,
          amount: input.amount,
          currency: input.currency,
          status: 'created',
          receipt: input.receipt,
        };
      },
      // Any signature but 'forged' passes: the tests that need a refusal say so.
      verifyCheckoutSignature(input: { signature: string }) {
        return input.signature !== 'forged';
      },
      verifyWebhookSignature(rawBody: Buffer | string, signature: string | undefined) {
        if (!signature) return false;
        return createHmac('sha256', WEBHOOK_SECRET).update(rawBody).digest('hex') === signature;
      },
      async fetchOrderPayments(orderId: string) {
        return paidOnOrder.get(orderId) ?? [];
      },
      async fetchPayment(paymentId: string) {
        // A payment a test made with `pay()`; otherwise the fixed one the
        // older tests were written against.
        const paid = paidById.get(paymentId);
        if (paid) return paid;
        return {
          id: paymentId,
          order_id: 'order_EVT_1',
          amount: 50000,
          currency: 'INR',
          status: 'captured',
          method: 'upi',
          international: false,
        };
      },
    };

    app = await createTestApp({ razorpay: fakeRazorpay as never });
    server = app.getHttpServer();

    const staff = await request(server)
      .post(`${PREFIX}/auth/staff/login`)
      .send({ email: TEST_USERS.superAdmin, password: TEST_PASSWORD, totpCode: devTotpCode() });
    staffToken = (staff.body as Envelope<{ accessToken: string }>).data!.accessToken;

    const content = await request(server)
      .post(`${PREFIX}/auth/staff/login`)
      .send({ email: TEST_USERS.staff, password: TEST_PASSWORD, totpCode: devTotpCode() });
    contentToken = (content.body as Envelope<{ accessToken: string }>).data!.accessToken;

    const otherStaff = await request(server)
      .post(`${PREFIX}/auth/staff/login`)
      .send({ email: TEST_USERS.staff, password: TEST_PASSWORD, totpCode: devTotpCode() });
    otherStaffToken = (otherStaff.body as Envelope<{ accessToken: string }>).data!.accessToken;
  }, 60_000);

  afterAll(async () => {
    // `event_registrations.event_id` is ON DELETE RESTRICT, so the children go
    // first — the same ordering the admin UI has to respect.
    for (const id of createdEvents) {
      // Paid orders first: their event is ON DELETE RESTRICT, like a booking's.
      await db().execute(sql`DELETE FROM event_payment_orders WHERE event_id = ${id}::uuid`);
      await db().execute(sql`DELETE FROM event_registrations WHERE event_id = ${id}::uuid`);
      await db().execute(sql`DELETE FROM impact_updates WHERE event_id = ${id}::uuid`);
      await db().execute(sql`DELETE FROM events WHERE id = ${id}::uuid`);
    }
    for (const id of createdDonors) {
      await db().execute(sql`DELETE FROM donors WHERE id = ${id}::uuid`);
    }

    /*
      A SAFETY NET, by title prefix.

      `createdEvents` only holds ids for creates that returned successfully. A
      create that succeeds and whose response then fails an assertion leaves a
      row nothing tracks — and these rows are PUBLISHED events, so a leftover
      does not sit quietly in a test schema, it appears on `/events`.

      Matched on the eight-hex-character suffix every fixture title carries, so
      this can never reach a real event that happens to start with the same
      words.
    */
    const fixtureTitles = sql`
      title ~ '^(Health camp|Internal planning|Nowhere|Webinar|Default state) [0-9a-f]{8}$'
    `;

    await db().execute(sql`
      DELETE FROM event_payment_orders
       WHERE event_id IN (SELECT id FROM events WHERE ${fixtureTitles})
    `);
    await db().execute(sql`
      DELETE FROM event_registrations
       WHERE event_id IN (SELECT id FROM events WHERE ${fixtureTitles})
    `);
    await db().execute(sql`DELETE FROM events WHERE ${fixtureTitles}`);
    await db().execute(
      sql`DELETE FROM payment_webhooks WHERE provider_event_id LIKE ${`evt_EVTT${STAMP}%`}`,
    );

    await app.close();
  });

  // =========================================================================
  describe('capacity, under concurrency', () => {
    /**
     * THE TEST THIS SUITE IS FOR.
     *
     * Eight donors, three seats, all firing at once. A check-then-write
     * implementation lets several of them read "0 taken" before any of them
     * writes, and admits more than three. The row lock is what makes the count
     * each request reads include every request that came before it.
     */
    it('admits exactly as many people as there are seats, however many ask at once', async () => {
      const event = await makeOpenEvent({ capacity: 3 });

      /*
        THE DONORS ARE CREATED ONE AT A TIME. Only the REGISTRATIONS race.

        Signing eight people in at once is setup, not the thing under test, and
        doing it concurrently put eight simultaneous sign-in requests — each
        with its own inserts and its own pool checkout — on top of the other
        spec files vitest is running in parallel. That produced an intermittent
        `ECONNRESET`, in a different test on each run, which is exactly the kind
        of failure that gets written off as "flaky CI" and hides a real one.

        Sequential setup costs a second and removes the burst entirely. The
        race below is untouched, because that is the race that matters.
      */
      const donors: DonorFixture[] = [];
      for (let index = 0; index < 8; index += 1) {
        donors.push(await makeDonor(`race${index}`));
      }

      const responses = await Promise.all(
        donors.map((donor) =>
          request(server)
            .post(`${PREFIX}/events/${event.id}/register`)
            .set(auth(donor.token))
            .send({}),
        ),
      );

      const created = responses.filter((response) => response.status === 201);
      const refused = responses.filter((response) => response.status === 409);

      expect(created).toHaveLength(3);
      expect(refused).toHaveLength(5);
      // Every refusal is a capacity refusal, not an incidental error.
      for (const response of refused) {
        expect(errorCode(response.body as Envelope)).toBe('CONFLICT');
      }

      // The database, not the responses, is the thing being asserted on.
      expect(await seatsHeld(event.id)).toBe(3);

      const row = await db().execute(sql`
        SELECT registered_count, registration_status FROM events WHERE id = ${event.id}::uuid
      `);
      expect(Number(row.rows![0]!.registered_count)).toBe(3);
      // The server flipped it to `full` itself, from the count it wrote.
      expect(row.rows![0]!.registration_status).toBe('full');
    }, 60_000);

    it('allows booking up to 4 passes per registration, and refuses more than 4', async () => {
      const event = await makeOpenEvent({ capacity: 4 });
      const first = await makeDonor('group1');
      const second = await makeDonor('group2');

      // Attempting to register for more than 4 seats is refused at the API boundary (ValidationException)
      const overMax = await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(first.token))
        .send({ attendeeCount: 5 });

      expect(overMax.status).toBe(422);

      // Registering for 2 seats succeeds with attendee details
      const reg = await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(first.token))
        .send({
          attendeeCount: 2,
          functionName: 'Singing',
          attendees: [{ fullName: 'Shivam Roy' }, { fullName: 'Rahul Kumar' }],
        })
        .expect(201);

      expect(reg.body.data.attendeeCount).toBe(2);
      expect(reg.body.data.functionName).toBe('Singing');
      expect(reg.body.data.attendees).toHaveLength(2);
      expect(reg.body.data.attendees[0].fullName).toBe('Shivam Roy');
      expect(reg.body.data.attendees[1].fullName).toBe('Rahul Kumar');
      expect(await seatsHeld(event.id)).toBe(2);

      // Second donor registers for 2 seats (reaches capacity 4)
      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(second.token))
        .send({ attendeeCount: 2 })
        .expect(201);

      expect(await seatsHeld(event.id)).toBe(4);

      // Event is now full at capacity 4; further registration is refused
      const third = await makeDonor('group3');
      const fullResponse = await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(third.token))
        .send({ attendeeCount: 1 });

      expect(fullResponse.status).toBe(409);
      expect(await seatsHeld(event.id)).toBe(4);
    }, 60_000);

    it('lets a freed seat be taken, and reopens an event that was full', async () => {
      const event = await makeOpenEvent({ capacity: 1 });
      const holder = await makeDonor('holder');
      const waiter = await makeDonor('waiter');

      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(holder.token))
        .send({})
        .expect(201);

      const blocked = await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(waiter.token))
        .send({});
      expect(blocked.status).toBe(409);

      await request(server)
        .delete(`${PREFIX}/events/${event.id}/registration`)
        .set(auth(holder.token))
        .send({ reason: 'Cannot make it' })
        .expect(200);

      const after = await db().execute(sql`
        SELECT registration_status FROM events WHERE id = ${event.id}::uuid
      `);
      expect(after.rows![0]!.registration_status).toBe('open');

      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(waiter.token))
        .send({})
        .expect(201);

      expect(await seatsHeld(event.id)).toBe(1);
    }, 60_000);

    it('does not reopen an event an operator closed by hand', async () => {
      const event = await makeOpenEvent({ capacity: 5 });
      const donor = await makeDonor('closed');

      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({})
        .expect(201);

      await request(server)
        .patch(`${PREFIX}/admin/events/${event.id}/lifecycle`)
        .set(auth(staffToken))
        .send({ lifecycle: 'closed' })
        .expect(200);

      await request(server)
        .delete(`${PREFIX}/events/${event.id}/registration`)
        .set(auth(donor.token))
        .send({})
        .expect(200);

      const after = await db().execute(sql`
        SELECT registration_status FROM events WHERE id = ${event.id}::uuid
      `);
      // A freed seat is not a reason to overrule a human decision.
      expect(after.rows![0]!.registration_status).toBe('closed');
    }, 60_000);
  });

  // =========================================================================
  describe('who may register, and when', () => {
    it('refuses a second registration from the same person', async () => {
      const event = await makeOpenEvent();
      const donor = await makeDonor('dupe');

      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({})
        .expect(201);

      const second = await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({});

      expect(second.status).toBe(409);
      expect(await seatsHeld(event.id)).toBe(1);
    }, 60_000);

    it('lets somebody who cancelled register again, reusing their one row', async () => {
      const event = await makeOpenEvent();
      const donor = await makeDonor('returner');

      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({})
        .expect(201);

      await request(server)
        .delete(`${PREFIX}/events/${event.id}/registration`)
        .set(auth(donor.token))
        .send({})
        .expect(200);

      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({})
        .expect(201);

      // The unique index on (event_id, email) is what makes this one row.
      const rows = await db().execute(sql`
        SELECT count(*)::int AS n FROM event_registrations WHERE event_id = ${event.id}::uuid
      `);
      expect(Number(rows.rows![0]!.n)).toBe(1);
      expect(await seatsHeld(event.id)).toBe(1);
    }, 60_000);

    it('refuses registration after the deadline', async () => {
      /*
        The deadline is set in the FUTURE and then moved, because
        `PATCH :id/lifecycle` refuses to open registration whose deadline has
        already passed — a page with an enabled button and a guaranteed refusal
        reads as a broken site rather than a closed event.

        So the fixture reaches the state the way a real event reaches it: the
        deadline was fine when registration opened, and then it went by.
      */
      const event = await makeOpenEvent({
        startDate: iso(3 * DAY),
        registrationDeadline: iso(DAY),
      });

      await db().execute(sql`
        UPDATE events
           SET registration_deadline = now() - interval '1 hour'
         WHERE id = ${event.id}::uuid
      `);

      const donor = await makeDonor('late');

      const response = await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({});

      expect(response.status).toBe(409);
      expect((response.body as Envelope).error!.message).toMatch(/deadline/i);
    }, 60_000);

    it('refuses registration for a cancelled event', async () => {
      const event = await makeOpenEvent();
      const donor = await makeDonor('cancelledevt');

      await request(server)
        .patch(`${PREFIX}/admin/events/${event.id}/lifecycle`)
        .set(auth(staffToken))
        .send({ lifecycle: 'cancelled', reason: 'Venue withdrawn' })
        .expect(200);

      const response = await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({});

      expect(response.status).toBe(409);
      expect((response.body as Envelope).error!.message).toMatch(/cancelled/i);
    }, 60_000);

    it('is 404, not 409, for an event the public cannot see', async () => {
      const created = await request(server)
        .post(`${PREFIX}/admin/events`)
        .set(auth(staffToken))
        .send({
          title: `Internal planning ${randomUUID().slice(0, 8)}`,
          summary: 'Not for the public.',
          startDate: iso(5 * DAY),
          venueName: 'Head office',
          city: 'Pune',
        })
        .expect(201);
      const event = (created.body as Envelope<{ id: string }>).data!;
      createdEvents.push(event.id);

      const donor = await makeDonor('prober');
      const response = await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({});

      // A draft must not confirm its own existence to somebody guessing ids.
      expect(response.status).toBe(404);
    }, 60_000);

    it('refuses an anonymous request', async () => {
      const event = await makeOpenEvent();
      const response = await request(server).post(`${PREFIX}/events/${event.id}/register`).send({});
      expect(response.status).toBe(401);
    }, 60_000);

    it('refuses a STAFF token, which cannot even verify on a donor route', async () => {
      const event = await makeOpenEvent();
      const response = await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(staffToken))
        .send({});
      /*
        401, NOT 403, AND THAT IS THE STRONGER ANSWER.

        The signing key is derived per audience, so a staff token does not fail
        an authorization check here — it fails signature verification. It is not
        a valid token on this route at all, which is a boundary no future change
        to a permission list can weaken. Same reasoning as `me.spec.ts`.

        It matters here because `actor.id` is a `users.id` on a staff token and
        a `donors.id` on a donor one: a staff token that got through would
        register whichever donor happened to share the id.
      */
      expect(response.status).toBe(401);
    }, 60_000);

    it('refuses an expired registration code, and a code that was already used', async () => {
      const event = await makeOpenEvent();
      const guestEmail = `guest-code-${STAMP}@example.test`;
      const hash = (code: string) => createHash('sha256').update(code).digest('hex');
      const verify = (code: string) =>
        request(server)
          .post(`${PREFIX}/events/${event.id}/otp/verify`)
          .send({ email: guestEmail, code });

      // The right code, a minute too late.
      await db().execute(sql`
        INSERT INTO otp_codes (identifier, purpose, code_hash, expires_at)
        VALUES (${guestEmail}, 'event_registration', ${hash('111111')},
                now() - interval '1 minute')
      `);
      expect((await verify('111111')).status).toBe(401);

      // A good code verifies once; the same code again is refused.
      await db().execute(sql`
        INSERT INTO otp_codes (identifier, purpose, code_hash, expires_at)
        VALUES (${guestEmail}, 'event_registration', ${hash('222222')},
                now() + interval '10 minutes')
      `);
      expect((await verify('222222')).status).toBe(200);
      expect((await verify('222222')).status).toBe(401);
    });

    it('allows public registration without a token and issues an authentic pass code after OTP verification', async () => {
      const event = await makeOpenEvent();
      const guestEmail = `guest-${STAMP}@example.test`;

      // 1. Without OTP verification, registration is refused with 422
      const unverified = await request(server)
        .post(`${PREFIX}/events/${event.id}/public-register`)
        .send({
          fullName: 'Aarav Patel',
          email: guestEmail,
          phone: '9876543210',
          attendeeCount: 1,
        });
      expect(unverified.status).toBe(422);

      // 2. Insert and verify OTP
      const otpCode = '123456';
      await db().execute(sql`
        INSERT INTO otp_codes (identifier, purpose, code_hash, expires_at)
        VALUES (${guestEmail.toLowerCase()}, 'event_registration',
                ${createHash('sha256').update(otpCode).digest('hex')},
                now() + interval '10 minutes')
      `);

      const verifyRes = await request(server).post(`${PREFIX}/events/${event.id}/otp/verify`).send({
        email: guestEmail,
        code: otpCode,
      });
      expect(verifyRes.status).toBe(200);

      // 3. Now registration succeeds
      const response = await request(server)
        .post(`${PREFIX}/events/${event.id}/public-register`)
        .send({
          fullName: 'Aarav Patel',
          email: guestEmail,
          phone: '9876543210',
          attendeeCount: 1,
        });

      expect(response.status).toBe(201);
      const body = response.body as Envelope<{
        id: string;
        passNumber: string;
        fullName: string;
        email: string;
        phone: string;
        status: string;
      }>;
      expect(body.success).toBe(true);
      expect(body.data.passNumber).toMatch(/^SF-EVT-[0-9A-F]{8}$/);
      expect(body.data.fullName).toBe('Aarav Patel');
      expect(body.data.email).toBe(guestEmail);

      // Attempting to register again with the same email returns 409 Conflict
      const dup = await request(server).post(`${PREFIX}/events/${event.id}/public-register`).send({
        fullName: 'Aarav Patel',
        email: guestEmail,
        phone: '9876543210',
        attendeeCount: 1,
      });
      expect(dup.status).toBe(409);
    }, 60_000);
  });

  // =========================================================================
  describe('a donor and their own registration', () => {
    it('returns the joining link to a registrant and to nobody else', async () => {
      const event = await makeOpenEvent({
        isOnline: true,
        meetingUrl: 'https://meet.example.test/ward-12',
        venueName: null,
      });
      const attendee = await makeDonor('online1');
      const stranger = await makeDonor('online2');

      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(attendee.token))
        .send({})
        .expect(201);

      const mine = await request(server)
        .get(`${PREFIX}/events/${event.id}/registration`)
        .set(auth(attendee.token))
        .expect(200);
      expect((mine.body as Envelope<{ meetingUrl: string }>).data!.meetingUrl).toBe(
        'https://meet.example.test/ward-12',
      );

      // Somebody else's session finds nothing — 404, not 403: a 403 would
      // confirm that a registration exists.
      const theirs = await request(server)
        .get(`${PREFIX}/events/${event.id}/registration`)
        .set(auth(stranger.token));
      expect(theirs.status).toBe(404);

      // And the public endpoint withholds it from everyone.
      const publicView = await request(server).get(`${PREFIX}/events/${event.slug}`).expect(200);
      expect(publicView.body.data).not.toHaveProperty('meetingUrl');
    }, 60_000);

    it('lists the donor’s own events and nobody else’s', async () => {
      const event = await makeOpenEvent();
      const mine = await makeDonor('mylist');
      const other = await makeDonor('otherlist');

      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(mine.token))
        .send({})
        .expect(201);

      const listed = await request(server)
        .get(`${PREFIX}/me/events`)
        .set(auth(mine.token))
        .expect(200);
      const ids = (listed.body as Envelope<{ items: { id: string }[] }>).data!.items.map(
        (item) => item.id,
      );
      expect(ids).toContain(event.id);

      const empty = await request(server)
        .get(`${PREFIX}/me/events`)
        .set(auth(other.token))
        .expect(200);
      const otherIds = (empty.body as Envelope<{ items: { id: string }[] }>).data!.items.map(
        (item) => item.id,
      );
      expect(otherIds).not.toContain(event.id);
    }, 60_000);

    it('refuses to cancel a registration that is already cancelled', async () => {
      const event = await makeOpenEvent();
      const donor = await makeDonor('twice');

      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({})
        .expect(201);
      await request(server)
        .delete(`${PREFIX}/events/${event.id}/registration`)
        .set(auth(donor.token))
        .send({})
        .expect(200);

      const again = await request(server)
        .delete(`${PREFIX}/events/${event.id}/registration`)
        .set(auth(donor.token))
        .send({});
      expect(again.status).toBe(409);
    }, 60_000);
  });

  // =========================================================================
  describe('attendance', () => {
    /**
     * A past event, built by creating a future one and then moving it.
     *
     * The DTO refuses a start date in the past on purpose — nobody schedules
     * an event for last Tuesday — so the fixture is made the way a real one
     * becomes past: it happens.
     */
    async function makePastEventWithAttendee() {
      const event = await makeOpenEvent();
      const donor = await makeDonor(`att${randomUUID().slice(0, 6)}`);

      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({})
        .expect(201);

      await db().execute(sql`
        UPDATE events
           SET start_date = now() - interval '2 days',
               end_date   = now() - interval '2 days' + interval '4 hours',
               registration_deadline = NULL
         WHERE id = ${event.id}::uuid
      `);

      const registration = await db().execute(sql`
        SELECT id FROM event_registrations WHERE event_id = ${event.id}::uuid LIMIT 1
      `);

      return { event, donor, registrationId: registration.rows![0]!.id as string };
    }

    it('refuses to record attendance before the event has happened', async () => {
      const event = await makeOpenEvent();
      const donor = await makeDonor('early');
      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({})
        .expect(201);

      const registration = await db().execute(sql`
        SELECT id FROM event_registrations WHERE event_id = ${event.id}::uuid LIMIT 1
      `);

      const response = await request(server)
        .post(`${PREFIX}/admin/events/${event.id}/attendance`)
        .set(auth(otherStaffToken))
        .send({
          entries: [{ registrationId: registration.rows![0]!.id, status: 'attended' }],
        });

      // An attendance figure dated before the thing happened is exactly the
      // number decision A14 exists to keep off the site.
      expect(response.status).toBe(409);
    }, 60_000);

    it('records who came and who did not', async () => {
      const { event, registrationId } = await makePastEventWithAttendee();

      await request(server)
        .post(`${PREFIX}/admin/events/${event.id}/attendance`)
        .set(auth(otherStaffToken))
        .send({ entries: [{ registrationId, status: 'attended' }] })
        .expect(200);

      const row = await db().execute(sql`
        SELECT status, attended_at FROM event_registrations WHERE id = ${registrationId}::uuid
      `);
      expect(row.rows![0]!.status).toBe('attended');
      expect(row.rows![0]!.attended_at).not.toBeNull();

      // Corrected to a no-show: the timestamp goes, because it would otherwise
      // contradict the status.
      await request(server)
        .post(`${PREFIX}/admin/events/${event.id}/attendance`)
        .set(auth(otherStaffToken))
        .send({ entries: [{ registrationId, status: 'no_show' }] })
        .expect(200);

      const corrected = await db().execute(sql`
        SELECT status, attended_at FROM event_registrations WHERE id = ${registrationId}::uuid
      `);
      expect(corrected.rows![0]!.status).toBe('no_show');
      expect(corrected.rows![0]!.attended_at).toBeNull();
    }, 60_000);

    it('refuses to let a donor cancel once their attendance is recorded', async () => {
      const { event, donor, registrationId } = await makePastEventWithAttendee();

      await request(server)
        .post(`${PREFIX}/admin/events/${event.id}/attendance`)
        .set(auth(otherStaffToken))
        .send({ entries: [{ registrationId, status: 'attended' }] })
        .expect(200);

      const response = await request(server)
        .delete(`${PREFIX}/events/${event.id}/registration`)
        .set(auth(donor.token))
        .send({});

      // "This person came" must not be replaceable with "this person withdrew".
      expect(response.status).toBe(409);
    }, 60_000);

    it('refuses the same attendee twice in one sheet', async () => {
      const { event, registrationId } = await makePastEventWithAttendee();

      const response = await request(server)
        .post(`${PREFIX}/admin/events/${event.id}/attendance`)
        .set(auth(otherStaffToken))
        .send({
          entries: [
            { registrationId, status: 'attended' },
            { registrationId, status: 'no_show' },
          ],
        });

      expect(response.status).toBe(422);
    }, 60_000);

    it('verifies a pass and admits attendee at gate via check-in', async () => {
      const event = await makeGateEvent();
      const donor = await makeDonor('gatepass');
      const regRes = await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({
          functionName: 'Cultural Night',
          attendeeCount: 1,
          attendees: [{ fullName: 'Gate Guest' }],
        })
        .expect(201);

      const passCode = regRes.body.data.passNumber;
      const regId = regRes.body.data.id || regRes.body.data.registrationId;
      expect(passCode).toMatch(/^SF-EVT-[0-9A-F]{8}$/);

      // 1. Verify Pass via gate scanner
      const verifyRes = await request(server)
        .post(`${PREFIX}/admin/events/${event.id}/verify-pass`)
        .set(auth(otherStaffToken))
        .send({ code: passCode })
        .expect(200);

      expect(verifyRes.body.data.valid).toBe(true);
      expect(verifyRes.body.data.status).toBe('valid');
      expect(verifyRes.body.data.registration.id).toBe(regId);

      // 2. Perform 1-click Gate Check-In
      const checkInRes = await request(server)
        .post(`${PREFIX}/admin/events/${event.id}/check-in`)
        .set(auth(otherStaffToken))
        .send({
          registrationId: regId,
          passNumber: passCode,
        })
        .expect(200);

      expect(checkInRes.body.data.success).toBe(true);
      expect(checkInRes.body.data.alreadyAttended).toBe(false);
      expect(checkInRes.body.data.registration.status).toBe('attended');
      expect(checkInRes.body.data.registration.attendedAt).toBeDefined();

      // 3. Verifying the pass again now reports already attended
      const reVerifyRes = await request(server)
        .post(`${PREFIX}/admin/events/${event.id}/verify-pass`)
        .set(auth(otherStaffToken))
        .send({ code: passCode })
        .expect(200);

      expect(reVerifyRes.body.data.valid).toBe(false);
      expect(reVerifyRes.body.data.status).toBe('already_attended');
    }, 60_000);
  });

  // =========================================================================
  describe('the attendee list', () => {
    it('allows a staff member with permission to view attendee details directly', async () => {
      const event = await makeOpenEvent();
      const donor = await makeDonor('roster');
      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({})
        .expect(201);

      const allowed = await request(server)
        .get(`${PREFIX}/admin/events/${event.id}/registrations`)
        .set(auth(staffToken))
        .expect(200);

      const items = (allowed.body as Envelope<{ items: { email: string }[] }>).data!.items;
      expect(items.map((item) => item.email)).toContain(donor.email.toLowerCase());
    }, 60_000);

    it('refuses a staff member who does not hold the permission', async () => {
      const event = await makeOpenEvent();
      const email = `no-role-${randomUUID()}@sailent.test`;
      const hash = await app.get(PasswordService).hash(TEST_PASSWORD);
      await db().execute(sql`
        INSERT INTO users (email, password_hash, first_name, last_name, status, email_verified_at)
        VALUES (${email}, ${hash}, 'No', 'Role', 'active', now())
      `);
      try {
        const loginRes = await request(server)
          .post(`${PREFIX}/auth/staff/login`)
          .send({ email, password: TEST_PASSWORD });
        const token = (loginRes.body as Envelope<{ accessToken: string }>).data!.accessToken;

        const response = await request(server)
          .get(`${PREFIX}/admin/events/${event.id}/registrations`)
          .set(auth(token));
        expect(response.status).toBe(403);
      } finally {
        await db().execute(sql`
          DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email = ${email})
        `);
        await db().execute(sql`DELETE FROM users WHERE email = ${email}`);
      }
    }, 60_000);
  });

  // =========================================================================
  describe('publication and lifecycle', () => {
    it('will not publish an event with nowhere to go', async () => {
      const created = await request(server)
        .post(`${PREFIX}/admin/events`)
        .set(auth(staffToken))
        .send({
          title: `Nowhere ${randomUUID().slice(0, 8)}`,
          summary: 'A summary, but no venue and no city.',
          startDate: iso(4 * DAY),
        })
        .expect(201);
      const event = (created.body as Envelope<{ id: string }>).data!;
      createdEvents.push(event.id);

      const response = await request(server)
        .patch(`${PREFIX}/admin/events/${event.id}/status`)
        .set(auth(staffToken))
        .send({ status: 'published' });

      expect(response.status).toBe(422);
    }, 60_000);

    it('will not publish an online event with no joining link', async () => {
      const created = await request(server)
        .post(`${PREFIX}/admin/events`)
        .set(auth(staffToken))
        .send({
          title: `Webinar ${randomUUID().slice(0, 8)}`,
          summary: 'An online session.',
          startDate: iso(4 * DAY),
          isOnline: true,
        })
        .expect(201);
      const event = (created.body as Envelope<{ id: string }>).data!;
      createdEvents.push(event.id);

      const response = await request(server)
        .patch(`${PREFIX}/admin/events/${event.id}/status`)
        .set(auth(staffToken))
        .send({ status: 'published' });

      expect(response.status).toBe(422);
    }, 60_000);

    it('creates every event as a draft with registration closed', async () => {
      const created = await request(server)
        .post(`${PREFIX}/admin/events`)
        .set(auth(staffToken))
        .send({
          title: `Default state ${randomUUID().slice(0, 8)}`,
          summary: 'Checking the defaults.',
          startDate: iso(4 * DAY),
          venueName: 'Hall',
          city: 'Pune',
          // Both of these are server-controlled and must be ignored, not obeyed.
          status: 'published',
          registrationStatus: 'open',
        });

      // The DTO is `.strict()`, so naming a server-controlled field is an error
      // rather than something silently dropped.
      expect(created.status).toBe(422);
    }, 60_000);

    it('archives an event even when people are registered, auto-cancelling the lifecycle', async () => {
      const event = await makeOpenEvent();
      const donor = await makeDonor('stranded');
      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({})
        .expect(201);

      const archived = await request(server)
        .patch(`${PREFIX}/admin/events/${event.id}/status`)
        .set(auth(staffToken))
        .send({ status: 'archived' })
        .expect(200);

      expect(archived.body.data.status).toBe('archived');
      expect(archived.body.data.registrationStatus).toBe('cancelled');
    }, 60_000);

    it('requires a reason to cancel, because the reason is quoted to registrants', async () => {
      const event = await makeOpenEvent();
      const response = await request(server)
        .patch(`${PREFIX}/admin/events/${event.id}/lifecycle`)
        .set(auth(staffToken))
        .send({ lifecycle: 'cancelled' });
      expect(response.status).toBe(422);
    }, 60_000);

    it('will not reopen a completed event', async () => {
      const event = await makeOpenEvent();
      await request(server)
        .patch(`${PREFIX}/admin/events/${event.id}/lifecycle`)
        .set(auth(staffToken))
        .send({ lifecycle: 'completed' })
        .expect(200);

      const response = await request(server)
        .patch(`${PREFIX}/admin/events/${event.id}/lifecycle`)
        .set(auth(staffToken))
        .send({ lifecycle: 'open' });
      expect(response.status).toBe(409);
    }, 60_000);

    it('lists the registration deadline publicly, and never the joining link', async () => {
      /*
        The events listing decides each card's action with the shared
        `registrationAvailability` rule, which needs the cut-off: an event can
        be open and still past its deadline. The detail endpoint always served
        it; the listing now does too — and still withholds `meetingUrl`.
      */
      const deadline = iso(2 * DAY);
      const event = await makeOpenEvent({
        startDate: iso(5 * DAY),
        registrationDeadline: deadline,
      });

      const response = await request(server)
        .get(`${PREFIX}/events?when=upcoming&limit=100`)
        .expect(200);
      const items = (
        response.body as Envelope<{
          items: { slug: string; registrationDeadline: string | null }[];
        }>
      ).data!.items;
      const listed = items.find((item) => item.slug === event.slug);

      expect(listed).toBeDefined();
      expect(new Date(listed!.registrationDeadline!).getTime()).toBe(new Date(deadline).getTime());
      expect(JSON.stringify(response.body)).not.toContain('meetingUrl');
    }, 60_000);

    it('keeps a cancelled event visible to the public', async () => {
      const event = await makeOpenEvent();
      await request(server)
        .patch(`${PREFIX}/admin/events/${event.id}/lifecycle`)
        .set(auth(staffToken))
        .send({ lifecycle: 'cancelled', reason: 'Flooding' })
        .expect(200);

      // The whole reason cancellation is not an archive: the people holding a
      // registration need to be able to land on this page and read the notice.
      const publicView = await request(server).get(`${PREFIX}/events/${event.slug}`).expect(200);
      expect(publicView.body.data.registrationStatus).toBe('cancelled');
    }, 60_000);

    it('refuses to lower the cap below the seats already taken', async () => {
      const event = await makeOpenEvent({ capacity: 10 });
      const first = await makeDonor('cap1');
      const second = await makeDonor('cap2');
      const third = await makeDonor('cap3');

      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(first.token))
        .send({})
        .expect(201);
      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(second.token))
        .send({})
        .expect(201);
      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(third.token))
        .send({})
        .expect(201);

      const response = await request(server)
        .patch(`${PREFIX}/admin/events/${event.id}`)
        .set(auth(staffToken))
        .send({ capacity: 2 });

      expect(response.status).toBe(422);
    }, 60_000);
  });

  // =========================================================================
  describe('the seat counter', () => {
    it('is corrected by a recount when it has drifted', async () => {
      const event = await makeOpenEvent({ capacity: 20 });
      const donor = await makeDonor('drift');
      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({})
        .expect(201);

      // Drift, forced. This is the state the recount exists for — the counter
      // is only ever written inside the registration transaction, so in
      // practice it gets here through a restore or a manual edit.
      await db().execute(sql`
        UPDATE events SET registered_count = 99 WHERE id = ${event.id}::uuid
      `);

      const response = await request(server)
        .post(`${PREFIX}/admin/events/${event.id}/recount`)
        .set(auth(staffToken))
        .expect(200);

      const result = (response.body as Envelope<{ was: number; now: number; drifted: boolean }>)
        .data!;
      expect(result.was).toBe(99);
      expect(result.now).toBe(1);
      expect(result.drifted).toBe(true);
    }, 60_000);
  });

  // =========================================================================
  describe('paid events and registration fees', () => {
    it('creates a paid event with fee amount and enforces payment gateway order and verification', async () => {
      // 1. Create a paid event with fixed registration fee of ₹500 (50000 paise)
      const event = await makeOpenEvent({
        isPaid: true,
        feeAmount: 50000,
      });

      const donor = await makeDonor('paid-donor');

      // 2. Direct registration without Razorpay payment fields fails with 422
      const noPay = await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({ attendeeCount: 1 });

      expect(noPay.status).toBe(422);
      expect((noPay.body as { error?: { message?: string } }).error?.message).toMatch(
        /requires payment/i,
      );

      // 3. Order creation endpoint generates Razorpay order info
      const orderRes = await request(server)
        .post(`${PREFIX}/events/${event.id}/order`)
        .set(auth(donor.token))
        .send({});

      expect(orderRes.status).toBe(200);
      const orderBody = (
        orderRes.body as Envelope<{
          orderId: string;
          amount: number;
          currency: string;
          keyId: string;
        }>
      ).data!;
      expect(orderBody.amount).toBe(50000);
      expect(orderBody.currency).toBe('INR');
      expect(orderBody.orderId).toBeTruthy();
      expect(orderBody.keyId).toBe('rzp_test_events');

      // 4. Registering with Razorpay payment details succeeds and records payment
      const paidReg = await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({
          attendeeCount: 1,
          razorpayOrderId: orderBody.orderId,
          razorpayPaymentId: 'pay_EVT_123',
          razorpaySignature: 'sig_EVT_123',
        });

      expect(paidReg.status).toBe(201);
      const regBody = (
        paidReg.body as Envelope<{
          id: string;
          isPaid: boolean;
          paidAmount: number;
          status: string;
        }>
      ).data!;
      expect(regBody.isPaid).toBe(true);
      expect(regBody.paidAmount).toBe(50000);

      // 5. Registration details for donor include payment status
      const mine = await request(server)
        .get(`${PREFIX}/events/${event.id}/registration`)
        .set(auth(donor.token));

      expect(mine.status).toBe(200);
      const mineBody = (
        mine.body as Envelope<{
          isPaid: boolean;
          paidAmount: number;
          paymentId: string;
        }>
      ).data!;
      expect(mineBody.isPaid).toBe(true);
      expect(mineBody.paidAmount).toBe(50000);
      expect(mineBody.paymentId).toBe('pay_EVT_123');
    }, 60_000);

    it('refuses to issue a second booking for a payment that already paid for one', async () => {
      // Two events with the same fee, so the amount check alone cannot tell
      // the payments apart — only the record of what was spent can.
      const first = await makeOpenEvent({ isPaid: true, feeAmount: 50000 });
      const second = await makeOpenEvent({ isPaid: true, feeAmount: 50000 });
      const payment = (id: string) => ({
        razorpayOrderId: `order_${id}`,
        razorpayPaymentId: `pay_${id}`,
        razorpaySignature: 'sig_reuse',
      });

      const payer = await makeDonor('reuse-payer');
      const other = await makeDonor('reuse-other');

      await request(server)
        .post(`${PREFIX}/events/${first.id}/register`)
        .set(auth(payer.token))
        .send(payment(`reuse_${STAMP}`))
        .expect(201);

      // Same event, another person, the same payment.
      const sameEvent = await request(server)
        .post(`${PREFIX}/events/${first.id}/register`)
        .set(auth(other.token))
        .send(payment(`reuse_${STAMP}`));
      expect(sameEvent.status).toBe(409);
      expect(errorCode(sameEvent.body as Envelope)).toBe('CONFLICT');

      // Another event, the same payment.
      const otherEvent = await request(server)
        .post(`${PREFIX}/events/${second.id}/register`)
        .set(auth(other.token))
        .send(payment(`reuse_${STAMP}`));
      expect(otherEvent.status).toBe(409);

      // Two events at once with one payment: no shared lock, so this is the
      // unique index's refusal, and it must still be a 409, not a 500.
      const racerA = await makeDonor('reuse-race-a');
      const racerB = await makeDonor('reuse-race-b');
      const racing = await Promise.all([
        request(server)
          .post(`${PREFIX}/events/${first.id}/register`)
          .set(auth(racerA.token))
          .send(payment(`race_${STAMP}`)),
        request(server)
          .post(`${PREFIX}/events/${second.id}/register`)
          .set(auth(racerB.token))
          .send(payment(`race_${STAMP}`)),
      ]);
      expect(racing.map((response) => response.status).sort()).toEqual([201, 409]);
    }, 60_000);
  });

  // =========================================================================
  /**
   * PAID EVENTS: THE MONEY AND THE PLACE STAY TOGETHER (2026-11-27).
   *
   * An event order is captured the moment the guest pays. The place used to
   * depend on the browser reporting back; now Razorpay's own confirmation —
   * the webhook, or reconciliation when that is lost too — books it from the
   * stored order, or, when no place can be given, flags the payment for a
   * staff refund (owner: "Book it, else flag for refund"). Approached here
   * from every side: alone, twice, at once, late, short, forged, and full.
   */
  describe('paid events: the money and the place stay together', () => {
    const FEE = 50000;

    beforeAll(async () => {
      // Requests fired together need one listening socket (see the gate tests).
      const http = app.getHttpServer() as import('node:http').Server;
      if (!http.listening) await new Promise<void>((resolve) => http.listen(0, resolve));
    });

    interface GuestDetails {
      email: string;
      fullName: string;
      phone: string;
    }

    /** A guest who has verified their email with the real OTP endpoint. */
    async function verifiedGuest(eventId: string, label: string): Promise<GuestDetails> {
      const email = `${label}-${randomUUID().slice(0, 6)}-${STAMP}@example.test`;
      const code = '515151';
      await db().execute(sql`
        INSERT INTO otp_codes (identifier, purpose, code_hash, expires_at)
        VALUES (${email}, 'event_registration',
                ${createHash('sha256').update(code).digest('hex')},
                now() + interval '10 minutes')
      `);
      await request(server)
        .post(`${PREFIX}/events/${eventId}/otp/verify`)
        .send({ email, code })
        .expect(200);
      return { email, fullName: 'Meera Guest', phone: '9876501234' };
    }

    async function guestOrder(eventId: string, guest: GuestDetails) {
      const response = await request(server)
        .post(`${PREFIX}/events/${eventId}/order`)
        .send({ ...guest, attendeeCount: 1 });
      expect(response.status).toBe(200);
      return (response.body as Envelope<{ orderId: string; amount: number }>).data!;
    }

    /** What the guest's browser sends once Razorpay's checkout says "paid". */
    const browserCompletes = (
      eventId: string,
      guest: GuestDetails,
      orderId: string,
      payment: FakePayment,
      signature = 'sig_from_checkout',
    ) =>
      request(server)
        .post(`${PREFIX}/events/${eventId}/public-register`)
        .send({
          ...guest,
          attendeeCount: 1,
          razorpayOrderId: orderId,
          razorpayPaymentId: payment.id,
          razorpaySignature: signature,
        });

    /** Razorpay's `payment.captured` webhook, signed as Razorpay signs it. */
    const deliverCaptured = (
      payment: FakePayment,
      deliveryId = `evt_EVTT${STAMP}_${payment.id}`,
    ) => {
      const body = JSON.stringify({
        event: 'payment.captured',
        payload: { payment: { entity: payment } },
      });
      return request(server)
        .post(`${PREFIX}/payments/razorpay/webhook`)
        .set('x-razorpay-signature', webhookSignature(body))
        .set('x-razorpay-event-id', deliveryId)
        .set('Content-Type', 'application/json')
        .send(body);
    };

    async function orderRow(orderId: string) {
      const result = await db().execute(sql`
        SELECT status, provider_payment_id, registration_id, review_reason, email_verified_at
          FROM event_payment_orders
         WHERE provider_order_id = ${orderId}
      `);
      return result.rows![0] as
        | {
            status: string;
            provider_payment_id: string | null;
            registration_id: string | null;
            review_reason: string | null;
            email_verified_at: unknown;
          }
        | undefined;
    }

    async function bookingsPaidBy(paymentId: string) {
      const result = await db().execute(sql`
        SELECT id, status, email, donor_id FROM event_registrations WHERE payment_id = ${paymentId}
      `);
      return result.rows as {
        id: string;
        status: string;
        email: string;
        donor_id: string | null;
      }[];
    }

    async function webhookStatus(deliveryId: string) {
      const result = await db().execute(sql`
        SELECT processing_status FROM payment_webhooks WHERE provider_event_id = ${deliveryId}
      `);
      return result.rows![0]?.processing_status as string | undefined;
    }

    it('books the place from the webhook alone — once, however often it arrives', async () => {
      const event = await makeOpenEvent({ isPaid: true, feeAmount: FEE });
      const guest = await verifiedGuest(event.id, 'hook-only');
      const order = await guestOrder(event.id, guest);
      expect(await orderRow(order.orderId)).toMatchObject({ status: 'created' });
      expect((await orderRow(order.orderId))!.email_verified_at).toBeTruthy();

      // The guest paid and closed the tab: only Razorpay reports back.
      const payment = pay(order.orderId, FEE);
      expect((await deliverCaptured(payment)).status).toBe(200);

      const booked = await bookingsPaidBy(payment.id);
      expect(booked).toHaveLength(1);
      expect(booked[0]).toMatchObject({ status: 'registered', email: guest.email });
      expect(await orderRow(order.orderId)).toMatchObject({
        status: 'registered',
        provider_payment_id: payment.id,
        registration_id: booked[0]!.id,
      });
      expect(await seatsHeld(event.id)).toBe(1);

      // The same delivery again, and another event for the same payment.
      expect((await deliverCaptured(payment)).status).toBe(200);
      expect((await deliverCaptured(payment, `evt_EVTT${STAMP}_${payment.id}_b`)).status).toBe(200);
      expect(await bookingsPaidBy(payment.id)).toHaveLength(1);
      expect(await seatsHeld(event.id)).toBe(1);
    }, 60_000);

    it("gives the browser that arrives after the webhook the webhook's booking, even for the last place", async () => {
      const event = await makeOpenEvent({ isPaid: true, feeAmount: FEE, capacity: 1 });
      const guest = await verifiedGuest(event.id, 'hook-first');
      const order = await guestOrder(event.id, guest);
      const payment = pay(order.orderId, FEE);
      expect((await deliverCaptured(payment)).status).toBe(200);

      // The event is full now — with this guest. They must hear "booked", not "full".
      const browser = await browserCompletes(event.id, guest, order.orderId, payment);
      expect(browser.status).toBe(201);
      const [only] = await bookingsPaidBy(payment.id);
      expect((browser.body as Envelope<{ id: string; passNumber: string }>).data).toMatchObject({
        id: only!.id,
        passNumber: expect.stringMatching(/^SF-EVT-[0-9A-F]{8}$/),
      });
      expect(await bookingsPaidBy(payment.id)).toHaveLength(1);
      expect(await seatsHeld(event.id)).toBe(1);
    }, 60_000);

    it('makes one booking when the browser and the webhook arrive at the same moment', async () => {
      const event = await makeOpenEvent({ isPaid: true, feeAmount: FEE });
      const guest = await verifiedGuest(event.id, 'both-at-once');
      const order = await guestOrder(event.id, guest);
      const payment = pay(order.orderId, FEE);

      const [browser, hook] = await Promise.all([
        browserCompletes(event.id, guest, order.orderId, payment),
        deliverCaptured(payment),
      ]);

      expect(browser.status).toBe(201);
      expect(hook.status).toBe(200);
      const booked = await bookingsPaidBy(payment.id);
      expect(booked).toHaveLength(1);
      // Whichever won, the browser is told about the one booking that exists.
      expect((browser.body as Envelope<{ id: string }>).data!.id).toBe(booked[0]!.id);
      expect(await orderRow(order.orderId)).toMatchObject({ status: 'registered' });
      expect(await seatsHeld(event.id)).toBe(1);
    }, 60_000);

    it('adds nothing when the webhook arrives after the browser booked', async () => {
      const event = await makeOpenEvent({ isPaid: true, feeAmount: FEE });
      const guest = await verifiedGuest(event.id, 'browser-first');
      const order = await guestOrder(event.id, guest);
      const payment = pay(order.orderId, FEE);

      expect((await browserCompletes(event.id, guest, order.orderId, payment)).status).toBe(201);
      expect(await orderRow(order.orderId)).toMatchObject({
        status: 'registered',
        provider_payment_id: payment.id,
      });
      expect((await deliverCaptured(payment)).status).toBe(200);
      expect(await bookingsPaidBy(payment.id)).toHaveLength(1);
      expect(await seatsHeld(event.id)).toBe(1);
    }, 60_000);

    it("does not hand the webhook's booking to a forged signature, or to someone else", async () => {
      const event = await makeOpenEvent({ isPaid: true, feeAmount: FEE });
      const guest = await verifiedGuest(event.id, 'owner');
      const order = await guestOrder(event.id, guest);
      const payment = pay(order.orderId, FEE);
      expect((await deliverCaptured(payment)).status).toBe(200);
      const [booked] = await bookingsPaidBy(payment.id);

      const forged = await browserCompletes(event.id, guest, order.orderId, payment, 'forged');
      expect(forged.status).toBe(409);
      expect(JSON.stringify(forged.body)).not.toContain(booked!.id);

      // Another verified guest presenting the same payment, with a good signature.
      const stranger = await verifiedGuest(event.id, 'stranger');
      const stolen = await browserCompletes(event.id, stranger, order.orderId, payment);
      expect(stolen.status).toBe(409);
      expect(JSON.stringify(stolen.body)).not.toContain(booked!.id);

      expect(await bookingsPaidBy(payment.id)).toHaveLength(1);
      expect(await seatsHeld(event.id)).toBe(1);
    }, 60_000);

    it('books nothing when the last place went while the guest paid, and lists the payment for a staff refund', async () => {
      const event = await makeOpenEvent({ isPaid: true, feeAmount: FEE, capacity: 1 });
      // Both orders are made while the place is still free.
      const late = await verifiedGuest(event.id, 'late');
      const lateOrder = await guestOrder(event.id, late);
      const first = await verifiedGuest(event.id, 'first');
      const firstOrder = await guestOrder(event.id, first);

      // Someone else pays and takes the last place first.
      const firstPayment = pay(firstOrder.orderId, FEE);
      expect(
        (await browserCompletes(event.id, first, firstOrder.orderId, firstPayment)).status,
      ).toBe(201);

      const latePayment = pay(lateOrder.orderId, FEE);
      const deliveryId = `evt_EVTT${STAMP}_${latePayment.id}`;
      expect((await deliverCaptured(latePayment, deliveryId)).status).toBe(200);

      expect(await bookingsPaidBy(latePayment.id)).toHaveLength(0);
      const flagged = await orderRow(lateOrder.orderId);
      expect(flagged).toMatchObject({
        status: 'needs_review',
        provider_payment_id: latePayment.id,
        registration_id: null,
      });
      expect(flagged!.review_reason).toMatch(/full/i);
      expect(await webhookStatus(deliveryId)).toBe('needs_review');
      expect(await seatsHeld(event.id)).toBe(1);

      // Staff see it under Payment exceptions — what they need to refund it,
      // and not the guest's contact details.
      const exceptions = await request(server)
        .get(`${PREFIX}/admin/payments/exceptions`)
        .set(auth(staffToken))
        .expect(200);
      const data = (
        exceptions.body as Envelope<{
          summary: { eventPaymentsToRefund: number };
          eventPayments: {
            providerOrderId: string;
            providerPaymentId: string | null;
            amount: number;
            eventTitle: string | null;
            reason: string | null;
          }[];
        }>
      ).data!;
      const row = data.eventPayments.find((entry) => entry.providerOrderId === lateOrder.orderId);
      expect(row).toMatchObject({ providerPaymentId: latePayment.id, amount: FEE });
      expect(row!.eventTitle).toMatch(/^Health camp /);
      expect(row!.reason).toMatch(/full/i);
      expect(data.summary.eventPaymentsToRefund).toBeGreaterThanOrEqual(1);
      expect(JSON.stringify(row)).not.toContain(late.email);

      // A redelivery does not book it either.
      expect((await deliverCaptured(latePayment, `${deliveryId}_b`)).status).toBe(200);
      expect(await bookingsPaidBy(latePayment.id)).toHaveLength(0);
    }, 60_000);

    it('refuses a payment that does not match its order, and flags it', async () => {
      const event = await makeOpenEvent({ isPaid: true, feeAmount: FEE });
      const guest = await verifiedGuest(event.id, 'short');
      const order = await guestOrder(event.id, guest);
      const short = pay(order.orderId, 100); // ₹1 against a ₹500 order

      const deliveryId = `evt_EVTT${STAMP}_${short.id}`;
      expect((await deliverCaptured(short, deliveryId)).status).toBe(200);
      expect(await bookingsPaidBy(short.id)).toHaveLength(0);
      const flagged = await orderRow(order.orderId);
      expect(flagged).toMatchObject({ status: 'needs_review', provider_payment_id: short.id });
      expect(flagged!.review_reason).toMatch(/does not match/i);
      expect(await webhookStatus(deliveryId)).toBe('needs_review');
      expect(await seatsHeld(event.id)).toBe(0);
    }, 60_000);

    it('books a paid order whose webhook never came, from reconciliation, once', async () => {
      const event = await makeOpenEvent({ isPaid: true, feeAmount: FEE });
      const guest = await verifiedGuest(event.id, 'recon');
      const order = await guestOrder(event.id, guest);
      const payment = pay(order.orderId, FEE);
      // What the reconciliation job calls (PaymentReconciliationService.run).
      const handlers = app.get(PaymentOrderHandlers);

      // Fifteen minutes belong to the browser and the webhook.
      await handlers.reconcileWaiting(new Date());
      expect(await bookingsPaidBy(payment.id)).toHaveLength(0);

      await db().execute(sql`
        UPDATE event_payment_orders SET created_at = now() - interval '20 minutes'
         WHERE provider_order_id = ${order.orderId}
      `);
      const summary = await handlers.reconcileWaiting(new Date());
      expect(summary.booked).toBeGreaterThanOrEqual(1);
      expect(await bookingsPaidBy(payment.id)).toHaveLength(1);
      expect(await orderRow(order.orderId)).toMatchObject({ status: 'registered' });

      // Reconciliation again, then the late webhook: still one.
      await handlers.reconcileWaiting(new Date());
      expect((await deliverCaptured(payment)).status).toBe(200);
      expect(await bookingsPaidBy(payment.id)).toHaveLength(1);
      expect(await seatsHeld(event.id)).toBe(1);
    }, 60_000);

    it('refuses a guest a paid order before their email is verified, and stores nothing', async () => {
      const event = await makeOpenEvent({ isPaid: true, feeAmount: FEE });
      const refused = await request(server)
        .post(`${PREFIX}/events/${event.id}/order`)
        .send({
          email: `no-code-${randomUUID().slice(0, 6)}-${STAMP}@example.test`,
          fullName: 'No Code',
          phone: '9876501234',
          attendeeCount: 1,
        });
      expect(refused.status).toBe(422);
      expect((refused.body as { error?: { message?: string } }).error?.message).toMatch(/OTP/);

      // A token that is not a live donor session is no way round it: a guest.
      for (const token of ['not-a-real-token', staffToken]) {
        const pretending = await request(server)
          .post(`${PREFIX}/events/${event.id}/order`)
          .set(auth(token))
          .send({
            email: `pretend-${randomUUID().slice(0, 6)}-${STAMP}@example.test`,
            fullName: 'Not Signed In',
            phone: '9876501234',
            attendeeCount: 1,
          });
        expect(pretending.status).toBe(422);
      }

      const stored = await db().execute(sql`
        SELECT count(*)::int AS n FROM event_payment_orders WHERE event_id = ${event.id}::uuid
      `);
      expect(Number(stored.rows![0]!.n)).toBe(0);
    }, 60_000);

    it('books a guest who took longer than fifteen minutes to pay, through their verified order only', async () => {
      const event = await makeOpenEvent({ isPaid: true, feeAmount: FEE });
      const guest = await verifiedGuest(event.id, 'slow-payer');
      const order = await guestOrder(event.id, guest);

      // By the time they finish paying, the code was verified twenty minutes ago.
      await db().execute(sql`
        UPDATE otp_codes SET consumed_at = now() - interval '20 minutes'
         WHERE identifier = ${guest.email} AND purpose = 'event_registration'
      `);

      // An order the server never made does not vouch for them.
      const bogusOrder = `order_EVT_${STAMP}_not_ours`;
      const unvouched = await browserCompletes(event.id, guest, bogusOrder, pay(bogusOrder, FEE));
      expect(unvouched.status).toBe(422);

      const payment = pay(order.orderId, FEE);
      const browser = await browserCompletes(event.id, guest, order.orderId, payment);
      expect(browser.status).toBe(201);
      expect(await bookingsPaidBy(payment.id)).toHaveLength(1);
    }, 60_000);

    it("books a signed-in donor's paid order to their account from the webhook", async () => {
      const event = await makeOpenEvent({ isPaid: true, feeAmount: FEE });
      const donor = await makeDonor('hook-donor');
      const ordered = await request(server)
        .post(`${PREFIX}/events/${event.id}/order`)
        .set(auth(donor.token))
        .send({});
      expect(ordered.status).toBe(200);
      const orderId = (ordered.body as Envelope<{ orderId: string }>).data!.orderId;

      const payment = pay(orderId, FEE);
      expect((await deliverCaptured(payment)).status).toBe(200);
      const [booked] = await bookingsPaidBy(payment.id);
      expect(booked).toMatchObject({ donor_id: donor.donorId, email: donor.email.toLowerCase() });

      const mine = await request(server)
        .get(`${PREFIX}/events/${event.id}/registration`)
        .set(auth(donor.token))
        .expect(200);
      expect((mine.body as Envelope<{ isPaid: boolean; paymentId: string }>).data).toMatchObject({
        isPaid: true,
        paymentId: payment.id,
      });

      // Their browser, arriving afterwards, is told it is booked.
      const browser = await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({
          attendeeCount: 1,
          razorpayOrderId: orderId,
          razorpayPaymentId: payment.id,
          razorpaySignature: 'sig_from_checkout',
        });
      expect(browser.status).toBe(201);
      expect((browser.body as Envelope<{ id: string }>).data!.id).toBe(booked!.id);
      expect(await bookingsPaidBy(payment.id)).toHaveLength(1);
    }, 60_000);
  });

  // =========================================================================
  describe('gate passes', () => {
    const verify = (eventId: string, code: string) =>
      request(server)
        .post(`${PREFIX}/admin/events/${eventId}/verify-pass`)
        .set(auth(otherStaffToken))
        .send({ code });

    const checkIn = (eventId: string, registrationId: string, passNumber?: string) =>
      request(server)
        .post(`${PREFIX}/admin/events/${eventId}/check-in`)
        .set(auth(otherStaffToken))
        .send({ registrationId, passNumber });

    interface Pass {
      fullName: string;
      passNumber: string;
    }

    it('admits each person on a group booking by their own pass, once', async () => {
      const event = await makeGateEvent();
      const donor = await makeDonor('gate-group');
      const booked = await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({
          attendeeCount: 3,
          attendees: [
            { fullName: 'Asha One' },
            { fullName: 'Bina Two' },
            { fullName: 'Chitra Three' },
          ],
        })
        .expect(201);

      const registrationId = booked.body.data.id as string;
      const passes = booked.body.data.attendees as Pass[];
      expect(passes.map((pass) => pass.passNumber)).toEqual([
        `${booked.body.data.passNumber}-1`,
        `${booked.body.data.passNumber}-2`,
        `${booked.body.data.passNumber}-3`,
      ]);

      const second = await verify(event.id, passes[1]!.passNumber).expect(200);
      expect(second.body.data.status).toBe('valid');
      expect(second.body.data.matchedBy).toBe('pass');
      expect(second.body.data.registration.matchedAttendee.fullName).toBe('Bina Two');

      const firstIn = await checkIn(event.id, registrationId, passes[0]!.passNumber).expect(200);
      expect(firstIn.body.data.alreadyAttended).toBe(false);
      expect(firstIn.body.data.admittedCount).toBe(1);
      expect(firstIn.body.data.totalPasses).toBe(3);
      expect(firstIn.body.data.registration.status).toBe('attended');

      // Pass 1 again is refused; pass 2 is still good.
      expect((await verify(event.id, passes[0]!.passNumber)).body.data.status).toBe(
        'already_attended',
      );
      expect((await verify(event.id, passes[1]!.passNumber)).body.data.status).toBe('valid');

      const secondIn = await checkIn(event.id, registrationId, passes[1]!.passNumber).expect(200);
      expect(secondIn.body.data.alreadyAttended).toBe(false);
      expect(secondIn.body.data.admittedCount).toBe(2);

      const again = await checkIn(event.id, registrationId, passes[1]!.passNumber).expect(200);
      expect(again.body.data.alreadyAttended).toBe(true);
      expect(again.body.data.admittedCount).toBe(2);

      // A group must say which person; a pass that is not on it is refused.
      expect((await checkIn(event.id, registrationId)).status).toBe(422);
      expect((await checkIn(event.id, registrationId, 'SF-EVT-00000000')).status).toBe(422);

      // The booking's own number names the booking: valid while anyone is outside.
      const booking = await verify(event.id, booked.body.data.passNumber as string);
      expect(booking.body.data.status).toBe('valid');
      expect(booking.body.data.registration.matchedAttendee).toBeNull();
      expect(
        (booking.body.data.registration.allAttendees as { admitted: boolean }[]).map(
          (pass) => pass.admitted,
        ),
      ).toEqual([true, true, false]);

      await checkIn(event.id, registrationId, passes[2]!.passNumber).expect(200);
      const everyone = await verify(event.id, booked.body.data.passNumber as string);
      expect(everyone.body.data.status).toBe('already_attended');

      // A fourth pass does not exist on a booking of three.
      const fourth = await verify(event.id, `${booked.body.data.passNumber}-4`);
      expect(fourth.body.data.status).toBe('not_found');
    }, 60_000);

    it('treats wildcards as text, so they match nobody', async () => {
      const event = await makeGateEvent();
      const donor = await makeDonor('gate-wild');
      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({})
        .expect(201);

      for (const code of ['%%', '__', '\\\\', '%']) {
        const response = await verify(event.id, code).expect(200);
        expect(response.body.data.valid).toBe(false);
        expect(response.body.data.status).toBe('not_found');
      }
    }, 60_000);

    it('answers a name as a search, and lists the people instead of picking one', async () => {
      const event = await makeGateEvent();
      const raman = await makeDonor('gate-kavya-r');
      const nair = await makeDonor('gate-kavya-n');
      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(raman.token))
        .send({ fullName: 'Kavya Raman' })
        .expect(201);
      await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(nair.token))
        .send({ fullName: 'Kavya Nair' })
        .expect(201);

      const both = await verify(event.id, 'kavya').expect(200);
      expect(both.body.data.valid).toBe(false);
      expect(both.body.data.status).toBe('multiple_matches');
      expect(
        (both.body.data.candidates as { fullName: string }[]).map((c) => c.fullName).sort(),
      ).toEqual(['Kavya Nair', 'Kavya Raman']);

      const one = await verify(event.id, 'Kavya Nair').expect(200);
      expect(one.body.data.status).toBe('valid');
      // A search result is never `pass`: the kiosk's Auto-Admit acts only on that.
      expect(one.body.data.matchedBy).toBe('search');

      const byEmail = await verify(event.id, raman.email.toUpperCase()).expect(200);
      expect(byEmail.body.data.matchedBy).toBe('search');
      expect(byEmail.body.data.registration.fullName).toBe('Kavya Raman');

      // A name is never looked for on other events.
      const elsewhere = await makeOpenEvent();
      const nobody = await verify(elsewhere.id, 'Kavya Nair').expect(200);
      expect(nobody.body.data.status).toBe('not_found');
    }, 60_000);

    it('admits a pass once when several gates scan it at the same moment', async () => {
      const event = await makeGateEvent();
      const donor = await makeDonor('gate-race');
      const booked = await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({})
        .expect(201);
      const registrationId = booked.body.data.id as string;

      const responses = await Promise.all(
        Array.from({ length: 6 }, () =>
          checkIn(event.id, registrationId, booked.body.data.passNumber as string),
        ),
      );

      expect(responses.every((response) => response.status === 200)).toBe(true);
      expect(responses.filter((response) => !response.body.data.alreadyAttended)).toHaveLength(1);

      const audited = await db().execute(sql`
        SELECT count(*)::int AS n FROM audit_logs
         WHERE action = 'event.attendance'
           AND new_values->>'registrationId' = ${registrationId}
      `);
      expect(Number(audited.rows![0]!.n)).toBe(1);
    }, 60_000);

    it('refuses every pass once the organisers cancel the event', async () => {
      const event = await makeGateEvent();
      const donor = await makeDonor('gate-evcancel');
      const booked = await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({})
        .expect(201);

      await request(server)
        .patch(`${PREFIX}/admin/events/${event.id}/lifecycle`)
        .set(auth(staffToken))
        .send({ lifecycle: 'cancelled', reason: 'The venue is unavailable.' })
        .expect(200);

      const verified = await verify(event.id, booked.body.data.passNumber as string).expect(200);
      expect(verified.body.data.valid).toBe(false);
      expect(verified.body.data.status).toBe('event_cancelled');

      const admitted = await checkIn(event.id, booked.body.data.id as string);
      expect(admitted.status).toBe(409);
    }, 60_000);

    it('keeps the gate in step with the attendance sheet', async () => {
      const { event, registrationId } = await makePastEventWithAttendeeForGate();

      await request(server)
        .post(`${PREFIX}/admin/events/${event.id}/attendance`)
        .set(auth(otherStaffToken))
        .send({ entries: [{ registrationId, status: 'attended' }] })
        .expect(200);
      expect((await verify(event.id, registrationId)).body.data.status).toBe('already_attended');

      // Corrected to a no-show: the gate lets them in again.
      await request(server)
        .post(`${PREFIX}/admin/events/${event.id}/attendance`)
        .set(auth(otherStaffToken))
        .send({ entries: [{ registrationId, status: 'no_show' }] })
        .expect(200);
      expect((await verify(event.id, registrationId)).body.data.status).toBe('valid');
    }, 60_000);

    async function makePastEventWithAttendeeForGate() {
      const event = await makeOpenEvent();
      const donor = await makeDonor(`gate-sheet${randomUUID().slice(0, 4)}`);
      const booked = await request(server)
        .post(`${PREFIX}/events/${event.id}/register`)
        .set(auth(donor.token))
        .send({})
        .expect(201);

      // Attendance can only be recorded once an event has started.
      await db().execute(sql`
        UPDATE events
           SET start_date = now() - interval '2 hours',
               end_date   = now() + interval '2 hours',
               registration_deadline = NULL
         WHERE id = ${event.id}::uuid
      `);

      return { event, registrationId: booked.body.data.id as string };
    }

    /*
      THE ADMISSION WINDOW (owner, 2026-11-28): from two hours before the
      start until the end of the day the event ends, India time; published and
      not completed (`gateWindow`). Outside it the lookup still shows whose
      pass it is, says why nobody can be admitted, and check-in refuses — and
      nothing is stamped.
    */
    describe('the admission window', () => {
      async function bookedPass(eventId: string, label: string) {
        const donor = await makeDonor(`${label}${randomUUID().slice(0, 4)}`);
        const booked = await request(server)
          .post(`${PREFIX}/events/${eventId}/register`)
          .set(auth(donor.token))
          .send({})
          .expect(201);
        const data = (booked.body as Envelope<{ id: string; passNumber: string }>).data!;
        return { registrationId: data.id, passNumber: data.passNumber };
      }

      async function stamped(registrationId: string) {
        const result = await db().execute(sql`
          SELECT status, attendees FROM event_registrations WHERE id = ${registrationId}::uuid
        `);
        const row = result.rows![0] as {
          status: string;
          attendees: { checkedInAt?: string | null }[];
        };
        return {
          status: row.status,
          admitted: row.attendees.filter((pass) => pass.checkedInAt).length,
        };
      }

      it('refuses before the gate opens, says when it opens, and still shows whose pass it is', async () => {
        const event = await makeOpenEvent(); // a week away
        const pass = await bookedPass(event.id, 'early');

        const looked = await verify(event.id, pass.passNumber).expect(200);
        expect(looked.body.data).toMatchObject({ valid: false, status: 'gate_closed' });
        expect(looked.body.data.message).toMatch(
          /^Scanning opens on .+ IST, two hours before the start\.$/i,
        );
        expect(looked.body.data.registration.id).toBe(pass.registrationId);

        const admitted = await checkIn(event.id, pass.registrationId, pass.passNumber);
        expect(admitted.status).toBe(409);
        expect((admitted.body as Envelope).error?.message).toMatch(/^Scanning opens /);
        expect(await stamped(pass.registrationId)).toEqual({ status: 'registered', admitted: 0 });
      });

      it('opens two hours before the start', async () => {
        const event = await makeOpenEvent({
          startDate: iso(2 * HOUR - 5 * 60_000),
          endDate: iso(5 * HOUR),
        });
        const pass = await bookedPass(event.id, 'doors');

        const looked = await verify(event.id, pass.passNumber).expect(200);
        expect(looked.body.data).toMatchObject({ valid: true, status: 'valid' });
        await checkIn(event.id, pass.registrationId, pass.passNumber).expect(200);
        expect(await stamped(pass.registrationId)).toEqual({ status: 'attended', admitted: 1 });
      });

      it('refuses once the day the event ended is over', async () => {
        const event = await makeGateEvent();
        const pass = await bookedPass(event.id, 'late');
        await db().execute(sql`
          UPDATE events
             SET start_date = now() - interval '3 days',
                 end_date   = now() - interval '3 days' + interval '4 hours',
                 registration_deadline = NULL
           WHERE id = ${event.id}::uuid
        `);

        const looked = await verify(event.id, pass.passNumber).expect(200);
        expect(looked.body.data).toMatchObject({ valid: false, status: 'gate_closed' });
        expect(looked.body.data.message).toMatch(/^Scanning has closed: this event ended on /);
        expect((await checkIn(event.id, pass.registrationId, pass.passNumber)).status).toBe(409);
        expect(await stamped(pass.registrationId)).toEqual({ status: 'registered', admitted: 0 });
      });

      it('still says, after the event, that someone was admitted and when', async () => {
        const event = await makeGateEvent();
        const pass = await bookedPass(event.id, 'came');
        await checkIn(event.id, pass.registrationId, pass.passNumber).expect(200);
        await db().execute(sql`
          UPDATE events
             SET start_date = now() - interval '3 days',
                 end_date   = now() - interval '3 days' + interval '4 hours',
                 registration_deadline = NULL
           WHERE id = ${event.id}::uuid
        `);

        const looked = await verify(event.id, pass.passNumber).expect(200);
        expect(looked.body.data).toMatchObject({ valid: false, status: 'gate_closed' });
        expect(looked.body.data.message).toMatch(
          /^Scanning has closed: this event ended on .+\. .+ was admitted at \d{1,2}:\d{2} [ap]m IST\.$/i,
        );
      });

      it('refuses for a completed or an unpublished event, even on the day', async () => {
        const event = await makeGateEvent();
        const pass = await bookedPass(event.id, 'done');

        await db().execute(sql`
          UPDATE events SET registration_status = 'completed' WHERE id = ${event.id}::uuid
        `);
        expect((await verify(event.id, pass.passNumber)).body.data).toMatchObject({
          valid: false,
          status: 'gate_closed',
          message: 'This event has been marked completed, so the gate has closed.',
        });
        expect((await checkIn(event.id, pass.registrationId, pass.passNumber)).status).toBe(409);

        await db().execute(sql`
          UPDATE events SET registration_status = 'open', status = 'draft' WHERE id = ${event.id}::uuid
        `);
        expect((await verify(event.id, pass.passNumber)).body.data).toMatchObject({
          valid: false,
          status: 'gate_closed',
        });
        expect((await checkIn(event.id, pass.registrationId, pass.passNumber)).status).toBe(409);
        expect(await stamped(pass.registrationId)).toEqual({ status: 'registered', admitted: 0 });
      });
    });
  });

  /*
    ══════════════════════════════════════════════════════════════════════════
    THE GATE UNDER SIMULTANEOUS ACTIONS (owner, 2026-11-27: "suppose pass A is
    scanned by two staff at the same time … test all this kind of situation").

    Races Promise.all can start are started that way, against the real
    Postgres. Races whose ORDER decides the outcome are forced: the test holds
    the booking's row lock in its own transaction, lets the other request queue
    behind it, then commits — so the result is the same on every run, and the
    old code (which did not lock) fails these tests.
    ══════════════════════════════════════════════════════════════════════════
  */
  describe('the gate under simultaneous actions', () => {
    beforeAll(async () => {
      // Ten requests at once need ONE listening socket. supertest binds an
      // unbound server afresh for each request, and ten binds racing each other
      // reset connections before the app ever sees them.
      const http = app.getHttpServer() as import('node:http').Server;
      if (!http.listening) await new Promise<void>((resolve) => http.listen(0, resolve));
    });

    const scan = (token: string, eventId: string, registrationId: string, passNumber?: string) =>
      request(server)
        .post(`${PREFIX}/admin/events/${eventId}/check-in`)
        .set(auth(token))
        .send({ registrationId, passNumber });

    interface Tx {
      execute(query: unknown): Promise<{ rows?: Record<string, unknown>[] }>;
    }
    const pool = () =>
      app.get<{ db: { transaction<T>(run: (tx: Tx) => Promise<T>): Promise<T> } }>(DATABASE).db;

    /**
     * Hold a booking's row lock until `release()`. `beforeCommit` runs inside
     * the holding transaction — what "the other gate" does while the request
     * under test waits — and commits with it.
     */
    function holdBooking(registrationId: string, beforeCommit: (tx: Tx) => Promise<void>) {
      let release!: () => void;
      const released = new Promise<void>((resolve) => (release = resolve));
      let markLocked!: () => void;
      const locked = new Promise<void>((resolve) => (markLocked = resolve));
      const done = pool().transaction(async (tx) => {
        await tx.execute(
          sql`SELECT id FROM event_registrations WHERE id = ${registrationId}::uuid FOR UPDATE`,
        );
        markLocked();
        await released;
        await beforeCommit(tx);
      });
      return { locked, release, done };
    }

    const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    interface StoredPass {
      passNumber: string;
      checkedInAt?: string | null;
    }

    async function booking(registrationId: string) {
      const result = await db().execute(sql`
        SELECT status, attendees FROM event_registrations WHERE id = ${registrationId}::uuid
      `);
      return result.rows![0] as { status: string; attendees: StoredPass[] };
    }

    async function admissionsLogged(registrationId: string, passNumber: string) {
      const result = await db().execute(sql`
        SELECT count(*)::int AS n
          FROM audit_logs
         WHERE action = 'event.attendance'
           AND new_values->>'registrationId' = ${registrationId}
           AND new_values->>'passNumber' = ${passNumber}
      `);
      return Number(result.rows![0]!.n);
    }

    async function bookOne(eventId: string, label: string, attendeeCount = 1) {
      const donor = await makeDonor(`${label}${randomUUID().slice(0, 4)}`);
      const booked = await request(server)
        .post(`${PREFIX}/events/${eventId}/register`)
        .set(auth(donor.token))
        .send(
          attendeeCount === 1
            ? {}
            : {
                attendeeCount,
                attendees: Array.from({ length: attendeeCount }, (_, index) => ({
                  fullName: `Person ${index + 1}`,
                })),
              },
        )
        .expect(201);
      return {
        donor,
        id: booked.body.data.id as string,
        passNumber: booked.body.data.passNumber as string,
        passes: (booked.body.data.attendees as StoredPass[]).map((pass) => pass.passNumber),
      };
    }

    it('admits a pass once when two staff scan it at the same moment', async () => {
      const event = await makeGateEvent();
      const { id, passNumber } = await bookOne(event.id, 'race-two');

      const [a, b] = await Promise.all([
        scan(staffToken, event.id, id, passNumber),
        scan(otherStaffToken, event.id, id, passNumber),
      ]);

      expect([a.status, b.status]).toEqual([200, 200]);
      const fresh = [a, b].filter((response) => response.body.data.alreadyAttended === false);
      expect(fresh).toHaveLength(1);
      const second = [a, b].find((response) => response.body.data.alreadyAttended === true)!;
      expect(second.body.data.message).toMatch(/already admitted at .+ IST/);

      const stored = await booking(id);
      expect(stored.attendees.filter((pass) => pass.checkedInAt)).toHaveLength(1);
      expect(await admissionsLogged(id, passNumber)).toBe(1);
    }, 60_000);

    it('admits it once when five gates scan it at once', async () => {
      const event = await makeGateEvent();
      const { id, passNumber } = await bookOne(event.id, 'race-five');

      const responses = await Promise.all(
        Array.from({ length: 5 }, (_, index) =>
          scan(index % 2 === 0 ? staffToken : otherStaffToken, event.id, id, passNumber),
        ),
      );

      expect(responses.every((response) => response.status === 200)).toBe(true);
      expect(
        responses.filter((response) => response.body.data.alreadyAttended === false),
      ).toHaveLength(1);
      expect(await admissionsLogged(id, passNumber)).toBe(1);
    }, 60_000);

    it('admits both people on one booking when their passes are scanned at the same moment', async () => {
      const event = await makeGateEvent();
      const { id, passes } = await bookOne(event.id, 'race-pair', 2);

      const [first, second] = await Promise.all([
        scan(staffToken, event.id, id, passes[0]),
        scan(otherStaffToken, event.id, id, passes[1]),
      ]);

      expect(first.body.data.alreadyAttended).toBe(false);
      expect(second.body.data.alreadyAttended).toBe(false);
      // Neither stamp overwrote the other.
      const stored = await booking(id);
      expect(stored.attendees.every((pass) => Boolean(pass.checkedInAt))).toBe(true);
      expect(Math.max(first.body.data.admittedCount, second.body.data.admittedCount)).toBe(2);
    }, 60_000);

    it('never lets a cancel undo an admission made while it waited', async () => {
      const event = await makeGateEvent();
      const { donor, id } = await bookOne(event.id, 'race-cancel');

      // The gate admits the person while the donor's cancel is in flight.
      const gate = holdBooking(id, async (tx) => {
        await tx.execute(sql`
          UPDATE event_registrations
             SET status = 'attended',
                 attended_at = now(),
                 attendees = jsonb_set(attendees, '{0,checkedInAt}', to_jsonb(now()::text)),
                 updated_at = now()
           WHERE id = ${id}::uuid
        `);
      });
      await gate.locked;

      const cancelling = request(server)
        .delete(`${PREFIX}/events/${event.id}/registration`)
        .set(auth(donor.token))
        .send({ reason: 'Plans changed' })
        .then((response) => response);
      await pause(400);
      gate.release();
      await gate.done;

      const response = await cancelling;
      expect(response.status).toBe(409);
      expect((await booking(id)).status).toBe('attended');
      expect(await seatsHeld(event.id)).toBe(1);
    }, 60_000);

    it('keeps the gate’s admission time when the attendance sheet marks the booking at the same moment', async () => {
      const event = await makeOpenEvent();
      const { id } = await bookOne(event.id, 'race-sheet');
      // The sheet records attendance only once an event has started.
      await db().execute(sql`
        UPDATE events
           SET start_date = now() - interval '2 hours',
               end_date   = now() + interval '2 hours',
               registration_deadline = NULL
         WHERE id = ${event.id}::uuid
      `);

      const gateTime = '2026-11-27T04:35:00.000Z';
      const gate = holdBooking(id, async (tx) => {
        await tx.execute(sql`
          UPDATE event_registrations
             SET status = 'attended',
                 attended_at = ${gateTime}::timestamptz,
                 attendees = jsonb_set(attendees, '{0,checkedInAt}', to_jsonb(${gateTime}::text)),
                 updated_at = now()
           WHERE id = ${id}::uuid
        `);
      });
      await gate.locked;

      const marking = request(server)
        .post(`${PREFIX}/admin/events/${event.id}/attendance`)
        .set(auth(otherStaffToken))
        .send({ entries: [{ registrationId: id, status: 'attended' }] })
        .then((response) => response);
      await pause(400);
      gate.release();
      await gate.done;

      expect((await marking).status).toBe(200);
      expect((await booking(id)).attendees[0]!.checkedInAt).toBe(gateTime);
    }, 60_000);

    it('refuses a pass at another event, a cancelled booking and a cancelled event', async () => {
      const event = await makeGateEvent();
      // Inside its own admission window too, so the refusal below is about the
      // booking belonging elsewhere — not about that event's gate being shut.
      const elsewhere = await makeGateEvent();
      const kept = await bookOne(event.id, 'refuse-other');

      // A booking for one event cannot be admitted at another.
      expect((await scan(staffToken, elsewhere.id, kept.id, kept.passNumber)).status).toBe(404);

      // A cancelled booking is refused.
      const cancelled = await bookOne(event.id, 'refuse-cancelled');
      await request(server)
        .delete(`${PREFIX}/events/${event.id}/registration`)
        .set(auth(cancelled.donor.token))
        .send({ reason: 'Cannot come' })
        .expect(200);
      expect((await scan(staffToken, event.id, cancelled.id, cancelled.passNumber)).status).toBe(
        409,
      );

      // A forged pass number finds nobody.
      const forged = await request(server)
        .post(`${PREFIX}/admin/events/${event.id}/verify-pass`)
        .set(auth(staffToken))
        .send({ code: 'SF-EVT-DEADBEEF' })
        .expect(200);
      expect(forged.body.data.status).toBe('not_found');

      // Nobody is admitted to a cancelled event.
      await request(server)
        .patch(`${PREFIX}/admin/events/${event.id}/lifecycle`)
        .set(auth(staffToken))
        .send({ lifecycle: 'cancelled', reason: 'Venue flooded' })
        .expect(200);
      expect((await scan(staffToken, event.id, kept.id, kept.passNumber)).status).toBe(409);
    }, 60_000);

    it('counts the people admitted, in the event list and on the event', async () => {
      const event = await makeGateEvent();
      const group = await bookOne(event.id, 'count-group', 3);
      const single = await bookOne(event.id, 'count-one');

      await Promise.all([
        scan(staffToken, event.id, group.id, group.passes[0]),
        scan(otherStaffToken, event.id, group.id, group.passes[1]),
        scan(staffToken, event.id, single.id, single.passNumber),
      ]);

      const list = await request(server)
        .get(`${PREFIX}/admin/events`)
        .set(auth(staffToken))
        .query({ status: 'all', limit: 100 })
        .expect(200);
      const item = (
        list.body.data.items as { id: string; seatsHeld: number; admitted: number }[]
      ).find((row) => row.id === event.id)!;
      // People, not bookings: four booked, three in.
      expect(item.seatsHeld).toBe(4);
      expect(item.admitted).toBe(3);

      const one = await request(server)
        .get(`${PREFIX}/admin/events/${event.id}`)
        .set(auth(staffToken))
        .expect(200);
      expect(one.body.data.counts.admitted).toBe(3);
    }, 60_000);

    it('lists only the bookings changed since a moment, for other gates to catch up', async () => {
      const event = await makeGateEvent();
      const first = await bookOne(event.id, 'since-a');
      await bookOne(event.id, 'since-b');

      const before = await request(server)
        .get(`${PREFIX}/admin/events/${event.id}/registrations`)
        .set(auth(staffToken))
        .query({ status: 'all', limit: 100 })
        .expect(200);
      const asOf = before.body.data.asOf as string;
      expect(typeof asOf).toBe('string');

      await scan(otherStaffToken, event.id, first.id, first.passNumber).expect(200);

      const changed = await request(server)
        .get(`${PREFIX}/admin/events/${event.id}/registrations`)
        .set(auth(staffToken))
        .query({ status: 'all', limit: 100, updatedSince: asOf })
        .expect(200);
      const ids = (changed.body.data.items as { id: string }[]).map((row) => row.id);
      expect(ids).toEqual([first.id]);
    }, 60_000);

    it('gives one booking when the same person registers twice at the same moment', async () => {
      const event = await makeGateEvent();
      const donor = await makeDonor(`twice-race${randomUUID().slice(0, 4)}`);

      const responses = await Promise.all(
        [0, 1].map(() =>
          request(server)
            .post(`${PREFIX}/events/${event.id}/register`)
            .set(auth(donor.token))
            .send({}),
        ),
      );

      expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
      expect(await seatsHeld(event.id)).toBe(1);
    }, 60_000);

    it('judges at most five of ten verification codes guessed at once, then refuses even the right one', async () => {
      const event = await makeGateEvent();
      const email = `otp-race-${randomUUID().slice(0, 6)}@example.test`;
      await db().execute(sql`
        INSERT INTO otp_codes (identifier, purpose, code_hash, expires_at)
        VALUES (${email}, 'event_registration',
                ${createHash('sha256').update('424242').digest('hex')},
                now() + interval '10 minutes')
      `);

      const guesses = await Promise.all(
        Array.from({ length: 10 }, (_, index) =>
          request(server)
            .post(`${PREFIX}/events/${event.id}/otp/verify`)
            .send({ email, code: String(100000 + index) }),
        ),
      );

      // Every guess was answered, and no more than five were compared.
      expect(guesses.every((response) => [401, 429].includes(response.status))).toBe(true);
      expect(guesses.filter((response) => response.status === 401).length).toBeLessThanOrEqual(5);
      const stored = await db().execute(sql`
        SELECT attempts FROM otp_codes WHERE identifier = ${email}
      `);
      expect(Number(stored.rows![0]!.attempts)).toBe(5);

      // The code is spent: the right one no longer works.
      const right = await request(server)
        .post(`${PREFIX}/events/${event.id}/otp/verify`)
        .send({ email, code: '424242' });
      expect(right.status).toBe(429);
    }, 60_000);
  });
});
