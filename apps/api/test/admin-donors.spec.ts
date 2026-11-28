import { createHash, randomUUID } from 'node:crypto';

import type { INestApplication } from '@nestjs/common';
import { sql, type SQL } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  FieldEncryptionService,
  TAX_ID_CONTEXT,
} from '../src/common/security/field-encryption.service.js';
import { AuditService, type AuditEntry } from '../src/modules/audit/audit.service.js';
import { DATABASE } from '../src/modules/database/database.module.js';
import { AdminDonorsService } from '../src/modules/donors/admin-donors.service.js';
import {
  TEST_PASSWORD,
  TEST_USERS,
  PREFIX,
  createTestApp,
  devTotpCode,
  errorCode,
  fakeStorage,
  type Envelope,
} from './harness.js';

/**
 * Every fixture donor has this code prefix, an address on this domain and a
 * phone in this file's own range. Spec files run in parallel and some clean
 * up by phone (donations.spec deletes every donor whose phone starts 98111),
 * so a phone in another file's range would be deleted in the middle of a test
 * here. Nothing else in test/ uses 97555; cleanup is still by code and domain.
 */
const DOMAIN = 'admin-donors.test';
const CODE_PREFIX = 'DNR-ADS-';
const PHONE = { fixture: '9755500000', changed: '9755500001' };
const address = (key: string) => `${key}-${randomUUID().slice(0, 8)}@${DOMAIN}`;

/**
 * PANs no other spec uses: a PAN belongs to one donor (a unique index), and
 * me.spec (ABCDE1234F) and account-security (SECTY4321K, FGHIJ5678K) give
 * theirs to their own donors while this file runs.
 */
const PAN = {
  held: 'ADMDN0001A',
  racing: 'ADMDN0002B',
  permission: 'ADMDN0003C',
  handFix: 'ADMDN0004D',
};

const STALE_DONOR =
  "This donor's record has changed since you opened it, by a colleague, in another tab or by the donor.";
const BEING_SAVED = 'This is being saved by someone else right now. Try again in a moment.';

/** A 1×1 PNG, for the donor's photo. */
const TINY_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2d420000000049454e44ae426082',
  'hex',
);

/**
 * A donor correction saved from a page opened before somebody else saved
 * (owner, 2026-11-28: "go ahead with all", approving the plan's point 4).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * The correction form sends every field, so a page opened earlier and saved
 * later used to put the older values back: over a colleague's correction, the
 * donor's own profile edit or a verified email change. The page now carries a
 * fingerprint of what it showed, and the save refuses when the record no
 * longer matches it.
 *
 * Every donor here is a throwaway on this file's domain. Saves sent together
 * go through one listening socket. The race that only the check INSIDE the
 * save's transaction closes is forced: the test holds the donor's row lock,
 * waits until the save is queued behind it in Postgres, changes the record
 * and commits, so the result is the same on every run, and a save that
 * compared before taking the lock fails it.
 * ══════════════════════════════════════════════════════════════════════════
 */
describe('Correcting a donor opened before someone else saved (integration)', () => {
  let app: INestApplication;
  let server: Parameters<typeof request>[0];
  let staff: string;

  type Rows = { rows: Record<string, unknown>[] };
  const db = () => app.get<{ db: { execute(query: unknown): Promise<Rows> } }>(DATABASE).db;

  interface Tx {
    execute(query: unknown): Promise<Rows>;
  }
  const pool = () =>
    app.get<{ db: { transaction<T>(run: (tx: Tx) => Promise<T>): Promise<T> } }>(DATABASE).db;

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  const failure = (response: { body: unknown }) => (response.body as Envelope).error!;
  const reasonFor = (label: string) => `${label} (${randomUUID().slice(0, 8)})`;

  beforeAll(async () => {
    // The donor's photo goes to an in-memory store, never a real bucket.
    app = await createTestApp({ storage: fakeStorage() });
    server = app.getHttpServer();

    const login = await request(server)
      .post(`${PREFIX}/auth/staff/login`)
      .send({ email: TEST_USERS.superAdmin, password: TEST_PASSWORD, totpCode: devTotpCode() })
      .expect(200);
    staff = (login.body as Envelope<{ accessToken: string }>).data!.accessToken;
  }, 60_000);

  afterAll(async () => {
    const mine = sql`(SELECT id FROM donors WHERE donor_code LIKE ${CODE_PREFIX + '%'})`;
    await db().execute(sql`DELETE FROM sessions WHERE donor_id IN ${mine}`);
    await db().execute(
      sql`DELETE FROM audit_logs WHERE entity_id IN ${mine} OR user_id IN ${mine}`,
    );
    await db().execute(sql`DELETE FROM donors WHERE donor_code LIKE ${CODE_PREFIX + '%'}`);
    // Sign-in codes and email-change codes alike end with an address on the domain.
    await db().execute(sql`DELETE FROM otp_codes WHERE identifier LIKE ${'%@' + DOMAIN}`);
    await app?.close();
  });

  /*
    PATCH /admin/donors/:id is `@Sensitive()`: it needs the password entered
    again within the last five minutes. Entered once, then again only when
    that window is running out.
  */
  let reauthenticatedAt = 0;
  beforeEach(async () => {
    if (Date.now() - reauthenticatedAt < 3 * 60_000) return;
    await request(server)
      .post(`${PREFIX}/auth/reauth`)
      .set(auth(staff))
      .send({ password: TEST_PASSWORD, totpCode: devTotpCode() })
      .expect(200);
    reauthenticatedAt = Date.now();
  });

  interface Donor {
    id: string;
    email: string | null;
  }

  /** A throwaway donor with an address, written as checkout would leave one. */
  async function donor(key: string, options: { email?: string | null } = {}): Promise<Donor> {
    const email = options.email === undefined ? address(key) : options.email;
    const [row] = (
      await db().execute(sql`
        INSERT INTO donors (donor_code, first_name, last_name, email, phone,
                            address_line1, city, state, postal_code)
        VALUES (${CODE_PREFIX + randomUUID().slice(0, 8)}, 'Fingerprint', 'Fixture', ${email},
                ${PHONE.fixture}, '12 Main Road', 'Ranchi', 'Jharkhand', '834001')
        RETURNING id
      `)
    ).rows;
    return { id: row!.id as string, email };
  }

  const CODE = '424242';

  /** A code the test knows, written as the service would (it stores only a hash). */
  async function plantCode(identifier: string, purpose: string) {
    await db().execute(sql`
      INSERT INTO otp_codes (identifier, purpose, code_hash, expires_at)
      VALUES (${identifier}, ${purpose}, ${createHash('sha256').update(CODE).digest('hex')},
              now() + interval '10 minutes')
    `);
  }

  /** Signs the donor in for real; only the code row is written by hand. */
  async function signInDonor(email: string): Promise<string> {
    await plantCode(email, 'donor_login');
    const response = await request(server)
      .post(`${PREFIX}/auth/donor/otp/verify`)
      .send({ email, code: CODE })
      .expect(200);
    return (response.body as Envelope<{ accessToken: string }>).data!.accessToken;
  }

  interface Opened {
    editFingerprint: string;
    firstName: string;
    lastName: string | null;
    email: string | null;
    addressLine1?: string | null;
    addressLine2?: string | null;
    city?: string | null;
    state?: string | null;
    postalCode?: string | null;
    taxIdType?: string | null;
    taxIdNumber?: string | null;
    internalNotes?: string | null;
  }

  /** Opens the correction page: what the admin donor page reads. */
  async function open(id: string): Promise<Opened> {
    const response = await request(server)
      .get(`${PREFIX}/admin/donors/${id}`)
      .set(auth(staff))
      .expect(200);
    return (response.body as Envelope<Opened>).data!;
  }

  /**
   * What the correction form posts, as `correctDonor` in apps/web sends it:
   * EVERY field it shows, as it was opened, with the staff member's changes,
   * the reason, and the fingerprint it was opened with. Empty fields are left
   * out, as the form leaves them out.
   */
  function form(opened: Opened, changes: Record<string, string>, reason: string) {
    const shown = {
      firstName: opened.firstName,
      lastName: opened.lastName,
      email: opened.email,
      addressLine1: opened.addressLine1,
      city: opened.city,
      state: opened.state,
      postalCode: opened.postalCode,
      taxIdType: opened.taxIdNumber ? opened.taxIdType : undefined,
      taxIdNumber: opened.taxIdNumber,
    };
    const sent = Object.fromEntries(
      Object.entries(shown).filter(([, value]) => value != null && value !== ''),
    );
    return { ...sent, ...changes, reason, expectedFingerprint: opened.editFingerprint };
  }

  const correct = (id: string, body: Record<string, unknown>) =>
    request(server).patch(`${PREFIX}/admin/donors/${id}`).set(auth(staff)).send(body);

  async function stored(id: string) {
    const [row] = (
      await db().execute(sql`
        SELECT first_name, last_name, email, address_line1, city, state, postal_code,
               internal_notes, tax_id_hash
          FROM donors WHERE id = ${id}::uuid
      `)
    ).rows;
    return row!;
  }

  /** Correction audit rows for one donor with one reason; every reason here is unique. */
  async function audited(id: string, reason: string) {
    const [row] = (
      await db().execute(sql`
        SELECT count(*)::int AS n FROM audit_logs
         WHERE action = 'donor.updated' AND entity_id = ${id}::uuid AND reason = ${reason}
      `)
    ).rows;
    return Number(row!.n);
  }

  /**
   * A colleague's save, held open in a transaction of the test's own.
   * `whileHeld` runs first (it can take a row lock, or write without
   * committing); the transaction then waits for `release()`, runs
   * `beforeCommit` and commits. `held` resolves with its backend pid, for
   * `waitUntilQueuedBehind`.
   */
  function colleagueSave(steps: {
    whileHeld: (tx: Tx) => Promise<unknown>;
    beforeCommit?: (tx: Tx) => Promise<unknown>;
  }) {
    let release!: () => void;
    const released = new Promise<void>((resolve) => (release = resolve));
    let markHeld!: (pid: number) => void;
    const held = new Promise<number>((resolve) => (markHeld = resolve));
    const done = pool().transaction(async (tx) => {
      await steps.whileHeld(tx);
      const { rows } = await tx.execute(sql`SELECT pg_backend_pid() AS pid`);
      markHeld(Number(rows[0]!.pid));
      await released;
      if (steps.beforeCommit) await steps.beforeCommit(tx);
    });
    return { held, release, done };
  }

  const lockDonor = (id: string) => (tx: Tx) =>
    tx.execute(sql`SELECT id FROM donors WHERE id = ${id}::uuid FOR UPDATE`);

  /**
   * Resolves once the save's own statement, matched by `statement` (an ILIKE
   * pattern), is waiting on a lock that `pid` holds. Any other backend that
   * happens to queue behind the holder must not count: the colleague would
   * then commit before the save reached the row, and the test would pass
   * without forcing the race it exists for.
   */
  async function waitUntilQueuedBehind(pid: number, statement: string) {
    const until = Date.now() + 10_000;
    for (;;) {
      const [row] = (
        await db().execute(sql`
          SELECT count(*)::int AS n FROM pg_stat_activity
           WHERE ${pid}::int = ANY(pg_blocking_pids(pid))
             AND wait_event_type = 'Lock'
             AND query ILIKE ${statement}
        `)
      ).rows;
      if (Number(row!.n) > 0) return;
      if (Date.now() > until) throw new Error(`The save never queued behind backend ${pid}.`);
      await pause(20);
    }
  }

  /** The save's locked read of the donor row, and its write of it, as Drizzle sends them. */
  const SAVE_LOCKS_THE_ROW = '%from "donors"%for no key update%';
  const SAVE_WRITES_THE_ROW = 'update "donors"%';

  // =========================================================================
  describe('what the page carries', () => {
    it('gives the correction form a fingerprint, the same on every read', async () => {
      const fixture = await donor('reads');
      const first = await open(fixture.id);
      const second = await open(fixture.id);

      expect(first.editFingerprint).toMatch(/^[A-Za-z0-9_-]{43}$/);
      expect(second.editFingerprint).toBe(first.editFingerprint);
    });

    it('changes when any field on the form changes, even by hand in the database', async () => {
      const fixture = await donor('each-field');
      const encrypt = (pan: string) => app.get(FieldEncryptionService).encrypt(pan, TAX_ID_CONTEXT);

      const changes: [string, SQL][] = [
        ['first name', sql`first_name = 'Changed'`],
        ['last name', sql`last_name = 'Changed'`],
        ['email', sql`email = ${address('each-field-changed')}`],
        ['address line 1', sql`address_line1 = '14 Lake Road'`],
        ['city', sql`city = 'Bokaro'`],
        ['state', sql`state = 'Bihar'`],
        ['postal code', sql`postal_code = '827001'`],
        ['tax id type', sql`tax_id_type = 'pan'`],
        ['tax id number', sql`tax_id_number = ${encrypt(PAN.handFix)}`],
        // The stored ciphertext is what is sealed, never the decrypted number:
        // the same number encrypted again is a different stored value.
        ['the same tax id stored again', sql`tax_id_number = ${encrypt(PAN.handFix)}`],
      ];

      let previous = (await open(fixture.id)).editFingerprint;
      for (const [label, change] of changes) {
        await db().execute(sql`UPDATE donors SET ${change} WHERE id = ${fixture.id}::uuid`);
        const next = (await open(fixture.id)).editFingerprint;
        expect(next, label).not.toBe(previous);
        previous = next;
      }
    });

    it('stays the same when anything that is not on the form changes', async () => {
      const fixture = await donor('off-form');
      const opened = (await open(fixture.id)).editFingerprint;

      const changes: [string, SQL][] = [
        ['phone', sql`phone = ${PHONE.changed}`],
        // Accepted by the API, but the correction form has no field for them.
        ['address line 2', sql`address_line2 = 'Flat 2'`],
        ['internal notes', sql`internal_notes = 'Called on Monday'`],
        ['country', sql`country = 'NP'`],
        ['donor type', sql`donor_type = 'trust'`],
        ['source', sql`source = 'import'`],
        ['anonymity', sql`is_anonymous = true`],
        [
          'consent and channels',
          sql`communication_consent = true, email_opt_in = true, sms_opt_in = true, whatsapp_opt_in = true`,
        ],
        [
          'what they hear about',
          sql`notify_campaign_updates = false, notify_impact_updates = false, notify_newsletter = true`,
        ],
        ['photo', sql`avatar_url = 'https://media.test.invalid/donor-avatars/a.png'`],
        ['updated at', sql`updated_at = now() + interval '1 minute'`],
      ];

      for (const [label, change] of changes) {
        await db().execute(sql`UPDATE donors SET ${change} WHERE id = ${fixture.id}::uuid`);
        expect((await open(fixture.id)).editFingerprint, label).toBe(opened);
      }
    });

    /*
      The save recomputes the fingerprint over every field the form posts, so
      the page's must be built from the same fields whoever opens it — and
      without decrypting the PAN for a caller who may not see it.
    */
    it('is the same whichever permission reads it, and never decrypts the PAN for it', async () => {
      const fixture = await donor('permission');
      await correct(fixture.id, {
        taxIdType: 'pan',
        taxIdNumber: PAN.permission,
        reason: reasonFor('PAN given on the phone'),
      }).expect(200);

      const service = app.get(AdminDonorsService);
      const decrypt = vi.spyOn(app.get(FieldEncryptionService), 'decrypt');
      try {
        const withheld = await service.getById(fixture.id, { includeSensitive: false });
        expect(decrypt).not.toHaveBeenCalled();
        expect(withheld).not.toHaveProperty('taxIdNumber');
        expect(withheld).not.toHaveProperty('addressLine1');
        expect(withheld).not.toHaveProperty('internalNotes');

        const shown = await service.getById(fixture.id, { includeSensitive: true });
        expect(shown).toHaveProperty('taxIdNumber', PAN.permission);
        expect(withheld.editFingerprint).toBe(shown.editFingerprint);
      } finally {
        decrypt.mockRestore();
      }
    });

    it('does not refuse an open form when a donation arrives', async () => {
      const fixture = await donor('donation');
      const opened = await open(fixture.id);

      // What the payment capture writes to the donor row (donation-capture.service.ts).
      await db().execute(sql`
        UPDATE donors
           SET total_donated = total_donated + 150000,
               donation_count = donation_count + 1,
               first_donated_at = COALESCE(first_donated_at, now()),
               last_donated_at = now(),
               updated_at = now()
         WHERE id = ${fixture.id}::uuid
      `);
      expect((await open(fixture.id)).editFingerprint).toBe(opened.editFingerprint);

      const reason = reasonFor('Corrected after a gift');
      await correct(fixture.id, form(opened, { city: 'Bokaro' }, reason)).expect(200);
      expect((await stored(fixture.id)).city).toBe('Bokaro');
      expect(await audited(fixture.id, reason)).toBe(1);
    });

    it('does not refuse an open form when the donor changes their email preferences', async () => {
      const fixture = await donor('preferences');
      const token = await signInDonor(fixture.email!);
      const opened = await open(fixture.id);

      await request(server)
        .patch(`${PREFIX}/me/settings`)
        .set(auth(token))
        .send({ emailOptIn: true, smsOptIn: true, notifyNewsletter: true, isAnonymous: true })
        .expect(200);
      expect((await open(fixture.id)).editFingerprint).toBe(opened.editFingerprint);

      const reason = reasonFor('Corrected after an opt-in');
      await correct(fixture.id, form(opened, { city: 'Hazaribagh' }, reason)).expect(200);
      expect((await stored(fixture.id)).city).toBe('Hazaribagh');
      expect(await audited(fixture.id, reason)).toBe(1);
    });

    it('does not refuse an open form when the donor changes their photo', async () => {
      const fixture = await donor('photo');
      const token = await signInDonor(fixture.email!);
      const opened = await open(fixture.id);

      await request(server)
        .post(`${PREFIX}/me/avatar`)
        .set(auth(token))
        .attach('file', TINY_PNG, 'avatar.png')
        .expect(200);
      expect((await open(fixture.id)).editFingerprint).toBe(opened.editFingerprint);
      await request(server).delete(`${PREFIX}/me/avatar`).set(auth(token)).expect(200);
      expect((await open(fixture.id)).editFingerprint).toBe(opened.editFingerprint);

      await correct(
        fixture.id,
        form(opened, { city: 'Garhwa' }, reasonFor('After a photo')),
      ).expect(200);
      expect((await stored(fixture.id)).city).toBe('Garhwa');
    });
  });

  // =========================================================================
  describe('saving with it', () => {
    it('saves from the fresh fingerprint, and answers with the one the next read gives', async () => {
      const fixture = await donor('fresh');
      const opened = await open(fixture.id);
      const reason = reasonFor('Typo in the city');

      const response = await correct(fixture.id, form(opened, { city: 'Dumka' }, reason)).expect(
        200,
      );
      const saved = (response.body as Envelope<{ city: string; editFingerprint: string }>).data!;
      expect(saved.city).toBe('Dumka');
      expect(saved.editFingerprint).not.toBe(opened.editFingerprint);
      expect(saved.editFingerprint).toBe((await open(fixture.id)).editFingerprint);
      expect(await audited(fixture.id, reason)).toBe(1);

      // The form adopts the answer's fingerprint, so its next save goes through.
      await correct(fixture.id, {
        city: 'Deoghar',
        reason: reasonFor('Second correction'),
        expectedFingerprint: saved.editFingerprint,
      }).expect(200);
      expect((await stored(fixture.id)).city).toBe('Deoghar');
    });

    it('still saves a request that sends no fingerprint, unchecked, as before', async () => {
      const fixture = await donor('unchecked');
      const reason = reasonFor('Sent by a script');

      await correct(fixture.id, { city: 'Giridih', reason }).expect(200);
      expect((await stored(fixture.id)).city).toBe('Giridih');
      expect(await audited(fixture.id, reason)).toBe(1);
    });

    it.each([
      ['empty', ''],
      ['too short', 'abc'],
      ['one character too long', 'A'.repeat(44)],
      ['padded', `${'A'.repeat(42)}=`],
      ['not base64url', `${'A'.repeat(42)}+`],
      ['a number', 12345],
      ['null', null],
    ])('refuses a malformed fingerprint (%s) and writes nothing', async (_label, fingerprint) => {
      const fixture = await donor('malformed');
      const reason = reasonFor('Malformed fingerprint');

      const response = await correct(fixture.id, {
        city: 'Malformed',
        reason,
        expectedFingerprint: fingerprint,
      });
      expect(response.status).toBe(422);
      expect(errorCode(response.body as Envelope)).toBe('VALIDATION_FAILED');
      expect(JSON.stringify(failure(response).details)).toContain('expectedFingerprint');
      expect((await stored(fixture.id)).city).toBe('Ranchi');
      expect(await audited(fixture.id, reason)).toBe(0);
    });

    it('refuses a well-formed fingerprint that is not the record’s, and writes nothing', async () => {
      const fixture = await donor('forged');
      const reason = reasonFor('Forged fingerprint');

      const response = await correct(fixture.id, {
        city: 'Forged',
        reason,
        expectedFingerprint: 'A'.repeat(43),
      });
      expect(response.status).toBe(409);
      expect(errorCode(response.body as Envelope)).toBe('STALE_EDIT');
      expect(failure(response).message).toBe(STALE_DONOR);
      expect((await stored(fixture.id)).city).toBe('Ranchi');
      expect(await audited(fixture.id, reason)).toBe(0);
    });

    it('refuses a fingerprint taken from another donor’s page, even when every field matches', async () => {
      // No email on either, so every field the form shows is the same on both.
      const a = await donor('twin-a', { email: null });
      const b = await donor('twin-b', { email: null });
      const openedA = await open(a.id);
      const openedB = await open(b.id);
      expect(openedA.editFingerprint).not.toBe(openedB.editFingerprint);

      const reason = reasonFor('Wrong page');
      const response = await correct(b.id, {
        ...form(openedB, { city: 'Pakur' }, reason),
        expectedFingerprint: openedA.editFingerprint,
      });
      expect(response.status).toBe(409);
      expect(errorCode(response.body as Envelope)).toBe('STALE_EDIT');
      expect((await stored(b.id)).city).toBe('Ranchi');
      expect(await audited(b.id, reason)).toBe(0);
    });

    it('answers 404, not 409, for a donor that does not exist', async () => {
      const response = await correct(randomUUID(), {
        city: 'Nowhere',
        reason: reasonFor('No such donor'),
        expectedFingerprint: 'A'.repeat(43),
      });
      expect(response.status).toBe(404);
    });
  });

  // =========================================================================
  describe('two saves from one opened form', () => {
    beforeAll(async () => {
      // Requests fired together need ONE listening socket: supertest binds an
      // unbound server afresh for each request, and binds racing each other
      // reset connections before the app ever sees them.
      const http = app.getHttpServer() as import('node:http').Server;
      if (!http.listening) await new Promise<void>((resolve) => http.listen(0, resolve));
    });

    it('refuses the second of two saves made one after the other, and keeps the first', async () => {
      const fixture = await donor('one-after-other');
      const opened = await open(fixture.id);
      const first = reasonFor('First tab');
      const second = reasonFor('Second tab');

      await correct(fixture.id, form(opened, { city: 'Chaibasa' }, first)).expect(200);
      // The same page saved again: it still shows, and so sends, the old city.
      const response = await correct(
        fixture.id,
        form(opened, { lastName: 'Overwritten', postalCode: '833201' }, second),
      );

      expect(response.status).toBe(409);
      expect(errorCode(response.body as Envelope)).toBe('STALE_EDIT');
      expect(failure(response).message).toBe(STALE_DONOR);
      const row = await stored(fixture.id);
      expect(row.city).toBe('Chaibasa');
      expect(row.last_name).toBe('Fixture');
      expect(row.postal_code).toBe('834001');
      expect(await audited(fixture.id, first)).toBe(1);
      expect(await audited(fixture.id, second)).toBe(0);
    });

    /*
      The comparison comes before the "nothing to change" answer: a stale form
      answered with a 200 and the current fingerprint would adopt it while
      still showing older values.
    */
    it('refuses a stale save even when it changes nothing', async () => {
      const fixture = await donor('nothing-to-change');
      const opened = await open(fixture.id);
      await correct(fixture.id, form(opened, { city: 'Simdega' }, reasonFor('A change'))).expect(
        200,
      );

      const stale = await correct(fixture.id, {
        reason: reasonFor('Nothing, from an old page'),
        expectedFingerprint: opened.editFingerprint,
      });
      expect(stale.status).toBe(409);
      expect(errorCode(stale.body as Envelope)).toBe('STALE_EDIT');

      const current = await open(fixture.id);
      const reason = reasonFor('Nothing, from a fresh page');
      const fresh = await correct(fixture.id, {
        reason,
        expectedFingerprint: current.editFingerprint,
      }).expect(200);
      expect((fresh.body as Envelope<Opened>).data!.editFingerprint).toBe(current.editFingerprint);
      expect(await audited(fixture.id, reason)).toBe(0);
    });

    it('lets exactly one of two simultaneous saves through', async () => {
      const fixture = await donor('simultaneous');
      const opened = await open(fixture.id);
      const tabs = [
        { city: 'Latehar', reason: reasonFor('Tab A') },
        { city: 'Lohardaga', reason: reasonFor('Tab B') },
      ];

      const responses = await Promise.all(
        tabs.map((tab) => correct(fixture.id, form(opened, { city: tab.city }, tab.reason))),
      );

      expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
      const winner = responses.findIndex((response) => response.status === 200);
      const loser = 1 - winner;
      expect(errorCode(responses[loser]!.body as Envelope)).toBe('STALE_EDIT');
      expect((await stored(fixture.id)).city).toBe(tabs[winner]!.city);
      expect(await audited(fixture.id, tabs[winner]!.reason)).toBe(1);
      expect(await audited(fixture.id, tabs[loser]!.reason)).toBe(0);
    });

    /*
      THE RACE ONLY THE CHECK INSIDE THE TRANSACTION CLOSES. The save starts
      with the CURRENT fingerprint, so any comparison made before it holds the
      row would pass; it then waits on the row while a colleague's save
      changes it and commits. Only a comparison made under the lock sees that.
    */
    it('refuses a save that waited on the row while a colleague’s save committed (forced order)', async () => {
      const fixture = await donor('forced');
      const opened = await open(fixture.id);
      const reason = reasonFor('Queued behind a colleague');

      const colleague = colleagueSave({
        whileHeld: lockDonor(fixture.id),
        beforeCommit: (tx) =>
          tx.execute(sql`
            UPDATE donors SET city = 'Colleague city', updated_at = now()
             WHERE id = ${fixture.id}::uuid
          `),
      });
      try {
        const pid = await colleague.held;
        const pending = correct(fixture.id, form(opened, { postalCode: '834002' }, reason)).then(
          (response) => response,
        );
        await waitUntilQueuedBehind(pid, SAVE_LOCKS_THE_ROW);
        colleague.release();
        await colleague.done;

        const response = await pending;
        expect(response.status).toBe(409);
        expect(errorCode(response.body as Envelope)).toBe('STALE_EDIT');
        expect(failure(response).message).toBe(STALE_DONOR);
      } finally {
        colleague.release();
        await colleague.done;
      }

      const row = await stored(fixture.id);
      expect(row.city).toBe('Colleague city');
      expect(row.postal_code).toBe('834001');
      expect(await audited(fixture.id, reason)).toBe(0);
    });

    it('waits at most five seconds for a colleague’s save, then says so and writes nothing', async () => {
      const fixture = await donor('lock-wait');
      const opened = await open(fixture.id);
      const reason = reasonFor('Behind a long save');

      const colleague = colleagueSave({ whileHeld: lockDonor(fixture.id) });
      try {
        await colleague.held;
        const response = await correct(fixture.id, form(opened, { city: 'Gumla' }, reason));
        expect(response.status).toBe(409);
        expect(errorCode(response.body as Envelope)).toBe('CONFLICT');
        expect(failure(response).message).toBe(BEING_SAVED);
      } finally {
        colleague.release();
        await colleague.done;
      }

      expect((await stored(fixture.id)).city).toBe('Ranchi');
      expect(await audited(fixture.id, reason)).toBe(0);
      // Nothing changed meanwhile, so the same form saves once it is free.
      await correct(fixture.id, form(opened, { city: 'Gumla' }, reasonFor('Tried again'))).expect(
        200,
      );
    }, 30_000);

    /*
      The answer's fingerprint is the one of what THIS save wrote, read inside
      its own transaction. Here a colleague saves in the instant after the
      commit, before the answer is put together: a fingerprint re-read then
      would be the colleague's, and the form, still showing this user's
      values, would save over theirs next time.
    */
    it('answers with the fingerprint of what it wrote, never of a read after it committed', async () => {
      const fixture = await donor('answer');
      const opened = await open(fixture.id);

      const audit = app.get(AuditService);
      const record = audit.record.bind(audit);
      let interrupted = false;
      const spy = vi.spyOn(audit, 'record').mockImplementation(async (entry: AuditEntry) => {
        if (!interrupted && entry.action === 'donor.updated' && entry.entityId === fixture.id) {
          interrupted = true;
          await db().execute(sql`
            UPDATE donors SET city = 'Colleague after the commit' WHERE id = ${fixture.id}::uuid
          `);
        }
        return record(entry);
      });
      let answered: string;
      try {
        const response = await correct(
          fixture.id,
          form(opened, { city: 'Koderma' }, reasonFor('Racing the answer')),
        ).expect(200);
        answered = (response.body as Envelope<Opened>).data!.editFingerprint;
      } finally {
        spy.mockRestore();
      }
      expect(interrupted).toBe(true);

      // The next save from that form is refused, and the colleague's city stays.
      const next = await correct(fixture.id, {
        city: 'Koderma',
        reason: reasonFor('Next save from the same form'),
        expectedFingerprint: answered,
      });
      expect(next.status).toBe(409);
      expect(errorCode(next.body as Envelope)).toBe('STALE_EDIT');
      expect((await stored(fixture.id)).city).toBe('Colleague after the commit');

      // Put back by hand, the record is again exactly what the save wrote,
      // and its fingerprint is the one the save answered with.
      await db().execute(sql`UPDATE donors SET city = 'Koderma' WHERE id = ${fixture.id}::uuid`);
      expect((await open(fixture.id)).editFingerprint).toBe(answered);
    });
  });

  // =========================================================================
  describe('the donor’s own changes', () => {
    it('refuses a stale correction after the donor edits their own profile, and keeps the donor’s edit', async () => {
      const fixture = await donor('own-profile');
      const token = await signInDonor(fixture.email!);
      const opened = await open(fixture.id);

      await request(server)
        .patch(`${PREFIX}/me`)
        .set(auth(token))
        .send({ firstName: 'Donorchosen', city: 'Dhanbad' })
        .expect(200);

      const reason = reasonFor('Staff fix from a page opened earlier');
      const response = await correct(fixture.id, form(opened, { postalCode: '826001' }, reason));
      expect(response.status).toBe(409);
      expect(errorCode(response.body as Envelope)).toBe('STALE_EDIT');
      let row = await stored(fixture.id);
      expect(row.first_name).toBe('Donorchosen');
      expect(row.city).toBe('Dhanbad');
      expect(row.postal_code).toBe('834001');
      expect(await audited(fixture.id, reason)).toBe(0);

      // Opened again, the form shows the donor's edit, and saving it keeps it.
      const reopened = await open(fixture.id);
      expect(reopened.firstName).toBe('Donorchosen');
      await correct(
        fixture.id,
        form(reopened, { postalCode: '826001' }, reasonFor('After a reload')),
      ).expect(200);
      row = await stored(fixture.id);
      expect(row.first_name).toBe('Donorchosen');
      expect(row.city).toBe('Dhanbad');
      expect(row.postal_code).toBe('826001');

      // The donor's own profile carries no fingerprint: /me is unchanged.
      const profile = await request(server).get(`${PREFIX}/me`).set(auth(token)).expect(200);
      expect((profile.body as Envelope<object>).data).not.toHaveProperty('editFingerprint');
    });

    it('refuses a stale correction after the donor verifies a new email address, and keeps it', async () => {
      const fixture = await donor('own-email');
      const token = await signInDonor(fixture.email!);
      const opened = await open(fixture.id);

      const newEmail = address('own-email-new');
      await plantCode(`email_change:${fixture.id}:${newEmail}`, 'email_change');
      await request(server)
        .post(`${PREFIX}/me/email/verify`)
        .set(auth(token))
        .send({ email: newEmail, code: CODE })
        .expect(200);

      // The page opened before still shows, and so sends, the OLD address.
      const response = await correct(
        fixture.id,
        form(opened, { city: 'Jamtara' }, reasonFor('Staff, from an old page')),
      );
      expect(response.status).toBe(409);
      expect(errorCode(response.body as Envelope)).toBe('STALE_EDIT');
      expect((await stored(fixture.id)).email).toBe(newEmail);

      const reopened = await open(fixture.id);
      expect(reopened.email).toBe(newEmail);
      await correct(
        fixture.id,
        form(reopened, { city: 'Jamtara' }, reasonFor('After a reload')),
      ).expect(200);
      const row = await stored(fixture.id);
      expect(row.email).toBe(newEmail);
      expect(row.city).toBe('Jamtara');
    });
  });

  // =========================================================================
  describe('what still refuses a correction, as before', () => {
    it('refuses a PAN another donor holds as a PAN conflict, and a stale one as stale', async () => {
      const holder = await donor('pan-holder');
      await correct(holder.id, {
        taxIdType: 'pan',
        taxIdNumber: PAN.held,
        reason: reasonFor('The holder’s PAN'),
      }).expect(200);

      const other = await donor('pan-other');
      const opened = await open(other.id);
      const reason = reasonFor('A PAN that is taken');
      const response = await correct(
        other.id,
        form(opened, { taxIdType: 'pan', taxIdNumber: PAN.held }, reason),
      );
      expect(response.status).toBe(409);
      expect(errorCode(response.body as Envelope)).toBe('CONFLICT');
      expect(JSON.stringify(failure(response).details)).toContain('taxIdNumber');
      expect((await stored(other.id)).tax_id_hash).toBeNull();
      expect(await audited(other.id, reason)).toBe(0);

      // Changed by hand since that page was opened: the same request is now
      // told it is stale, because the comparison comes before the PAN check.
      await db().execute(sql`UPDATE donors SET city = 'Hand fix' WHERE id = ${other.id}::uuid`);
      const stale = await correct(
        other.id,
        form(opened, { taxIdType: 'pan', taxIdNumber: PAN.held }, reasonFor('Stale and taken')),
      );
      expect(stale.status).toBe(409);
      expect(errorCode(stale.body as Envelope)).toBe('STALE_EDIT');
      expect((await stored(other.id)).city).toBe('Hand fix');
    });

    it('refuses an email another donor holds as an email conflict, not a 500', async () => {
      const taken = await donor('email-taken');
      const other = await donor('email-other');
      const opened = await open(other.id);
      const reason = reasonFor('An email that is taken');

      // Upper-cased: one spelling of an address, and an index on lower(btrim(email)).
      const response = await correct(
        other.id,
        form(opened, { email: taken.email!.toUpperCase() }, reason),
      );
      expect(response.status).toBe(409);
      expect(errorCode(response.body as Envelope)).toBe('CONFLICT');
      expect(JSON.stringify(failure(response).details)).toContain('"field":"email"');
      expect((await stored(other.id)).email).toBe(other.email);
      expect(await audited(other.id, reason)).toBe(0);
    });

    /*
      The unique index, not the check before the write, catches a PAN that a
      colleague's save gives another donor at the same moment: that save has
      not committed when this one looks. Forced: the colleague writes the PAN
      and holds its transaction open until this save is queued behind it.
    */
    it('refuses a PAN given to another donor at the same moment as a PAN conflict (forced order)', async () => {
      const rival = await donor('pan-rival');
      const other = await donor('pan-loser');
      const opened = await open(other.id);
      const reason = reasonFor('A PAN being given elsewhere');
      const hash = createHash('sha256').update(PAN.racing).digest('hex');
      const ciphertext = app.get(FieldEncryptionService).encrypt(PAN.racing, TAX_ID_CONTEXT);

      const colleague = colleagueSave({
        whileHeld: (tx) =>
          tx.execute(sql`
            UPDATE donors
               SET tax_id_type = 'pan', tax_id_number = ${ciphertext}, tax_id_hash = ${hash}
             WHERE id = ${rival.id}::uuid
          `),
      });
      try {
        const pid = await colleague.held;
        const pending = correct(
          other.id,
          form(opened, { taxIdType: 'pan', taxIdNumber: PAN.racing }, reason),
        ).then((response) => response);
        await waitUntilQueuedBehind(pid, SAVE_WRITES_THE_ROW);
        colleague.release();
        await colleague.done;

        const response = await pending;
        expect(response.status).toBe(409);
        expect(errorCode(response.body as Envelope)).toBe('CONFLICT');
        expect(JSON.stringify(failure(response).details)).toContain('taxIdNumber');
      } finally {
        colleague.release();
        await colleague.done;
      }

      expect((await stored(other.id)).tax_id_hash).toBeNull();
      expect((await stored(rival.id)).tax_id_hash).toBe(hash);
      expect(await audited(other.id, reason)).toBe(0);
    });
  });
});
