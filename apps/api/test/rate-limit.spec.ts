import { createHash } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { ModulesContainer, Reflector } from '@nestjs/core';
import { sql } from 'drizzle-orm';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { STAFF_GATE_THROTTLE_KEY } from '../src/common/decorators/staff-gate-throttle.decorator.js';
import { DATABASE } from '../src/modules/database/database.module.js';
import { RedisService } from '../src/modules/redis/redis.service.js';
import { CLIENT_IP_HEADER, INTERNAL_AUTH_HEADER } from '@sailent/config';

import {
  PREFIX,
  TEST_PASSWORD,
  TEST_USERS,
  createTestApp,
  devTotpCode,
  errorCode,
  type Envelope,
} from './harness.js';

// Phase 11: the secret the web server presents with a client's address. Set
// before the app is built, because the API reads its config at startup.
const INTERNAL_SECRET = 'internal-secret-for-rate-limit-tests-0123456789';
process.env.INTERNAL_API_SECRET = INTERNAL_SECRET;
// The gate screens' per-phone allowance is offered only with a real signing
// secret (2026-11-28; see ClientThrottlerGuard), as production requires one.
process.env.JWT_ACCESS_SECRET = 'jwt-access-secret-for-rate-limit-tests-0123456789';

/** A documentation-range address, random per run so counters from a previous run cannot interfere. */
function randomClientIp(): string {
  return `198.51.100.${Math.floor(Math.random() * 250) + 1}`;
}

/**
 * Rate limiting, with the real limiter left in place.
 *
 * Every other suite replaces the throttler's storage, because a suite that
 * exercises authorization needs more sessions than five a minute. That makes
 * this file the only place the limits are actually proven — so it is the one
 * that must not be skipped.
 */
describe('Rate limiting (integration)', () => {
  let app: INestApplication;
  let server: unknown;

  beforeAll(async () => {
    app = await createTestApp({ throttling: true });
    server = app.getHttpServer();
  }, 60_000);

  afterAll(async () => {
    await app?.close();
  });

  it('caps staff login attempts, so a password spray is throttled', async () => {
    // The limit is on the ENDPOINT as well as per account, so spraying one
    // password across many accounts is throttled too — that is the attack that
    // per-account limits miss entirely.
    const attempt = (index: number) =>
      request(server)
        .post(`${PREFIX}/auth/staff/login`)
        .send({ email: `sprayed-${index}@sailent.local`, password: 'Password123!' });

    const statuses: number[] = [];
    for (let index = 0; index < 8; index += 1) {
      statuses.push((await attempt(index)).status);
    }

    expect(statuses).toContain(429);
    // The first few must NOT be throttled, or the limit is set too tight to
    // let a person who mistyped their password try again.
    expect(statuses.slice(0, 3).every((status) => status === 401)).toBe(true);
  });

  it('answers a throttled request in the standard envelope, with no framework wording', async () => {
    // Sequential, not Promise.all: supertest binds an ephemeral port per call,
    // and firing a dozen at once resets connections rather than exercising the
    // limiter — the failure looks like a rate-limit bug and is a test bug.
    let throttled: Awaited<ReturnType<typeof request>> | undefined;
    for (let index = 0; index < 12 && !throttled; index += 1) {
      const response = await request(server)
        .post(`${PREFIX}/auth/staff/login`)
        .send({ email: 'flood@sailent.local', password: 'Password123!' });
      if (response.status === 429) throttled = response as never;
    }

    expect(throttled).toBeDefined();

    const body = throttled!.body as Envelope;
    expect(errorCode(body)).toBe('RATE_LIMITED');
    // "ThrottlerException: Too Many Requests" is accurate and useless: a donor
    // does not know what a throttler is, and the class name is ours to keep.
    expect(body.error?.message).not.toMatch(/Exception|Throttler/);
    expect(body.error?.message).toMatch(/too many requests/i);
    expect(body.error?.requestId).toBeTruthy();
  });

  it('sets the standard rate-limit headers so a client can back off politely', async () => {
    const response = await request(server)
      .post(`${PREFIX}/auth/donor/otp/request`)
      .send({ email: 'rate-limit-headers@example.test' });

    expect(response.headers['x-ratelimit-limit']).toBeTruthy();
    expect(response.headers['x-ratelimit-remaining']).toBeTruthy();
  });

  it('caps OTP requests per address in the service, independently of the HTTP limiter', async () => {
    // Defence in depth: the HTTP limiter counts per IP, so it does nothing
    // against a distributed attempt to flood ONE person's inbox with codes.
    const email = 'rate-limit-flood@example.test';
    const database = app.get<{ db: { execute(query: unknown): Promise<unknown> } }>(DATABASE);
    await database.db.execute(sql`DELETE FROM otp_codes WHERE identifier = ${email}`);

    const statuses: number[] = [];
    for (let index = 0; index < 5; index += 1) {
      statuses.push(
        (await request(server).post(`${PREFIX}/auth/donor/otp/request`).send({ email })).status,
      );
    }

    expect(statuses).toContain(429);
    await database.db.execute(sql`DELETE FROM otp_codes WHERE identifier = ${email}`);
  });

  it('does not throttle ordinary public reads at a browsing rate', async () => {
    // A rate limit that fires while a person reads three campaign pages is a
    // bug, not a control.
    const statuses: number[] = [];
    for (let index = 0; index < 15; index += 1) {
      statuses.push((await request(server).get(`${PREFIX}/campaigns`)).status);
    }

    expect(statuses.every((status) => status === 200)).toBe(true);
  });
  /**
   * PER-CLIENT LIMITS (Phase 11).
   *
   * Every browser request arrives through the web server, so the API used to
   * see one address for everybody and every limit was site-wide. The web
   * server now sends the real client address with the internal secret; with
   * the secret, each client has its own bucket, and without it the address is
   * ignored — so forging the header (or X-Forwarded-For) buys nothing.
   */
  describe('limits apply per real client', () => {
    const asClient = (call: request.Test, ip: string) =>
      call.set(INTERNAL_AUTH_HEADER, INTERNAL_SECRET).set(CLIENT_IP_HEADER, ip);

    afterAll(async () => {
      // The sign-in codes the OTP test requested for its throwaway addresses.
      const database = app.get<{ db: { execute(query: unknown): Promise<unknown> } }>(DATABASE);
      await database.db.execute(
        sql`DELETE FROM otp_codes WHERE identifier LIKE 'per-client-%@example.test'`,
      );
    });

    // An empty body: 422 until the limit, 429 after — nothing is created.
    const startDonation = () => request(server).post(`${PREFIX}/donations`).send({});

    it('limits one client without limiting another', async () => {
      const clientA = randomClientIp();
      const clientB = `203.0.113.${Math.floor(Math.random() * 250) + 1}`;

      const statusesA: number[] = [];
      for (let index = 0; index < 11; index += 1) {
        statusesA.push((await asClient(startDonation(), clientA)).status);
      }
      // Ten donation starts a minute: the first ten pass the limiter, the
      // eleventh is refused.
      expect(statusesA.slice(0, 10).every((status) => status !== 429)).toBe(true);
      expect(statusesA[10]).toBe(429);

      // Client B is somebody else, with their own allowance.
      expect((await asClient(startDonation(), clientB)).status).not.toBe(429);
    });

    it('does not let a forged address escape the limit without the secret', async () => {
      // A new spoofed address on every request, in both our header and
      // X-Forwarded-For, but no secret: all of it is ignored and every request
      // counts against the one connecting address.
      const statuses: number[] = [];
      for (let index = 0; index < 12; index += 1) {
        const spoofed = `192.0.2.${index + 1}`;
        statuses.push(
          (
            await startDonation()
              .set(CLIENT_IP_HEADER, spoofed)
              .set(INTERNAL_AUTH_HEADER, 'not-the-secret')
              .set('X-Forwarded-For', spoofed)
          ).status,
        );
      }
      expect(statuses).toContain(429);
    });

    it('limits sign-in codes per client, not for everyone at once', async () => {
      const clientC = randomClientIp();
      const request_ = () =>
        asClient(
          request(server)
            .post(`${PREFIX}/auth/donor/otp/request`)
            .send({ email: `per-client-${Math.random().toString(36).slice(2)}@example.test` }),
          clientC,
        );

      const statuses: number[] = [];
      for (let index = 0; index < 4; index += 1) statuses.push((await request_()).status);
      // Three codes per fifteen minutes per client, unchanged.
      expect(statuses.slice(0, 3).every((status) => status !== 429)).toBe(true);
      expect(statuses[3]).toBe(429);

      // Another client can still ask for a code.
      const otherClient = await asClient(
        request(server)
          .post(`${PREFIX}/auth/donor/otp/request`)
          .send({ email: `per-client-other-${Math.random().toString(36).slice(2)}@example.test` }),
        `203.0.113.${Math.floor(Math.random() * 250) + 1}`,
      );
      expect(otherClient.status).not.toBe(429);
    });

    /*
      The public event registration routes (2026-11-19). An event that does
      not exist answers 404 until the limit and 429 after, so nothing is ever
      sent or created here.
    */
    const noSuchEvent = '00000000-0000-4000-8000-00000000e7e1';

    it('limits event registration codes per client, so one client cannot spray addresses', async () => {
      const client = randomClientIp();
      const ask = (ip: string) =>
        asClient(
          request(server)
            .post(`${PREFIX}/events/${noSuchEvent}/otp/request`)
            .send({ email: `spray-${Math.random().toString(36).slice(2)}@example.test` }),
          ip,
        );

      const statuses: number[] = [];
      for (let index = 0; index < 6; index += 1) statuses.push((await ask(client)).status);
      expect(statuses.slice(0, 5).every((status) => status !== 429)).toBe(true);
      expect(statuses[5]).toBe(429);
      expect((await ask(`203.0.113.${Math.floor(Math.random() * 250) + 1}`)).status).not.toBe(429);
    });

    it('limits code checks, payment orders and guest registrations per client', async () => {
      for (const route of ['otp/verify', 'order', 'public-register']) {
        const client = randomClientIp();
        const statuses: number[] = [];
        for (let index = 0; index < 11; index += 1) {
          statuses.push(
            (
              await asClient(
                request(server).post(`${PREFIX}/events/${noSuchEvent}/${route}`).send({}),
                client,
              )
            ).status,
          );
        }
        expect(
          statuses.slice(0, 10).every((status) => status !== 429),
          route,
        ).toBe(true);
        expect(statuses[10], route).toBe(429);
      }
    });

    /*
      Adding a PAN to a paid donation (owner, 2026-11-27): five a quarter-hour
      per client, on top of the per-donation lock on wrong emails.
    */
    it('limits adding a PAN to a donation to five per client', async () => {
      const client = randomClientIp();
      const statuses: number[] = [];
      for (let index = 0; index < 6; index += 1) {
        statuses.push(
          (
            await asClient(
              request(server).post(`${PREFIX}/donations/DON-ZZZZZZZZ/tax-details`).send({}),
              client,
            )
          ).status,
        );
      }
      expect(statuses.slice(0, 5).every((status) => status !== 429)).toBe(true);
      expect(statuses[5]).toBe(429);
      expect(
        (
          await asClient(
            request(server).post(`${PREFIX}/donations/DON-ZZZZZZZZ/tax-details`).send({}),
            randomClientIp(),
          )
        ).status,
      ).not.toBe(429);
    });
  });

  /**
   * Where the counters actually live.
   *
   * ══════════════════════════════════════════════════════════════════════════
   * The tests above proved the LIMITS. They passed just as well when every
   * counter sat in a per-process Map, which meant a second API instance
   * silently doubled every one of them and nothing reported it.
   *
   * These two assert the storage, because that is the part that was wrong and
   * the part no behavioural test can see from one process.
   * ══════════════════════════════════════════════════════════════════════════
   */
  /*
    THE GATE SCREENS COUNT PER SIGNED-IN PHONE (owner, 2026-11-28).

    On the five routes the gate screens call, a verified staff token is
    counted against its own session (one signed-in phone), 600 a minute per
    route, instead of against the venue's one Wi-Fi address. Anything that is
    not a valid staff sign-in stays on the address's 100.
  */
  describe('the gate screens count per signed-in phone', () => {
    const RUN = Math.floor(Math.random() * 250) + 1;
    let n = 0;
    /** An address unique to this run and this call (the benchmarking range). */
    const freshAddress = () => `198.18.${RUN}.${++n}`;
    const from = (call: request.Test, ip: string) =>
      call.set(INTERNAL_AUTH_HEADER, INTERNAL_SECRET).set(CLIENT_IP_HEADER, ip);

    let phoneA = '';
    let phoneB = '';

    /** A staff sign-in from its own address (sign-in stays at 5 a minute per address). */
    async function signIn(): Promise<string> {
      const response = await from(
        request(server)
          .post(`${PREFIX}/auth/staff/login`)
          .send({ email: TEST_USERS.staff, password: TEST_PASSWORD, totpCode: devTotpCode() }),
        freshAddress(),
      );
      expect(response.status).toBe(200);
      return (response.body as Envelope<{ accessToken: string }>).data!.accessToken;
    }

    const hub = (token: string, ip: string) =>
      from(
        request(server)
          .get(`${PREFIX}/admin/events?limit=1`)
          .set('Authorization', `Bearer ${token}`),
        ip,
      );

    beforeAll(async () => {
      // Requests fired together need one listening socket.
      const http = app.getHttpServer() as import('node:http').Server;
      if (!http.listening) await new Promise<void>((resolve) => http.listen(0, resolve));
      phoneA = await signIn();
      phoneB = await signIn();
    });

    async function inBatches(count: number, send: () => request.Test): Promise<number[]> {
      const statuses: number[] = [];
      for (let start = 0; start < count; start += 10) {
        const batch = await Promise.all(
          Array.from({ length: Math.min(10, count - start) }, () => send()),
        );
        statuses.push(...batch.map((response) => response.status));
      }
      return statuses;
    }

    it('lets a busy gate on one Wi-Fi through: 160 gate requests in a minute from one phone', async () => {
      const venue = freshAddress();
      const statuses = await inBatches(160, () => hub(phoneA, venue));
      expect(statuses.filter((status) => status !== 200)).toEqual([]);
    });

    it('gives each signed-in phone its own allowance, and refuses only the phone that used it up', async () => {
      const venue = freshAddress();
      const { sid } = jwt.decode(phoneA) as { sid: string };
      const key = createHash('sha256')
        .update(`AdminEventsController-list-default-staff-session:${sid}`)
        .digest('hex');
      // 599 already counted this minute for phone A on the hub's route.
      await app.get(RedisService).getClient().set(`throttle:default:${key}`, '599', 'PX', 60_000);

      expect((await hub(phoneA, venue)).status).toBe(200); // the 600th
      const refused = await hub(phoneA, venue); // the 601st
      expect(refused.status).toBe(429);
      expect(errorCode(refused.body as Envelope)).toBe('RATE_LIMITED');
      // No limit headers on this allowance: they would show whether a token verifies.
      expect(refused.headers['x-ratelimit-limit']).toBeUndefined();

      // The other phone, on the same account and the same Wi-Fi, is unaffected.
      expect((await hub(phoneB, venue)).status).toBe(200);
    });

    it('counts a token that does not verify per address, and refuses it at 100', async () => {
      const venue = freshAddress();
      const forged = jwt.sign(
        { sub: 'someone', aud: 'staff', sid: 'forged-session' },
        'not-the-api-key-0123456789abcdef0123456789',
        { algorithm: 'HS256', expiresIn: '15m' },
      );
      const statuses = await inBatches(100, () => hub('not-a-token', venue));
      expect(statuses.every((status) => status === 401)).toBe(true);
      // The forged one shares the same address budget, now spent.
      expect((await hub(forged, venue)).status).toBe(429);
    });

    it('keeps 100 a minute per address on every other route, staff included', async () => {
      const venue = freshAddress();
      const transitions = () =>
        from(
          request(server)
            .get(`${PREFIX}/admin/events/transitions`)
            .set('Authorization', `Bearer ${phoneA}`),
          venue,
        );
      const statuses = await inBatches(100, transitions);
      expect(statuses.every((status) => status === 200)).toBe(true);
      expect((await transitions()).status).toBe(429);
    });

    it('offers the allowance on the five gate routes and nowhere else', () => {
      const reflector = app.get(Reflector);
      const marked: string[] = [];
      for (const module of app.get(ModulesContainer).values()) {
        for (const wrapper of module.controllers.values()) {
          const controller = wrapper.metatype as (new (...args: never[]) => unknown) | null;
          if (!controller) continue;
          for (const name of Object.getOwnPropertyNames(controller.prototype)) {
            if (name === 'constructor') continue;
            const method = (controller.prototype as Record<string, unknown>)[name];
            if (typeof method !== 'function') continue;
            // Class-level metadata counts too: a marked class would mark every handler.
            if (
              reflector.getAllAndOverride<boolean>(STAFF_GATE_THROTTLE_KEY, [method, controller])
            ) {
              marked.push(`${controller.name}.${name}`);
            }
          }
        }
      }
      expect(marked.sort()).toEqual([
        'AdminEventsController.checkInPass',
        'AdminEventsController.get',
        'AdminEventsController.list',
        'AdminEventsController.listRegistrations',
        'AdminEventsController.verifyPass',
      ]);
    });
  });

  describe('counters are shared, not per-process', () => {
    it('writes the limiter state to REDIS', async () => {
      const redis = app.get(RedisService).getClient();
      const stale = (await redis.keys('throttle:*')).slice(0, 1000);
      // DEL with no keys is a Redis error, and a clean test Redis has none.
      if (stale.length > 0) await redis.del(...stale);

      await request(server)
        .post(`${PREFIX}/auth/staff/login`)
        .send({ email: 'storage-probe@sailent.local', password: 'Password123!' });

      const keys = await redis.keys('throttle:*');
      // With the in-process Map this array is empty however many requests run.
      expect(keys.length).toBeGreaterThan(0);
    });

    it('keeps the throttler namespace clear of BullMQ keys', async () => {
      // One Redis serves queues and limits. A collision would either lose a job
      // or lift a limit, and neither would be obvious.
      const redis = app.get(RedisService).getClient();
      const keys = await redis.keys('throttle:*');
      expect(keys.every((key) => !key.includes('bull'))).toBe(true);
    });
  });
});
