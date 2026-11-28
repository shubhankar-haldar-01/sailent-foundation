import { createHash, randomUUID } from 'node:crypto';

import type { INestApplication } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { CLIENT_IP_HEADER, INTERNAL_AUTH_HEADER } from '@sailent/config';
import type { AuthenticatedActor } from '@sailent/types';

import { PasswordService } from '../src/modules/auth/password.service.js';
import { StaffAccountService } from '../src/modules/auth/staff-account.service.js';
import { TokenService } from '../src/modules/auth/token.service.js';
import { DATABASE } from '../src/modules/database/database.module.js';
import { QueueService } from '../src/modules/queue/queue.service.js';
import { UsersService } from '../src/modules/users/users.service.js';
import {
  TEST_PASSWORD,
  TEST_USERS,
  PREFIX,
  createTestApp,
  devTotpCode,
  type Envelope,
} from './harness.js';

// The internal secret, so the trusted-address tests can vouch for a client.
// Set before the app is built, because the API reads its config at startup.
const INTERNAL_SECRET = 'internal-secret-for-account-security-tests-0123';
process.env.INTERNAL_API_SECRET = INTERNAL_SECRET;

/** Every fixture address is on this domain, so cleanup touches nothing else. */
const DOMAIN = 'security.test';
const address = (key: string) => `${key}-${randomUUID().slice(0, 8)}@${DOMAIN}`;

/**
 * Phase 12 — accounts, authentication and security hardening, end to end.
 *
 * Sign-in codes only for donor addresses, one spelling of an email address,
 * verified email changes, checkout that cannot rewrite somebody else's record,
 * atomic refresh rotation, logout,
 * authentication audit events, audit addresses that cannot be spoofed, and the
 * donor tax id encrypted at rest.
 */
describe('Account and authentication security (integration)', () => {
  let app: INestApplication;
  let server: unknown;

  type Db = { db: { execute(q: unknown): Promise<{ rows: Record<string, unknown>[] }> } };
  const db = () => app.get<Db>(DATABASE).db;

  beforeAll(async () => {
    app = await createTestApp();
    server = app.getHttpServer();
  }, 60_000);

  afterAll(async () => {
    const mine = sql`(SELECT id FROM donors WHERE email LIKE ${'%@' + DOMAIN})`;
    await db().execute(sql`DELETE FROM sessions WHERE donor_id IN ${mine}`);
    await db().execute(
      sql`DELETE FROM donation_items WHERE donation_id IN (SELECT id FROM donations WHERE donor_id IN ${mine})`,
    );
    await db().execute(
      sql`DELETE FROM payments WHERE donation_id IN (SELECT id FROM donations WHERE donor_id IN ${mine})`,
    );
    await db().execute(sql`DELETE FROM donations WHERE donor_id IN ${mine}`);
    await db().execute(sql`DELETE FROM donors WHERE email LIKE ${'%@' + DOMAIN}`);
    await db().execute(sql`DELETE FROM volunteers WHERE email LIKE ${'%@' + DOMAIN}`);
    await db().execute(sql`DELETE FROM otp_codes WHERE identifier LIKE ${'%@' + DOMAIN}`);
    // Throwaway staff accounts: their reset links, then the accounts. Sessions
    // and role grants cascade; audit entries keep no foreign key.
    await db().execute(sql`
      DELETE FROM otp_codes
       WHERE identifier IN (SELECT 'staff:' || id FROM users WHERE email LIKE ${'%@' + DOMAIN})
    `);
    await db().execute(sql`DELETE FROM users WHERE email LIKE ${'%@' + DOMAIN}`);
    await app?.close();
  });

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  /** A code the test knows, written as the service would (it stores only a hash). */
  async function plantCode(identifier: string, purpose: string, code = '424242') {
    await db().execute(sql`
      INSERT INTO otp_codes (identifier, purpose, code_hash, expires_at)
      VALUES (${identifier}, ${purpose}, ${createHash('sha256').update(code).digest('hex')},
              now() + interval '10 minutes')
    `);
    return code;
  }

  async function donorAccount(key: string) {
    const email = address(key);
    const [row] = (
      await db().execute(sql`
        INSERT INTO donors (donor_code, email, first_name, last_name, phone)
        VALUES (${'DNR-SEC-' + randomUUID().slice(0, 8)}, ${email}, 'Original', 'Name', '9811199999')
        RETURNING id
      `)
    ).rows;
    const code = await plantCode(email, 'donor_login');
    const signedIn = await request(server)
      .post(`${PREFIX}/auth/donor/otp/verify`)
      .send({ email, code })
      .expect(200);
    const data = (signedIn.body as Envelope<{ accessToken: string; refreshToken: string }>).data!;
    return { id: row!.id as string, email, token: data.accessToken, refresh: data.refreshToken };
  }

  async function staffSession() {
    const response = await request(server)
      .post(`${PREFIX}/auth/staff/login`)
      .send({ email: TEST_USERS.superAdmin, password: TEST_PASSWORD, totpCode: devTotpCode() })
      .expect(200);
    return (response.body as Envelope<{ accessToken: string; refreshToken: string }>).data!;
  }

  const lastAudit = async (action: string) =>
    (
      await db().execute(sql`
        SELECT action, entity_id, user_id, ip_address, new_values, old_values
          FROM audit_logs WHERE action = ${action}
         ORDER BY created_at DESC LIMIT 1
      `)
    ).rows[0];

  // =========================================================================
  describe('sign-in codes go only to donor addresses', () => {
    /*
      DONORS ONLY (2026-11-22). Phase 12 sent codes to an address held only on
      a live volunteer record. The volunteer programme was removed and its
      tables kept, unused — so a row there must no longer be a way to receive
      mail from this endpoint, and the answer must not differ from a stranger's.
    */
    it('sends no code to an address held only on a volunteer record — and says the same', async () => {
      const email = address('volunteer-only');
      // 'applied' is a live record: the old fallback sent a code to it.
      await db().execute(sql`
        INSERT INTO volunteers (first_name, last_name, email, phone, status)
        VALUES ('Vee', 'Lunteer', ${email},
                ${'98' + String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}, 'applied')
      `);

      const enqueue = vi.spyOn(app.get(QueueService), 'enqueue');
      const response = await request(server)
        .post(`${PREFIX}/auth/donor/otp/request`)
        .send({ email: email.toUpperCase() })
        .expect(200);
      expect((response.body as Envelope<{ sent: boolean }>).data).toEqual({ sent: true });
      expect(enqueue.mock.calls.some(([, name]) => name === 'donor.login_code')).toBe(false);
      enqueue.mockRestore();
    });

    it('still sends nothing to an address it holds no record of — and says the same', async () => {
      const enqueue = vi.spyOn(app.get(QueueService), 'enqueue');
      const response = await request(server)
        .post(`${PREFIX}/auth/donor/otp/request`)
        .send({ email: address('stranger') })
        .expect(200);
      expect((response.body as Envelope<{ sent: boolean }>).data).toEqual({ sent: true });
      expect(enqueue.mock.calls.some(([, name]) => name === 'donor.login_code')).toBe(false);
      enqueue.mockRestore();
    });
  });

  // =========================================================================
  describe('one spelling of an email address', () => {
    it('signs staff in however the address is capitalised or spaced', async () => {
      await request(server)
        .post(`${PREFIX}/auth/staff/login`)
        .send({
          email: `  ${TEST_USERS.superAdmin.toUpperCase()}  `,
          password: TEST_PASSWORD,
          totpCode: devTotpCode(),
        })
        .expect(200);
    });
  });

  // =========================================================================
  describe('changing an email address', () => {
    it('no longer changes the address on a plain profile update', async () => {
      const donor = await donorAccount('patch-email');
      const response = await request(server)
        .patch(`${PREFIX}/me`)
        .set(auth(donor.token))
        .send({ email: address('hijack') });
      expect(response.status).toBe(422);
      const me = await request(server).get(`${PREFIX}/me`).set(auth(donor.token)).expect(200);
      expect((me.body as Envelope<{ email: string }>).data!.email).toBe(donor.email);
    });

    it('changes it only after the code sent to the new address is entered', async () => {
      const donor = await donorAccount('change');
      const next = address('new');

      const enqueue = vi.spyOn(app.get(QueueService), 'enqueue');
      await request(server)
        .post(`${PREFIX}/me/email/change`)
        .set(auth(donor.token))
        .send({ email: next.toUpperCase() })
        .expect(200);
      // The code goes to the NEW address.
      const sent = enqueue.mock.calls.find(([, name]) => name === 'donor.login_code');
      expect(sent?.[2]).toMatchObject({ email: next, purpose: 'email_change' });
      enqueue.mockRestore();

      // Not yet changed.
      let me = await request(server).get(`${PREFIX}/me`).set(auth(donor.token)).expect(200);
      expect((me.body as Envelope<{ email: string }>).data!.email).toBe(donor.email);

      // A wrong code changes nothing.
      const identifier = `email_change:${donor.id}:${next}`;
      await plantCode(identifier, 'email_change', '111111');
      await request(server)
        .post(`${PREFIX}/me/email/verify`)
        .set(auth(donor.token))
        .send({ email: next, code: '222222' })
        .expect(401);

      await request(server)
        .post(`${PREFIX}/me/email/verify`)
        .set(auth(donor.token))
        .send({ email: next, code: '111111' })
        .expect(200);
      me = await request(server).get(`${PREFIX}/me`).set(auth(donor.token)).expect(200);
      expect((me.body as Envelope<{ email: string }>).data!.email).toBe(next);

      const audited = await lastAudit('donor.email_change_verified');
      expect(audited?.entity_id).toBe(donor.id);
    });

    it("refuses another account's code, and an address that is already taken", async () => {
      const alice = await donorAccount('alice');
      const bob = await donorAccount('bob');
      const next = address('wanted');

      // A code issued for Alice's change cannot finish one on Bob's account.
      await plantCode(`email_change:${alice.id}:${next}`, 'email_change', '333333');
      await request(server)
        .post(`${PREFIX}/me/email/verify`)
        .set(auth(bob.token))
        .send({ email: next, code: '333333' })
        .expect(401);

      // Bob proves he owns Alice's address — it is still Alice's.
      await plantCode(`email_change:${bob.id}:${alice.email}`, 'email_change', '444444');
      const taken = await request(server)
        .post(`${PREFIX}/me/email/verify`)
        .set(auth(bob.token))
        .send({ email: alice.email, code: '444444' });
      expect(taken.status).toBe(409);
    });
  });

  // =========================================================================
  describe('guest checkout', () => {
    it("never rewrites an existing donor's name or phone", async () => {
      const donor = await donorAccount('guest');
      const campaign = (
        await db().execute(sql`SELECT slug FROM campaigns WHERE slug = 'school-kits-jharkhand'`)
      ).rows[0]!.slug as string;

      // No Razorpay keys in this suite, so the order call fails AFTER the
      // donation (and the donor lookup) committed — exactly the path at issue.
      await request(server)
        .post(`${PREFIX}/donations`)
        .send({
          campaignSlug: campaign,
          items: [],
          customAmount: 50_000,
          donor: { name: 'Someone Else', email: donor.email.toUpperCase(), phone: '9811100999' },
        });

      const row = (
        await db().execute(
          sql`SELECT first_name, last_name, phone FROM donors WHERE id = ${donor.id}::uuid`,
        )
      ).rows[0]!;
      expect(row).toMatchObject({ first_name: 'Original', last_name: 'Name', phone: '9811199999' });
    });
  });

  // =========================================================================
  describe('refresh tokens and logout', () => {
    it('lets only one of two simultaneous refreshes with the same token succeed', async () => {
      const donor = await donorAccount('race');
      const [a, b] = await Promise.all([
        request(server).post(`${PREFIX}/auth/refresh`).send({ refreshToken: donor.refresh }),
        request(server).post(`${PREFIX}/auth/refresh`).send({ refreshToken: donor.refresh }),
      ]);
      const statuses = [a.status, b.status].sort();
      expect(statuses).toEqual([200, 401]);

      // The loser was treated as a replay: the family is revoked and audited.
      const audited = await lastAudit('auth.refresh_reuse_detected');
      expect(audited).toBeTruthy();
    });

    it('stops the access token working the moment its session is logged out', async () => {
      const staff = await staffSession();
      await request(server).get(`${PREFIX}/auth/me`).set(auth(staff.accessToken)).expect(200);

      await request(server)
        .post(`${PREFIX}/auth/logout`)
        .send({ refreshToken: staff.refreshToken })
        .expect((response) => expect(response.status).toBeLessThan(300));

      await request(server).get(`${PREFIX}/auth/me`).set(auth(staff.accessToken)).expect(401);
      await request(server)
        .post(`${PREFIX}/auth/refresh`)
        .send({ refreshToken: staff.refreshToken })
        .expect(401);
    });
  });

  // =========================================================================
  describe('authentication audit events', () => {
    it('records a failed staff sign-in without the password', async () => {
      await request(server)
        .post(`${PREFIX}/auth/staff/login`)
        .send({ email: TEST_USERS.superAdmin, password: 'definitely-wrong-password' })
        .expect(401);
      const audited = await lastAudit('auth.staff.login_failed');
      expect(audited?.new_values).toMatchObject({ reason: 'wrong_password' });
      expect(JSON.stringify(audited)).not.toContain('definitely-wrong-password');
    });

    it('records a failed sign-in code without the code or the address', async () => {
      const email = address('otp-fail');
      await plantCode(email, 'donor_login', '555555');
      await request(server)
        .post(`${PREFIX}/auth/donor/otp/verify`)
        .send({ email, code: '666666' })
        .expect(401);
      const audited = await lastAudit('auth.donor.otp_failed');
      const text = JSON.stringify(audited);
      expect(text).toContain('wrong_code');
      expect(text).not.toContain('666666');
      expect(text).not.toContain(email);
    });

    it('records successful sign-ins and logouts', async () => {
      const staff = await staffSession();
      expect(await lastAudit('auth.staff.login_succeeded')).toBeTruthy();
      await request(server)
        .post(`${PREFIX}/auth/logout`)
        .send({ refreshToken: staff.refreshToken });
      const logout = await lastAudit('auth.logout');
      expect(JSON.stringify(logout)).not.toContain(staff.refreshToken);
    });
  });

  // =========================================================================
  describe('audited addresses cannot be spoofed', () => {
    it('ignores X-Forwarded-For when recording who signed in', async () => {
      await request(server)
        .post(`${PREFIX}/auth/staff/login`)
        .set('X-Forwarded-For', '203.0.113.66')
        .send({ email: TEST_USERS.superAdmin, password: TEST_PASSWORD, totpCode: devTotpCode() })
        .expect(200);
      const audited = await lastAudit('auth.staff.login_succeeded');
      expect(audited?.ip_address).not.toBe('203.0.113.66');
    });

    it('records the address the web server vouched for, with the internal secret', async () => {
      await request(server)
        .post(`${PREFIX}/auth/staff/login`)
        .set(INTERNAL_AUTH_HEADER, INTERNAL_SECRET)
        .set(CLIENT_IP_HEADER, '198.51.100.23')
        .send({ email: TEST_USERS.superAdmin, password: TEST_PASSWORD, totpCode: devTotpCode() })
        .expect(200);
      expect((await lastAudit('auth.staff.login_succeeded'))?.ip_address).toBe('198.51.100.23');
    });

    it('ignores a vouched-for address without the right secret', async () => {
      await request(server)
        .post(`${PREFIX}/auth/staff/login`)
        .set(INTERNAL_AUTH_HEADER, 'not-the-secret')
        .set(CLIENT_IP_HEADER, '198.51.100.99')
        .send({ email: TEST_USERS.superAdmin, password: TEST_PASSWORD, totpCode: devTotpCode() })
        .expect(200);
      expect((await lastAudit('auth.staff.login_succeeded'))?.ip_address).not.toBe('198.51.100.99');
    });
  });

  // =========================================================================
  describe('the donor tax id (PAN)', () => {
    it('is stored encrypted, shown masked to the donor, and never echoed in full', async () => {
      // A PAN no other spec uses: a PAN belongs to one donor (a unique index),
      // and me.spec gives ABCDE1234F to its own donor while this file runs.
      const donor = await donorAccount('pan');
      const response = await request(server)
        .patch(`${PREFIX}/me`)
        .set(auth(donor.token))
        .send({ taxIdType: 'pan', taxIdNumber: 'secty4321k' })
        .expect(200);

      const body = (response.body as Envelope<{ hasTaxId: boolean; taxIdNumberMasked: string }>)
        .data!;
      expect(body.hasTaxId).toBe(true);
      expect(body.taxIdNumberMasked).toBe('XXXXXX321K');
      expect(JSON.stringify(response.body)).not.toContain('SECTY4321K');

      const stored = (
        await db().execute(sql`SELECT tax_id_number FROM donors WHERE id = ${donor.id}::uuid`)
      ).rows[0]!.tax_id_number as string;
      expect(stored.startsWith('enc:v1:')).toBe(true);
      expect(stored).not.toContain('SECTY4321K');
    });

    it('shows the full number only to staff allowed to read sensitive donor data', async () => {
      const donor = await donorAccount('pan-admin');
      await request(server)
        .patch(`${PREFIX}/me`)
        .set(auth(donor.token))
        .send({ taxIdType: 'pan', taxIdNumber: 'FGHIJ5678K' })
        .expect(200);
      const staff = await staffSession();
      const detail = await request(server)
        .get(`${PREFIX}/admin/donors/${donor.id}`)
        .set(auth(staff.accessToken))
        .expect(200);
      expect((detail.body as Envelope<{ taxIdNumber: string }>).data!.taxIdNumber).toBe(
        'FGHIJ5678K',
      );
    });
  });

  /*
    ══════════════════════════════════════════════════════════════════════════
    SIGN-IN, RE-ENTRY AND SESSIONS UNDER SIMULTANEOUS REQUESTS (owner,
    2026-11-28: "go ahead with all", approving the plan for point 7).

    Every account here is a throwaway on the test domain, so parallel spec
    files never lock each other out. Bursts are fired together on one
    listening socket. Races whose ORDER decides the outcome are forced: the
    test holds the password check, or holds a transaction open just before it
    commits, waits until the other request is queued behind it in Postgres,
    then lets go — so the result is the same on every run.
    ══════════════════════════════════════════════════════════════════════════
  */
  describe('staff accounts under simultaneous requests', () => {
    const WRONG = 'not-the-password-at-all';
    const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    interface Tx {
      execute(query: unknown): Promise<{ rows: Record<string, unknown>[] }>;
    }
    type Transaction = <T>(run: (tx: Tx) => Promise<T>, config?: unknown) => Promise<T>;
    const database = () => app.get<{ db: { transaction: Transaction } }>(DATABASE).db;

    beforeAll(async () => {
      // Requests fired together need ONE listening socket: supertest binds an
      // unbound server afresh for each request, and binds racing each other
      // reset connections before the app sees them.
      const http = app.getHttpServer() as import('node:http').Server;
      if (!http.listening) await new Promise<void>((resolve) => http.listen(0, resolve));
    });

    async function staffMember(key: string, status: 'active' | 'suspended' = 'active') {
      const email = address(key);
      const hash = await app.get(PasswordService).hash(TEST_PASSWORD);
      const [row] = (
        await db().execute(sql`
          INSERT INTO users (email, first_name, last_name, status, password_hash,
                             email_verified_at, totp_enabled)
          VALUES (${email}, 'Gate', 'Volunteer', ${status}, ${hash}, now(), false)
          RETURNING id
        `)
      ).rows;
      return { id: row!.id as string, email };
    }

    const login = (email: string, password: string) =>
      request(server).post(`${PREFIX}/auth/staff/login`).send({ email, password });

    async function signIn(member: { email: string }) {
      const response = await login(member.email, TEST_PASSWORD).expect(200);
      return (response.body as Envelope<{ accessToken: string; refreshToken: string }>).data!;
    }

    const reauth = (token: string, password: string) =>
      request(server).post(`${PREFIX}/auth/reauth`).set(auth(token)).send({ password });
    const refresh = (refreshToken: string) =>
      request(server).post(`${PREFIX}/auth/refresh`).send({ refreshToken });
    const me = (token: string) => request(server).get(`${PREFIX}/auth/me`).set(auth(token));

    async function account(id: string) {
      const [row] = (
        await db().execute(sql`
          SELECT failed_login_count, locked_until, locked_until > now() AS locked
            FROM users WHERE id = ${id}::uuid
        `)
      ).rows;
      return { count: Number(row!.failed_login_count), locked: row!.locked === true };
    }

    async function liveSessions(userId: string) {
      const [row] = (
        await db().execute(sql`
          SELECT count(*)::int AS n FROM sessions
           WHERE user_id = ${userId}::uuid AND revoked_at IS NULL
        `)
      ).rows;
      return Number(row!.n);
    }

    async function familyOf(refreshToken: string) {
      const hash = app.get(TokenService).hashRefreshToken(refreshToken);
      const [row] = (
        await db().execute(sql`SELECT token_family FROM sessions WHERE token_hash = ${hash}`)
      ).rows;
      return row!.token_family as string;
    }

    async function liveInFamily(family: string) {
      const [row] = (
        await db().execute(sql`
          SELECT count(*)::int AS n FROM sessions
           WHERE token_family = ${family}::uuid AND revoked_at IS NULL
        `)
      ).rows;
      return Number(row!.n);
    }

    /** Audit entries of one action about one account. */
    async function audited(action: string, entityId: string) {
      const [row] = (
        await db().execute(sql`
          SELECT count(*)::int AS n FROM audit_logs
           WHERE action = ${action} AND entity_id = ${entityId}::uuid
        `)
      ).rows;
      return Number(row!.n);
    }

    /** Counts every password check the app makes from now; `stop()` returns the count. */
    function countPasswordChecks() {
      const spy = vi.spyOn(app.get(PasswordService), 'verify');
      return {
        stop: () => {
          // Read before restoring: restoring clears the recorded calls.
          const calls = spy.mock.calls.length;
          spy.mockRestore();
          return calls;
        },
      };
    }

    /** Stops the next password check until `release()`, then runs the real one. */
    function holdNextPasswordCheck() {
      const passwords = app.get(PasswordService);
      const real = passwords.verify.bind(passwords);
      let release!: () => void;
      const released = new Promise<void>((resolve) => (release = resolve));
      let markReached!: () => void;
      const reached = new Promise<void>((resolve) => (markReached = resolve));
      const spy = vi.spyOn(passwords, 'verify').mockImplementationOnce(async (hash, plain) => {
        markReached();
        await released;
        return real(hash, plain);
      });
      return { reached, release, restore: () => spy.mockRestore() };
    }

    /**
     * Holds the app's `which`-th transaction from now open, after its last
     * statement and before its commit, until `release()`. `held` resolves with
     * its backend pid, for `waitUntilQueuedBehind`.
     */
    function holdTransaction(which: number) {
      const db = database();
      const real = db.transaction.bind(db) as Transaction;
      let calls = 0;
      let release!: () => void;
      const released = new Promise<void>((resolve) => (release = resolve));
      let markHeld!: (pid: number) => void;
      const held = new Promise<number>((resolve) => (markHeld = resolve));
      const spy = vi.spyOn(db, 'transaction').mockImplementation(((
        run: (tx: Tx) => Promise<unknown>,
        config?: unknown,
      ) => {
        calls += 1;
        if (calls !== which) return real(run, config);
        return real(async (tx) => {
          const result = await run(tx);
          const { rows } = await tx.execute(sql`SELECT pg_backend_pid() AS pid`);
          markHeld(Number(rows[0]!.pid));
          await released;
          return result;
        }, config);
      }) as Transaction);
      return { held, release, restore: () => spy.mockRestore() };
    }

    /** Resolves once some other backend is waiting on a lock that `pid` holds. */
    async function waitUntilQueuedBehind(pid: number) {
      const until = Date.now() + 10_000;
      for (;;) {
        const [row] = (
          await db().execute(sql`
            SELECT count(*)::int AS n FROM pg_stat_activity
             WHERE ${pid}::int = ANY(pg_blocking_pids(pid))
          `)
        ).rows;
        if (Number(row!.n) > 0) return;
        if (Date.now() > until) throw new Error(`Nothing queued behind backend ${pid}.`);
        await pause(20);
      }
    }

    async function superAdminActor(): Promise<AuthenticatedActor> {
      const [row] = (
        await db().execute(
          sql`SELECT id FROM users WHERE lower(btrim(email)) = ${TEST_USERS.superAdmin}`,
        )
      ).rows;
      return {
        id: row!.id as string,
        audience: 'staff',
        permissions: [],
        sessionId: randomUUID(),
      };
    }

    async function suspend(id: string) {
      await app.get(UsersService).setStatus(id, 'suspended', 'Test', await superAdminActor(), {});
    }

    /** A reset link's token, as the email job would carry it. */
    async function resetLink(email: string) {
      const enqueue = vi.spyOn(app.get(QueueService), 'enqueue');
      await app.get(StaffAccountService).requestPasswordReset(email, {});
      const call = enqueue.mock.calls.find(([, name]) => name === 'staff.password_reset');
      enqueue.mockRestore();
      return (call![2] as { token: string }).token;
    }

    // -----------------------------------------------------------------------
    describe('password guessing never gets more than five tries', () => {
      it('checks at most five of ten wrong passwords sent at once, and locks the account', async () => {
        const member = await staffMember('burst');
        const checks = countPasswordChecks();
        const responses = await Promise.all(
          Array.from({ length: 10 }, () => login(member.email, WRONG).then((r) => r)),
        );
        const checked = checks.stop();

        const statuses = responses.map((response) => response.status).sort();
        expect(statuses).toEqual([401, 401, 401, 401, 401, 429, 429, 429, 429, 429]);
        expect(checked).toBe(5);
        expect(await account(member.id)).toEqual({ count: 5, locked: true });
        expect(await audited('auth.staff.locked', member.id)).toBe(1);

        // The refused ones say so, without a word about the password.
        const refused = responses.find((response) => response.status === 429)!;
        expect((refused.body as Envelope).error?.message).toBe(
          'Too many failed attempts. Try again in a few minutes.',
        );

        // Some minutes later the right password is still refused...
        await db().execute(sql`
          UPDATE users SET locked_until = now() + interval '10 minutes' WHERE id = ${member.id}::uuid
        `);
        await login(member.email, TEST_PASSWORD).expect(429);

        // ...and once the lock has ended, it works and clears the count.
        await db().execute(sql`
          UPDATE users SET locked_until = now() - interval '1 second' WHERE id = ${member.id}::uuid
        `);
        await login(member.email, TEST_PASSWORD).expect(200);
        expect(await account(member.id)).toEqual({ count: 0, locked: false });
      }, 30_000);

      it('signs in after four mistakes, with nothing left counted', async () => {
        const member = await staffMember('four-then-right');
        for (let attempt = 0; attempt < 4; attempt += 1) {
          await login(member.email, WRONG).expect(401);
        }
        expect(await account(member.id)).toEqual({ count: 4, locked: false });

        await login(member.email, TEST_PASSWORD).expect(200);
        expect(await account(member.id)).toEqual({ count: 0, locked: false });
        expect(await audited('auth.staff.locked', member.id)).toBe(0);
      });

      it('locks again on the first wrong password after a lock ends', async () => {
        const member = await staffMember('relock');
        await db().execute(sql`
          UPDATE users SET failed_login_count = 5, locked_until = now() - interval '1 second'
           WHERE id = ${member.id}::uuid
        `);
        await login(member.email, WRONG).expect(401);
        expect(await account(member.id)).toEqual({ count: 6, locked: true });
        expect(await audited('auth.staff.locked', member.id)).toBe(1);
      });

      it('unlocks at once when an administrator clears the lock by hand', async () => {
        const member = await staffMember('hand-unlock');
        await db().execute(sql`
          UPDATE users SET failed_login_count = 5, locked_until = now() + interval '10 minutes'
           WHERE id = ${member.id}::uuid
        `);
        await login(member.email, TEST_PASSWORD).expect(429);

        await db().execute(sql`UPDATE users SET locked_until = NULL WHERE id = ${member.id}::uuid`);
        await login(member.email, TEST_PASSWORD).expect(200);
        expect(await account(member.id)).toEqual({ count: 0, locked: false });
      });

      it('lets in colleagues signing in to one shared account at the same moment', async () => {
        // Eight at once: five tries in flight lock the account for a moment, and
        // the other three wait for a right password to lift it, rather than
        // being told they made too many attempts.
        const member = await staffMember('shared-gate');
        const responses = await Promise.all(
          Array.from({ length: 8 }, () => login(member.email, TEST_PASSWORD).then((r) => r)),
        );
        expect(responses.map((response) => response.status)).toEqual(Array(8).fill(200));
        expect(await account(member.id)).toEqual({ count: 0, locked: false });
        expect(await liveSessions(member.id)).toBe(8);
      }, 30_000);

      it('answers a suspended account like a stranger unless the password is right', async () => {
        const member = await staffMember('suspended', 'suspended');
        const stranger = await login(address('nobody'), WRONG).expect(401);

        const wrong = await login(member.email, WRONG).expect(401);
        expect((wrong.body as Envelope).error?.message).toBe(
          (stranger.body as Envelope).error?.message,
        );

        const right = await login(member.email, TEST_PASSWORD).expect(403);
        expect((right.body as Envelope).error?.message).toBe(
          'This account is not active. Contact an administrator.',
        );
        // The wrong one counts; the right one was given back.
        expect(await account(member.id)).toEqual({ count: 1, locked: false });
        expect(await liveSessions(member.id)).toBe(0);
      });

      it('never keeps a sign-in waiting more than five seconds on the account', async () => {
        const member = await staffMember('busy');
        let release!: () => void;
        const released = new Promise<void>((resolve) => (release = resolve));
        let markLocked!: () => void;
        const locked = new Promise<void>((resolve) => (markLocked = resolve));
        const holder = database().transaction(async (tx) => {
          await tx.execute(sql`SELECT id FROM users WHERE id = ${member.id}::uuid FOR UPDATE`);
          markLocked();
          await released;
        });
        await locked;

        const started = Date.now();
        const response = await login(member.email, TEST_PASSWORD);
        const waited = Date.now() - started;
        release();
        await holder;

        expect(response.status).toBe(503);
        expect((response.body as Envelope).error?.message).toBe(
          'This account is being updated. Try again in a moment.',
        );
        expect(waited).toBeLessThan(9_000);
        // Nothing was counted, and the next try simply works.
        expect(await account(member.id)).toEqual({ count: 0, locked: false });
        await login(member.email, TEST_PASSWORD).expect(200);
      }, 30_000);
    });

    // -----------------------------------------------------------------------
    describe('re-entering a password has its own limit, per signed-in session', () => {
      it('checks five of ten wrong re-entries sent at once, and signs the session out', async () => {
        const member = await staffMember('reauth-burst');
        const session = await signIn(member);
        const family = await familyOf(session.refreshToken);

        const checks = countPasswordChecks();
        const responses = await Promise.all(
          Array.from({ length: 10 }, () => reauth(session.accessToken, WRONG).then((r) => r)),
        );
        const checked = checks.stop();

        expect(checked).toBe(5);
        for (const response of responses) expect([401, 429]).toContain(response.status);
        expect(await liveInFamily(family)).toBe(0);
        await me(session.accessToken).expect(401);
        expect(await audited('auth.staff.reauth_locked', member.id)).toBe(1);
        // The sign-in count is untouched: the two limits are separate.
        expect(await account(member.id)).toEqual({ count: 0, locked: false });
      }, 30_000);

      it('forgives the tries before a right re-entry', async () => {
        const member = await staffMember('reauth-forgive');
        const session = await signIn(member);

        for (let round = 0; round < 2; round += 1) {
          for (let attempt = 0; attempt < 4; attempt += 1) {
            await reauth(session.accessToken, WRONG).expect(401);
          }
          await reauth(session.accessToken, TEST_PASSWORD).expect(200);
        }
        await me(session.accessToken).expect(200);
        expect(await account(member.id)).toEqual({ count: 0, locked: false });
      });

      it('does not start again when the session is refreshed', async () => {
        const member = await staffMember('reauth-refresh');
        const session = await signIn(member);
        for (let attempt = 0; attempt < 4; attempt += 1) {
          await reauth(session.accessToken, WRONG).expect(401);
        }

        const refreshed = (await refresh(session.refreshToken).expect(200)).body as Envelope<{
          accessToken: string;
        }>;
        const fifth = await reauth(refreshed.data!.accessToken, WRONG).expect(401);
        expect((fifth.body as Envelope).error?.message).toMatch(/signed out/);
        await me(refreshed.data!.accessToken).expect(401);
      });

      it('is not blocked by the sign-in lock', async () => {
        // A stranger guessing at the sign-in page must not stop a signed-in
        // administrator from confirming their password for an urgent change.
        const member = await staffMember('reauth-unlocked');
        const session = await signIn(member);
        await db().execute(sql`
          UPDATE users SET failed_login_count = 5, locked_until = now() + interval '15 minutes'
           WHERE id = ${member.id}::uuid
        `);
        await reauth(session.accessToken, TEST_PASSWORD).expect(200);
      });
    });

    // -----------------------------------------------------------------------
    describe('suspension, password reset and sign-out end every session', () => {
      it('gives no session to a sign-in whose account is suspended while its password is checked', async () => {
        const member = await staffMember('suspend-during-check');
        const check = holdNextPasswordCheck();
        try {
          const pending = login(member.email, TEST_PASSWORD).then((r) => r);
          await check.reached;
          await suspend(member.id);
          check.release();

          const response = await pending;
          expect(response.status).toBe(403);
          expect(await liveSessions(member.id)).toBe(0);
        } finally {
          check.restore();
        }
      });

      it('ends the session of a sign-in that finished just before a suspension', async () => {
        // The sign-in holds the account while it creates its session; the
        // suspension queues behind it, then its sweep sees the new session.
        const member = await staffMember('signin-then-suspend');
        const hold = holdTransaction(2); // 1: the try's claim; 2: the session
        try {
          const pending = login(member.email, TEST_PASSWORD).then((r) => r);
          const pid = await hold.held;
          const suspension = suspend(member.id);
          await waitUntilQueuedBehind(pid);
          hold.release();

          const response = await pending;
          await suspension;
          expect(response.status).toBe(200);
          expect(await liveSessions(member.id)).toBe(0);
          const token = (response.body as Envelope<{ accessToken: string }>).data!.accessToken;
          await me(token).expect(401);
        } finally {
          hold.restore();
        }
      });

      it('leaves no live session when a refresh races a suspension', async () => {
        const member = await staffMember('refresh-suspend');
        const session = await signIn(member);
        const hold = holdTransaction(1);
        try {
          const pending = refresh(session.refreshToken).then((r) => r);
          const pid = await hold.held;
          const suspension = suspend(member.id);
          await waitUntilQueuedBehind(pid);
          hold.release();

          const refreshed = await pending;
          await suspension;
          expect(refreshed.status).toBe(200);
          // The new session was committed first, so the sweep saw and ended it.
          expect(await liveSessions(member.id)).toBe(0);
        } finally {
          hold.restore();
        }
      });

      it('leaves no live session when a refresh races a password reset', async () => {
        const member = await staffMember('refresh-reset');
        const session = await signIn(member);
        const token = await resetLink(member.email);
        const hold = holdTransaction(1);
        try {
          const pending = refresh(session.refreshToken).then((r) => r);
          const pid = await hold.held;
          const reset = app
            .get(StaffAccountService)
            .resetPassword(token, 'a-brand-new-password-0123', {});
          await waitUntilQueuedBehind(pid);
          hold.release();

          expect((await pending).status).toBe(200);
          await reset;
          expect(await liveSessions(member.id)).toBe(0);
        } finally {
          hold.restore();
        }
      });

      it('gives no session to the old password when a reset lands while it is checked', async () => {
        const member = await staffMember('old-password');
        const token = await resetLink(member.email);
        const check = holdNextPasswordCheck();
        try {
          const pending = login(member.email, TEST_PASSWORD).then((r) => r);
          await check.reached;
          await app.get(StaffAccountService).resetPassword(token, 'a-brand-new-password-0123', {});
          check.release();

          const response = await pending;
          expect(response.status).toBe(401);
          expect(await liveSessions(member.id)).toBe(0);
          expect(await audited('auth.staff.login_failed', member.id)).toBe(1);
        } finally {
          check.restore();
        }
        await login(member.email, 'a-brand-new-password-0123').expect(200);
      });

      it('leaves nothing live when a sign-out races a refresh', async () => {
        const member = await staffMember('logout-refresh');
        const session = await signIn(member);
        const family = await familyOf(session.refreshToken);
        const hold = holdTransaction(1);
        try {
          const pending = refresh(session.refreshToken).then((r) => r);
          const pid = await hold.held;
          const logout = request(server)
            .post(`${PREFIX}/auth/logout`)
            .send({ refreshToken: session.refreshToken })
            .then((r) => r);
          await waitUntilQueuedBehind(pid);
          hold.release();

          const refreshed = await pending;
          expect((await logout).status).toBe(204);
          expect(refreshed.status).toBe(200);
          // One sweep could not see the successor; the repeated one does.
          expect(await liveInFamily(family)).toBe(0);
          const next = (refreshed.body as Envelope<{ refreshToken: string }>).data!.refreshToken;
          await refresh(next).expect(401);
        } finally {
          hold.restore();
        }
      });

      it('stops a staff session the moment its account is not active, and leaves donors alone', async () => {
        const member = await staffMember('status-net');
        const session = await signIn(member);
        await me(session.accessToken).expect(200);

        // Changed behind the application's back: no sweep ran.
        await db().execute(
          sql`UPDATE users SET status = 'suspended' WHERE id = ${member.id}::uuid`,
        );
        await me(session.accessToken).expect(401);
        expect(await liveSessions(member.id)).toBe(1);

        // A refresh ends the family instead of renewing it.
        await refresh(session.refreshToken).expect(401);
        expect(await liveSessions(member.id)).toBe(0);

        const donor = await donorAccount('donor-unaffected');
        await request(server).get(`${PREFIX}/me`).set(auth(donor.token)).expect(200);
      });
    });
  });
});
