import { createHash, randomUUID } from 'node:crypto';

import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { sql } from 'drizzle-orm';

import { DATABASE } from '../src/modules/database/database.module.js';

import { PREFIX, createTestApp, type Envelope } from './harness.js';

/**
 * Donor sign-up (owner, 2026-12-01): a name, an email and a phone number, then
 * a code emailed to that address; the code opens the account and a session.
 *
 * What must hold, and is tested here (CLAUDE.md §5, the refusal paths):
 *   • the request answers the same for a new address and one with an account,
 *     and never returns the code;
 *   • a malformed request stores nothing;
 *   • the account is created only by the right, live, sign-up code — not a
 *     wrong one, an expired one, a used one, or a SIGN-IN code;
 *   • an address that already has an account is signed into it, unchanged;
 *   • the per-address limit applies.
 *
 * The HTTP throttle is off in tests (see `createTestApp`); the service's own
 * limit of three codes per address per fifteen minutes is live, so each case
 * uses its own address.
 */
const RUN = randomUUID().slice(0, 8);
const DOMAIN = 'signup.test';
const address = (key: string) => `${key}-${RUN}@${DOMAIN}`;

type Rows = { rows: Record<string, unknown>[] };

describe('Donor sign-up (integration)', () => {
  let app: INestApplication;
  let server: unknown;
  const db = () => app.get<{ db: { execute(query: unknown): Promise<Rows> } }>(DATABASE).db;

  /** Write a live code directly: the stored value is a hash and cannot be read back. */
  async function plantCode(
    email: string,
    purpose: 'donor_signup' | 'donor_login',
    { expired = false } = {},
  ): Promise<string> {
    const code = String(100000 + Math.floor(Math.random() * 900000));
    await db().execute(sql`
      INSERT INTO otp_codes (identifier, purpose, code_hash, expires_at)
      VALUES (${email}, ${purpose}, ${createHash('sha256').update(code).digest('hex')},
              ${expired ? sql`now() - interval '1 minute'` : sql`now() + interval '10 minutes'`})
    `);
    return code;
  }

  const details = (email: string) => ({
    name: 'Asha Verma',
    email,
    phone: '+91 98765 43210',
  });

  const donorFor = async (email: string) =>
    (
      await db().execute(sql`
        SELECT first_name, last_name, phone, source, email FROM donors
        WHERE lower(btrim(email)) = ${email.toLowerCase()}
      `)
    ).rows;

  beforeAll(async () => {
    app = await createTestApp();
    server = app.getHttpServer();
  }, 60_000);

  afterAll(async () => {
    const mine = sql`(SELECT id FROM donors WHERE email LIKE ${'%@' + DOMAIN})`;
    await db().execute(sql`DELETE FROM sessions WHERE donor_id IN ${mine}`);
    await db().execute(sql`DELETE FROM donors WHERE email LIKE ${'%@' + DOMAIN}`);
    await db().execute(sql`DELETE FROM otp_codes WHERE identifier LIKE ${'%@' + DOMAIN}`);
    await app?.close();
  });

  describe('request', () => {
    it('answers the same for a new address and one with an account, and never returns the code', async () => {
      const existing = address('has-account');
      await db().execute(sql`
        INSERT INTO donors (donor_code, email, first_name, last_name, phone)
        VALUES (${'DNR-SU-' + RUN + 'a'}, ${existing}, 'Original', 'Name', '9811199999')
      `);

      const fresh = await request(server)
        .post(`${PREFIX}/auth/donor/signup/request`)
        .send(details(address('fresh')));
      const known = await request(server)
        .post(`${PREFIX}/auth/donor/signup/request`)
        .send(details(existing));

      expect(fresh.status).toBe(200);
      expect(known.status).toBe(200);
      // The whole answer, bar the per-request id every response carries.
      expect(fresh.body.data).toEqual(known.body.data);
      expect(Object.keys(fresh.body).sort()).toEqual(Object.keys(known.body).sort());
      expect(fresh.body).toMatchObject({ data: { sent: true } });
      expect(JSON.stringify(fresh.body)).not.toMatch(/\b\d{6}\b/);

      // A sign-up code is stored, hashed; no account yet.
      const stored = await db().execute(sql`
        SELECT purpose, code_hash FROM otp_codes WHERE identifier = ${address('fresh')}
      `);
      expect(stored.rows).toHaveLength(1);
      expect(stored.rows[0]).toMatchObject({ purpose: 'donor_signup' });
      expect(String(stored.rows[0]!.code_hash)).toMatch(/^[0-9a-f]{64}$/);
      expect(await donorFor(address('fresh'))).toHaveLength(0);
    });

    it('refuses a missing or malformed name, email or phone, and stores nothing', async () => {
      const email = address('malformed');
      const cases: [string, Record<string, unknown>][] = [
        ['no name', { ...details(email), name: '  ' }],
        ['bad email', { ...details(email), email: 'not-an-email' }],
        ['no phone', { name: 'Asha', email }],
        ['short phone', { ...details(email), phone: '12345' }],
        ['landline', { ...details(email), phone: '02012345678' }],
        ['foreign', { ...details(email), phone: '+1 415 555 0100' }],
        ['unknown field', { ...details(email), admin: true }],
      ];
      for (const [label, body] of cases) {
        const response = await request(server)
          .post(`${PREFIX}/auth/donor/signup/request`)
          .send(body);
        expect(response.status, label).toBe(422);
      }
      const stored = await db().execute(sql`SELECT id FROM otp_codes WHERE identifier = ${email}`);
      expect(stored.rows).toHaveLength(0);
    });

    it('limits codes per address: the fourth in fifteen minutes is refused', async () => {
      const email = address('limit');
      const statuses: number[] = [];
      for (let index = 0; index < 4; index += 1) {
        statuses.push(
          (await request(server).post(`${PREFIX}/auth/donor/signup/request`).send(details(email)))
            .status,
        );
      }
      expect(statuses).toEqual([200, 200, 200, 429]);
    });
  });

  describe('verify', () => {
    it('opens the account with the name and phone given, and a session', async () => {
      const email = address('Opens').toUpperCase();
      const code = await plantCode(email.toLowerCase(), 'donor_signup');

      const response = await request(server)
        .post(`${PREFIX}/auth/donor/signup/verify`)
        .send({ ...details(` ${email} `), code });

      expect(response.status).toBe(200);
      const session = (response.body as Envelope<{ accessToken: string; actor: { name: string } }>)
        .data!;
      expect(session.accessToken).toBeTruthy();
      expect(session.actor.name).toBe('Asha Verma');

      const rows = await donorFor(email);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        first_name: 'Asha',
        last_name: 'Verma',
        // Ten bare digits, normalised by the shared phone rule.
        phone: '9876543210',
        source: 'signup',
        email: email.toLowerCase(),
      });
    });

    it('signs an existing account in and leaves its name and phone exactly as they were', async () => {
      const email = address('existing');
      await db().execute(sql`
        INSERT INTO donors (donor_code, email, first_name, last_name, phone)
        VALUES (${'DNR-SU-' + RUN + 'b'}, ${email}, 'Original', 'Name', '9811199999')
      `);
      const code = await plantCode(email, 'donor_signup');

      const response = await request(server)
        .post(`${PREFIX}/auth/donor/signup/verify`)
        .send({ ...details(email), name: 'Somebody Else', phone: '9000000001', code });

      expect(response.status).toBe(200);
      const rows = await donorFor(email);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        first_name: 'Original',
        last_name: 'Name',
        phone: '9811199999',
      });
    });

    it('refuses a wrong code, and opens no account', async () => {
      const email = address('wrong');
      const code = await plantCode(email, 'donor_signup');
      const wrong = code === '111111' ? '222222' : '111111';

      const response = await request(server)
        .post(`${PREFIX}/auth/donor/signup/verify`)
        .send({ ...details(email), code: wrong });

      expect(response.status).toBe(401);
      expect(await donorFor(email)).toHaveLength(0);
    });

    it('refuses the right code once it has expired', async () => {
      const email = address('expired');
      const code = await plantCode(email, 'donor_signup', { expired: true });

      const response = await request(server)
        .post(`${PREFIX}/auth/donor/signup/verify`)
        .send({ ...details(email), code });

      expect(response.status).toBe(401);
      expect(await donorFor(email)).toHaveLength(0);
    });

    it('refuses a code that has already been used', async () => {
      const email = address('reused');
      const code = await plantCode(email, 'donor_signup');
      const first = await request(server)
        .post(`${PREFIX}/auth/donor/signup/verify`)
        .send({ ...details(email), code });
      expect(first.status).toBe(200);

      const second = await request(server)
        .post(`${PREFIX}/auth/donor/signup/verify`)
        .send({ ...details(email), code });
      expect(second.status).toBe(401);
    });

    it('keeps the two kinds of code apart: a sign-in code cannot sign up, a sign-up code cannot sign in', async () => {
      const loginOnly = address('login-code');
      const loginCode = await plantCode(loginOnly, 'donor_login');
      const signUpWithLogin = await request(server)
        .post(`${PREFIX}/auth/donor/signup/verify`)
        .send({ ...details(loginOnly), code: loginCode });
      expect(signUpWithLogin.status).toBe(401);
      expect(await donorFor(loginOnly)).toHaveLength(0);

      const signUpOnly = address('signup-code');
      const signUpCode = await plantCode(signUpOnly, 'donor_signup');
      const signInWithSignUp = await request(server)
        .post(`${PREFIX}/auth/donor/otp/verify`)
        .send({ email: signUpOnly, code: signUpCode });
      expect(signInWithSignUp.status).toBe(401);
      expect(await donorFor(signUpOnly)).toHaveLength(0);
    });

    it('refuses a malformed phone at verify too, before the code is spent', async () => {
      const email = address('verify-bad-phone');
      const code = await plantCode(email, 'donor_signup');

      const refused = await request(server)
        .post(`${PREFIX}/auth/donor/signup/verify`)
        .send({ ...details(email), phone: '12345', code });
      expect(refused.status).toBe(422);

      // The code is still live: the right request goes through.
      const accepted = await request(server)
        .post(`${PREFIX}/auth/donor/signup/verify`)
        .send({ ...details(email), code });
      expect(accepted.status).toBe(200);
    });
  });
});
