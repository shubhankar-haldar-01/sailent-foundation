import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { EditFingerprintService } from '../src/common/security/edit-fingerprint.service.js';
import { PasswordService } from '../src/modules/auth/password.service.js';
import { DATABASE } from '../src/modules/database/database.module.js';
import { SETTING_KEYS, type SettingKey } from '../src/modules/settings/dto/settings.dto.js';
import { SettingsService } from '../src/modules/settings/settings.service.js';
import {
  PREFIX,
  TEST_PASSWORD,
  TEST_USERS,
  createTestApp,
  errorCode,
  type Envelope,
} from './harness.js';

/**
 * Organisation settings.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE THING THIS MUST NOT BECOME IS `/me/settings`.
 *
 * That route is a DONOR's own preferences on the donor token audience. These
 * are the organisation's, on the staff audience, and they include the PAN and
 * the 80G number printed on every receipt. Different data, different people,
 * and the only thing they share is the word — so the first tests here are
 * about who can reach what.
 * ══════════════════════════════════════════════════════════════════════════
 */
describe('Settings (integration)', () => {
  let app: INestApplication;
  let server: Parameters<typeof request>[0];
  let staff: string;

  const db = () =>
    app.get<{ db: { execute(q: unknown): Promise<{ rows?: Record<string, unknown>[] }> } }>(
      DATABASE,
    ).db;

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  let original: Record<string, unknown> = {};
  /** A staff member who may read settings but not change them, and their role. */
  const limited = { userId: '', roleId: '', token: '' };

  beforeAll(async () => {
    app = await createTestApp();
    server = app.getHttpServer();

    const login = await request(server)
      .post(`${PREFIX}/auth/staff/login`)
      .send({ email: TEST_USERS.superAdmin, password: TEST_PASSWORD });
    staff = (login.body as Envelope<{ accessToken: string }>).data!.accessToken;

    const stamp = Date.now().toString(36);
    const role = (
      await db().execute(sql`
        INSERT INTO roles (key, name, is_system, priority)
        VALUES (${'TEST_SETTINGS_READ_' + stamp}, 'Settings read-only (test)', false, 1)
        RETURNING id
      `)
    ).rows![0]!;
    limited.roleId = role.id as string;
    await db().execute(sql`
      INSERT INTO role_permissions (role_id, permission_id)
      SELECT ${limited.roleId}::uuid, id FROM permissions WHERE key = 'settings.read'
    `);
    const hash = await app.get(PasswordService).hash(TEST_PASSWORD);
    const user = (
      await db().execute(sql`
        INSERT INTO users (email, first_name, status, password_hash)
        VALUES (${'settings-reader-' + stamp + '@sailent.test'}, 'Reader', 'active', ${hash})
        RETURNING id, email
      `)
    ).rows![0]!;
    limited.userId = user.id as string;
    await db().execute(
      sql`INSERT INTO user_roles (user_id, role_id) VALUES (${limited.userId}::uuid, ${limited.roleId}::uuid)`,
    );
    const limitedLogin = await request(server)
      .post(`${PREFIX}/auth/staff/login`)
      .send({ email: user.email, password: TEST_PASSWORD });
    limited.token = (limitedLogin.body as Envelope<{ accessToken: string }>).data!.accessToken;

    const current = await request(server).get(`${PREFIX}/admin/settings`).set(auth(staff));
    original = (current.body as Envelope<Record<string, unknown>>).data ?? {};
  }, 60_000);

  afterAll(async () => {
    // Settings are shared reference data, not fixtures this suite owns. Put
    // them back exactly, or every later run starts from whatever this one left.
    // Only the settings themselves: the read also carries `editFingerprints`
    // (2026-11-28), which is not a row.
    for (const key of SETTING_KEYS) {
      if (!(key in original)) continue;
      await db().execute(sql`
        UPDATE settings SET value = ${JSON.stringify(original[key])}::jsonb WHERE key = ${key}
      `);
    }
    if (limited.userId) {
      await db().execute(sql`DELETE FROM sessions WHERE user_id = ${limited.userId}::uuid`);
      await db().execute(sql`DELETE FROM user_roles WHERE user_id = ${limited.userId}::uuid`);
      await db().execute(sql`DELETE FROM users WHERE id = ${limited.userId}::uuid`);
    }
    if (limited.roleId) {
      await db().execute(sql`DELETE FROM roles WHERE id = ${limited.roleId}::uuid`);
    }
    await app?.close();
  });

  // =========================================================================
  describe('authorization', () => {
    it('refuses an unauthenticated read', async () => {
      // `registration_details` holds the organisation's PAN.
      const response = await request(server).get(`${PREFIX}/admin/settings`);
      expect(response.status).toBe(401);
    });

    it('refuses an unauthenticated write', async () => {
      const response = await request(server)
        .patch(`${PREFIX}/admin/settings`)
        .send({ organization_name: 'Not The Foundation' });
      expect(response.status).toBe(401);
    });

    it('refuses a DONOR token outright', async () => {
      /*
        Not a permission failure — an audience one. A donor token is signed
        with a different key and does not verify on a staff route at all, which
        is the boundary that keeps `/me/settings` and this apart no matter what
        a future permission edit does.
      */
      const response = await request(server)
        .get(`${PREFIX}/admin/settings`)
        .set(auth('not-a-staff-token'));
      expect(response.status).toBe(401);
    });

    it('lets a staff member read', async () => {
      const response = await request(server).get(`${PREFIX}/admin/settings`).set(auth(staff));
      expect(response.status).toBe(200);
    });

    it('saves without a password re-confirmation, and audits who changed what', async () => {
      // Owner, 2026-11-19: a signed-in staff member with settings.update saves
      // straight away. A fresh login has never re-authenticated.
      const fresh = await request(server)
        .post(`${PREFIX}/auth/staff/login`)
        .send({ email: TEST_USERS.staff, password: TEST_PASSWORD });
      const token = (fresh.body as Envelope<{ accessToken: string }>).data!.accessToken;
      const name = `Saved Without Re-auth ${Date.now()}`;

      const response = await request(server)
        .patch(`${PREFIX}/admin/settings`)
        .set(auth(token))
        .send({ organization_name: name });

      expect(response.status).toBe(200);
      const audit = (
        await db().execute(sql`
          SELECT new_values FROM audit_logs
          WHERE action = 'settings.update' AND new_values->>'organization_name' = ${name}
        `)
      ).rows!;
      expect(audit).toHaveLength(1);
    });

    it('still refuses a staff member without settings.update, and changes nothing', async () => {
      const before = await request(server).get(`${PREFIX}/admin/settings`).set(auth(staff));

      expect(
        (await request(server).get(`${PREFIX}/admin/settings`).set(auth(limited.token))).status,
      ).toBe(200);
      const response = await request(server)
        .patch(`${PREFIX}/admin/settings`)
        .set(auth(limited.token))
        .send({ organization_name: 'Renamed By A Reader' });

      expect(response.status).toBe(403);
      expect(errorCode(response.body as Envelope)).toBe('FORBIDDEN');
      const after = await request(server).get(`${PREFIX}/admin/settings`).set(auth(staff));
      expect((after.body as Envelope).data).toEqual((before.body as Envelope).data);
    });
  });

  // =========================================================================
  describe('reading', () => {
    it('returns every known setting and nothing else', async () => {
      const response = await request(server).get(`${PREFIX}/admin/settings`).set(auth(staff));
      const data = (response.body as Envelope<Record<string, unknown>>).data!;

      // Six since Phase 13 (migration 0023 added the two organisation rows),
      // and beside them the fingerprint of each (2026-11-28), and nothing else.
      expect(Object.keys(data).sort()).toEqual([
        'donation_minimum_paise',
        'editFingerprints',
        'fcra_enabled',
        'organization_contact',
        'organization_name',
        'organization_social',
        'registration_details',
      ]);
      expect(Object.keys(data.editFingerprints as Record<string, string>).sort()).toEqual([
        'donation_minimum_paise',
        'fcra_enabled',
        'organization_contact',
        'organization_name',
        'organization_social',
        'registration_details',
      ]);
    });

    it('returns each value in its own type, not as strings', async () => {
      // The column is `jsonb`. A number arriving as "1000" would fail far away
      // from the edit that caused it.
      const response = await request(server).get(`${PREFIX}/admin/settings`).set(auth(staff));
      const data = (response.body as Envelope<Record<string, unknown>>).data!;

      expect(typeof data.organization_name).toBe('string');
      expect(typeof data.donation_minimum_paise).toBe('number');
      expect(typeof data.fcra_enabled).toBe('boolean');
      expect(typeof data.registration_details).toBe('object');
    });
  });

  // =========================================================================
  describe('validation', () => {
    async function patch(body: Record<string, unknown>) {
      return request(server).patch(`${PREFIX}/admin/settings`).set(auth(staff)).send(body);
    }

    it('refuses an empty organisation name', async () => {
      // It goes on every receipt. A receipt from nobody is worse than none.
      expect((await patch({ organization_name: '   ' })).status).toBe(422);
    });

    it('refuses a negative or fractional minimum', async () => {
      expect((await patch({ donation_minimum_paise: -1 })).status).toBe(422);
      // Money is integer paise everywhere (decision A2).
      expect((await patch({ donation_minimum_paise: 10.5 })).status).toBe(422);
    });

    it('refuses a malformed PAN', async () => {
      const response = await patch({
        registration_details: {
          registrationNumber: null,
          pan: 'NOTAPAN',
          section12A: null,
          section80G: null,
        },
      });
      expect(response.status).toBe(422);
    });

    /*
      The 80G approval's validity, as assessment years (owner, 2026-11-23):
      printed beside the 80G number on new receipts.
    */
    it('saves an 80G validity written as assessment years', async () => {
      const response = await patch({
        registration_details: {
          registrationNumber: null,
          pan: null,
          section12A: null,
          section80G: 'AAATS1234FF20214',
          section80GValidFromAY: '2022-23',
          section80GValidUntilAY: '2026-27',
        },
      });
      expect(response.status).toBe(200);
      const saved = await request(server).get(`${PREFIX}/admin/settings`).set(auth(staff));
      expect(
        (saved.body as Envelope<{ registration_details: Record<string, unknown> }>).data!
          .registration_details,
      ).toMatchObject({ section80GValidFromAY: '2022-23', section80GValidUntilAY: '2026-27' });
    });

    it('refuses an 80G validity that ends before it starts, or belongs to no 80G number', async () => {
      const reversed = await patch({
        registration_details: {
          registrationNumber: null,
          pan: null,
          section12A: null,
          section80G: 'AAATS1234FF20214',
          section80GValidFromAY: '2026-27',
          section80GValidUntilAY: '2022-23',
        },
      });
      expect(reversed.status).toBe(422);
      expect(JSON.stringify(reversed.body)).toContain('section80GValidUntilAY');

      const orphan = await patch({
        registration_details: {
          registrationNumber: null,
          pan: null,
          section12A: null,
          section80G: null,
          section80GValidUntilAY: '2026-27',
        },
      });
      expect(orphan.status).toBe(422);
    });

    it('refuses a key nobody reads', async () => {
      /*
        The key set is closed. A key/value table with an open write route fills
        up with settings that look meaningful and govern nothing.
      */
      expect((await patch({ made_up_setting: true })).status).toBe(422);
    });

    it('refuses an unknown field inside registration details', async () => {
      const response = await patch({
        registration_details: {
          registrationNumber: null,
          pan: null,
          section12A: null,
          section80G: null,
          csrNumber: 'CSR123',
        },
      });
      expect(response.status).toBe(422);
    });

    it('refuses an empty update', async () => {
      expect((await patch({})).status).toBe(422);
    });

    it('accepts null identifiers, which mean "not issued yet"', async () => {
      // The launch-blocking state the seed describes. An empty string would
      // read as "supplied, and blank".
      const response = await patch({
        registration_details: {
          registrationNumber: null,
          pan: null,
          section12A: null,
          section80G: null,
        },
      });
      expect(response.status).toBe(200);
    });
  });

  // =========================================================================
  describe('writing', () => {
    it('saves a change and returns the new state', async () => {
      const response = await request(server)
        .patch(`${PREFIX}/admin/settings`)
        .set(auth(staff))
        .send({ organization_name: 'Sailent Foundation (test)' });

      expect(response.status).toBe(200);
      expect(
        (response.body as Envelope<{ organization_name: string }>).data!.organization_name,
      ).toBe('Sailent Foundation (test)');
    });

    it('leaves untouched settings ALONE', async () => {
      const before = await request(server).get(`${PREFIX}/admin/settings`).set(auth(staff));
      const minimumBefore = (before.body as Envelope<{ donation_minimum_paise: number }>).data!
        .donation_minimum_paise;

      await request(server)
        .patch(`${PREFIX}/admin/settings`)
        .set(auth(staff))
        .send({ organization_name: 'Only The Name Changed' });

      const after = await request(server).get(`${PREFIX}/admin/settings`).set(auth(staff));
      expect(
        (after.body as Envelope<{ donation_minimum_paise: number }>).data!.donation_minimum_paise,
      ).toBe(minimumBefore);
    });

    it('records ONE audit entry holding only what changed', async () => {
      await request(server)
        .patch(`${PREFIX}/admin/settings`)
        .set(auth(staff))
        .send({ organization_name: 'Audited Name', reason: 'Testing the audit entry' });

      const rows = await db().execute(sql`
        SELECT action, severity, reason, old_values, new_values, actor_email_snapshot
          FROM audit_logs
         WHERE action = 'settings.update'
         ORDER BY created_at DESC LIMIT 1
      `);

      const entry = rows.rows![0]!;
      expect(entry.action).toBe('settings.update');
      // Statutory identifiers and the name on every receipt. Not routine.
      expect(entry.severity).toBe('warning');
      expect(entry.reason).toBe('Testing the audit entry');
      // Only the changed key, not a dump of all four.
      expect(Object.keys(entry.new_values as Record<string, unknown>)).toEqual([
        'organization_name',
      ]);
      expect((entry.new_values as Record<string, unknown>).organization_name).toBe('Audited Name');
      // The Phase 8 snapshot behaviour, still working.
      expect(entry.actor_email_snapshot).toBe(TEST_USERS.superAdmin);
    });

    it('does not roll a rejected value halfway in', async () => {
      /*
        Both keys in one statement, one of them invalid. The transaction must
        leave neither applied — a name saved beside registration details that
        were refused is the kind of partial state nobody goes looking for.
      */
      const before = await request(server).get(`${PREFIX}/admin/settings`).set(auth(staff));
      const nameBefore = (before.body as Envelope<{ organization_name: string }>).data!
        .organization_name;

      const response = await request(server)
        .patch(`${PREFIX}/admin/settings`)
        .set(auth(staff))
        .send({
          organization_name: 'Should Not Persist',
          registration_details: {
            registrationNumber: null,
            pan: 'INVALID',
            section12A: null,
            section80G: null,
          },
        });
      expect(response.status).toBe(422);

      const after = await request(server).get(`${PREFIX}/admin/settings`).set(auth(staff));
      expect((after.body as Envelope<{ organization_name: string }>).data!.organization_name).toBe(
        nameBefore,
      );
    });
  });

  /*
    ══════════════════════════════════════════════════════════════════════════
    TWO PEOPLE EDITING THE SETTINGS (owner, 2026-11-28: "go ahead with all").

    A save from a form opened before somebody else saved is refused, and
    nothing it sent is written. Other spec files save the contact, social and
    registration settings while this one runs, so every save here writes only
    the organisation name and the donation minimum, which nobody else writes,
    and audit rows are counted by a reason no other save uses. Saves fired
    together share ONE listening socket. The race whose ORDER decides the
    outcome is forced with a held row lock, so the result is the same on
    every run, and a comparison made anywhere but inside the save's own
    transaction fails it.
    ══════════════════════════════════════════════════════════════════════════
  */
  describe('two people editing the settings', () => {
    beforeAll(async () => {
      // Requests fired together need ONE listening socket: supertest binds an
      // unbound server afresh for each request, and binds racing each other
      // reset connections before the app sees them.
      const http = app.getHttpServer() as import('node:http').Server;
      if (!http.listening) await new Promise<void>((resolve) => http.listen(0, resolve));
    });

    const STALE =
      'These settings have been saved since you opened them, by someone else or in another tab.';

    interface SettingsPage {
      organization_name: string;
      donation_minimum_paise: number;
      editFingerprints: Record<SettingKey, string>;
      [key: string]: unknown;
    }

    interface Tx {
      execute(query: unknown): Promise<{ rows: Record<string, unknown>[] }>;
    }
    type Transaction = <T>(run: (tx: Tx) => Promise<T>, config?: unknown) => Promise<T>;
    const database = () => app.get<{ db: { transaction: Transaction } }>(DATABASE).db;
    const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    /** Opening the form: what `GET /admin/settings` gives the page. */
    async function open(): Promise<SettingsPage> {
      const response = await request(server).get(`${PREFIX}/admin/settings`).set(auth(staff));
      expect(response.status).toBe(200);
      return (response.body as Envelope<SettingsPage>).data!;
    }

    const save = (body: Record<string, unknown>) =>
      request(server).patch(`${PREFIX}/admin/settings`).set(auth(staff)).send(body);

    const page = (response: request.Response) => (response.body as Envelope<SettingsPage>).data!;

    /** The fingerprints of the two settings these tests write, as the page holds them. */
    const ours = (opened: Pick<SettingsPage, 'editFingerprints'>) => ({
      organization_name: opened.editFingerprints.organization_name,
      donation_minimum_paise: opened.editFingerprints.donation_minimum_paise,
    });

    /** What is stored for those two settings, read straight from the table. */
    async function stored() {
      const { rows } = await db().execute(sql`
        SELECT key, value FROM settings
         WHERE key IN ('organization_name', 'donation_minimum_paise')
      `);
      const byKey = Object.fromEntries(rows!.map((row) => [row.key, row.value]));
      return {
        organization_name: byKey.organization_name as string,
        donation_minimum_paise: byKey.donation_minimum_paise as number,
      };
    }

    async function audited(reason: string) {
      const { rows } = await db().execute(sql`
        SELECT count(*)::int AS n FROM audit_logs
         WHERE action = 'settings.update' AND reason = ${reason}
      `);
      return Number(rows![0]!.n);
    }

    let made = 0;
    /** A name nobody else writes, and a reason that finds exactly this test's audit rows. */
    function unique(label: string) {
      made += 1;
      const stamp = `${Date.now().toString(36)}-${made}`;
      return {
        name: `Sailent Foundation (${label} ${stamp})`,
        reason: `Edit fingerprint test: ${label} ${stamp}`,
      };
    }

    /**
     * Holds one setting's row lock, as a colleague's save in progress does,
     * until `release()`. `beforeCommit` runs inside the holding transaction (the
     * colleague's write), which then commits. `held` resolves once the lock is
     * taken.
     */
    function holdSetting(key: SettingKey, beforeCommit: (tx: Tx) => Promise<void>) {
      let release!: () => void;
      const released = new Promise<void>((resolve) => (release = resolve));
      let markHeld!: () => void;
      const held = new Promise<void>((resolve) => (markHeld = resolve));
      const done = database().transaction(async (tx) => {
        await tx.execute(sql`SELECT id FROM settings WHERE key = ${key} FOR UPDATE`);
        markHeld();
        await released;
        await beforeCommit(tx);
      });
      return { held, release, done };
    }

    /**
     * Resolves once backend `pid` is waiting for a lock (`pg_blocking_pids`,
     * as in account-security.spec's `waitUntilQueuedBehind`, but asked of the
     * WAITER). Asked of the holder, "something is queued behind it" would also
     * be true of another suite's settings save, and the holder could then
     * commit before this suite's save had even reached its locks.
     */
    async function waitUntilWaitingForALock(pid: number) {
      const until = Date.now() + 10_000;
      for (;;) {
        const [row] = (
          await db().execute(sql`SELECT cardinality(pg_blocking_pids(${pid}::int))::int AS n`)
        ).rows!;
        if (Number(row!.n) > 0) return;
        if (Date.now() > until) throw new Error(`Backend ${pid} never waited for a lock.`);
        await pause(20);
      }
    }

    /**
     * Calls `atTheLock` with the save's own transaction each time a save reaches
     * its locked read, just before that read runs, and then lets the read run
     * as it would. Only this file's app is spied on, so only this file's saves
     * are seen. Restore it with `mockRestore()`.
     */
    function onLockedRead(atTheLock: (tx: Tx) => Promise<void>) {
      const service = app.get(SettingsService);
      const read = service.read.bind(service);
      return vi.spyOn(service, 'read').mockImplementation(async (executor, options) => {
        if (options?.forUpdate) await atTheLock(executor as unknown as Tx);
        return read(executor, options);
      });
    }

    // -----------------------------------------------------------------------
    it('gives the form a fingerprint of each setting, the same on every read', async () => {
      const first = await open();
      const second = await open();

      expect(Object.keys(first.editFingerprints).sort()).toEqual([...SETTING_KEYS].sort());
      for (const key of SETTING_KEYS) {
        expect(first.editFingerprints[key]).toMatch(/^[A-Za-z0-9_-]{43}$/);
      }
      // One per setting, each sealed under its own name: never another's.
      expect(new Set(Object.values(first.editFingerprints)).size).toBe(SETTING_KEYS.length);
      expect(first.editFingerprints.organization_name).toBe(
        app.get(EditFingerprintService).of('settings:organization_name', first.organization_name),
      );
      // Nothing changed in between, so the next page opens with the same ones.
      expect(ours(second)).toEqual(ours(first));

      // The public settings carry none of it.
      const shown = await request(server).get(`${PREFIX}/settings/public`);
      expect(Object.keys((shown.body as Envelope<Record<string, unknown>>).data!)).not.toContain(
        'editFingerprints',
      );
    });

    it('keeps the fingerprint while nothing the form shows changes', async () => {
      const opened = await open();

      // When, and by whom, a row was last written is not on the form.
      await db().execute(sql`
        UPDATE settings SET updated_at = now()
         WHERE key IN ('organization_name', 'donation_minimum_paise')
      `);
      expect(ours(await open())).toEqual(ours(opened));

      // A save of the values the form already shows changes nothing either...
      const same = await save({
        organization_name: opened.organization_name,
        donation_minimum_paise: opened.donation_minimum_paise,
        expectedFingerprints: ours(opened),
      });
      expect(same.status).toBe(200);
      expect(ours(page(same))).toEqual(ours(opened));

      // ...so a form opened before it still saves.
      const { name, reason } = unique('after-a-same-save');
      const later = await save({
        organization_name: name,
        donation_minimum_paise: opened.donation_minimum_paise + 1,
        reason,
        expectedFingerprints: ours(opened),
      });
      expect(later.status).toBe(200);
      expect(await stored()).toEqual({
        organization_name: name,
        donation_minimum_paise: opened.donation_minimum_paise + 1,
      });
    });

    it('saves from a fresh fingerprint, and returns the fingerprints of what it wrote', async () => {
      const opened = await open();
      const { name, reason } = unique('fresh');

      const response = await save({
        organization_name: name,
        donation_minimum_paise: opened.donation_minimum_paise + 1,
        reason,
        expectedFingerprints: ours(opened),
      });

      expect(response.status).toBe(200);
      const saved = page(response);
      expect(saved.organization_name).toBe(name);
      expect(Object.keys(saved.editFingerprints).sort()).toEqual([...SETTING_KEYS].sort());
      expect(saved.editFingerprints.organization_name).not.toBe(
        opened.editFingerprints.organization_name,
      );
      // Exactly what the next page opens with, so the form can save again from here.
      expect(ours(await open())).toEqual(ours(saved));

      // One audit row, still holding only the settings that changed.
      const { rows } = await db().execute(sql`
        SELECT old_values, new_values FROM audit_logs
         WHERE action = 'settings.update' AND reason = ${reason}
      `);
      expect(rows).toHaveLength(1);
      const entry = rows![0] as {
        old_values: Record<string, unknown>;
        new_values: Record<string, unknown>;
      };
      expect(Object.keys(entry.new_values).sort()).toEqual([
        'donation_minimum_paise',
        'organization_name',
      ]);
      expect(Object.keys(entry.old_values).sort()).toEqual([
        'donation_minimum_paise',
        'organization_name',
      ]);
      expect(entry.old_values.organization_name).toBe(opened.organization_name);
      expect(entry.new_values.organization_name).toBe(name);
    });

    it('refuses the second of two saves made from the same opened form, and keeps the first', async () => {
      const opened = await open();
      const reason = unique('one-after-the-other').reason;
      const first = unique('first save').name;
      const second = unique('second save').name;

      const one = await save({
        organization_name: first,
        donation_minimum_paise: opened.donation_minimum_paise + 1,
        reason,
        expectedFingerprints: ours(opened),
      });
      expect(one.status).toBe(200);

      const two = await save({
        organization_name: second,
        donation_minimum_paise: opened.donation_minimum_paise + 2,
        reason,
        expectedFingerprints: ours(opened),
      });
      expect(two.status).toBe(409);
      expect(errorCode(two.body as Envelope)).toBe('STALE_EDIT');
      expect((two.body as Envelope).error?.message).toBe(STALE);

      // Nothing the second sent was written, and it left no audit row.
      expect(await stored()).toEqual({
        organization_name: first,
        donation_minimum_paise: opened.donation_minimum_paise + 1,
      });
      expect(await audited(reason)).toBe(1);
    });

    it('refuses the whole save when one setting it writes is stale, and writes none of it', async () => {
      const opened = await open();
      // A colleague saves the name only.
      const colleague = unique('colleague');
      expect(
        (await save({ organization_name: colleague.name, reason: colleague.reason })).status,
      ).toBe(200);
      const fresh = await open();

      // This form holds a current minimum fingerprint and a stale name one.
      const { name, reason } = unique('half-stale');
      const response = await save({
        organization_name: name,
        donation_minimum_paise: fresh.donation_minimum_paise + 1,
        reason,
        expectedFingerprints: {
          organization_name: opened.editFingerprints.organization_name,
          donation_minimum_paise: fresh.editFingerprints.donation_minimum_paise,
        },
      });

      expect(response.status).toBe(409);
      expect(errorCode(response.body as Envelope)).toBe('STALE_EDIT');
      expect(await stored()).toEqual({
        organization_name: colleague.name,
        donation_minimum_paise: fresh.donation_minimum_paise,
      });
      expect(await audited(reason)).toBe(0);
    });

    it('compares only what it writes: a contact change meanwhile does not refuse a save of the name and minimum', async () => {
      const opened = await open();

      /*
        Somebody changes the contact details after this form opened, as
        cms-communications.spec does while this suite runs. Only the office
        hours, in one statement, so a contact save made by a parallel suite is
        never lost, and put back only if nobody has saved the contact since.
      */
      const hours = `Office hours under test ${Date.now().toString(36)}`;
      const [previous] = (
        await db().execute(sql`
          SELECT value->'officeHours' AS hours FROM settings WHERE key = 'organization_contact'
        `)
      ).rows!;
      const [changed] = (
        await db().execute(sql`
          UPDATE settings SET value = jsonb_set(value, '{officeHours}', to_jsonb(${hours}::text))
           WHERE key = 'organization_contact'
          RETURNING value
        `)
      ).rows!;
      try {
        // The contact fingerprint this form holds is now out of date.
        expect(
          app.get(EditFingerprintService).of('settings:organization_contact', changed!.value),
        ).not.toBe(opened.editFingerprints.organization_contact);

        // A save writing only the name and minimum, with their two fingerprints.
        const first = unique('per-key');
        const one = await save({
          organization_name: first.name,
          donation_minimum_paise: opened.donation_minimum_paise + 1,
          reason: first.reason,
          expectedFingerprints: ours(opened),
        });
        expect(one.status).toBe(200);

        // The whole map a page holds, the stale contact fingerprint included,
        // saves too: the contact details are not written, so not compared.
        const second = unique('whole-map');
        const two = await save({
          organization_name: second.name,
          donation_minimum_paise: opened.donation_minimum_paise + 2,
          reason: second.reason,
          expectedFingerprints: { ...opened.editFingerprints, ...ours(page(one)) },
        });
        expect(two.status).toBe(200);
        expect(await stored()).toEqual({
          organization_name: second.name,
          donation_minimum_paise: opened.donation_minimum_paise + 2,
        });
      } finally {
        await db().execute(sql`
          UPDATE settings
             SET value = jsonb_set(value, '{officeHours}', ${JSON.stringify(previous?.hours ?? null)}::jsonb)
           WHERE key = 'organization_contact' AND value->>'officeHours' = ${hours}
        `);
      }
    });

    it('lets exactly one of two simultaneous saves from the same form through', async () => {
      const opened = await open();
      const reason = unique('simultaneous').reason;

      const responses = await Promise.all([
        save({
          organization_name: unique('simultaneous A').name,
          donation_minimum_paise: opened.donation_minimum_paise + 1,
          reason,
          expectedFingerprints: ours(opened),
        }).then((r) => r),
        save({
          organization_name: unique('simultaneous B').name,
          donation_minimum_paise: opened.donation_minimum_paise + 2,
          reason,
          expectedFingerprints: ours(opened),
        }).then((r) => r),
      ]);

      expect(responses.map((r) => r.status).sort()).toEqual([200, 409]);
      const won = page(responses.find((r) => r.status === 200)!);
      const lost = responses.find((r) => r.status === 409)!;
      expect(errorCode(lost.body as Envelope)).toBe('STALE_EDIT');
      // The winner's values, whole: none of the other's.
      expect(await stored()).toEqual({
        organization_name: won.organization_name,
        donation_minimum_paise: won.donation_minimum_paise,
      });
      expect(await audited(reason)).toBe(1);
    });

    it('refuses a save that queued behind a colleague’s save, though it was current when it started', async () => {
      /*
        The race only a comparison INSIDE the save's transaction closes. The
        colleague's save holds the name's row; this save starts with the
        CURRENT fingerprints, so any check made before it reaches the lock
        passes. It queues behind the colleague, who then changes the name and
        commits. Compared under the lock, against what the colleague wrote,
        it is refused.

        The colleague commits only once THIS save's own backend is waiting
        for a lock, so any check it made before its locked read has already
        run. Every settings save locks all six rows, so a save from a suite
        running beside this one may queue behind the colleague too; waiting
        for "something queued" could release the colleague on that one.
      */
      const opened = await open();
      const colleague = unique('holding colleague');
      const queued = unique('queued save');

      let markLocking!: (pid: number) => void;
      const locking = new Promise<number>((resolve) => (markLocking = resolve));
      const spy = onLockedRead(async (tx) => {
        const { rows } = await tx.execute(sql`SELECT pg_backend_pid() AS pid`);
        markLocking(Number(rows[0]!.pid));
      });
      const hold = holdSetting('organization_name', async (tx) => {
        await tx.execute(sql`
          UPDATE settings SET value = ${JSON.stringify(colleague.name)}::jsonb, updated_at = now()
           WHERE key = 'organization_name'
        `);
      });
      try {
        await hold.held;
        const pending = save({
          organization_name: queued.name,
          donation_minimum_paise: opened.donation_minimum_paise + 1,
          reason: queued.reason,
          expectedFingerprints: ours(opened),
        }).then((r) => r);
        // A save answered before it reached its locks never queued at all.
        const ourBackend = await Promise.race([
          locking,
          pending.then((r): never => {
            throw new Error(`The save answered ${r.status} before it reached its locked read.`);
          }),
        ]);
        await waitUntilWaitingForALock(ourBackend);
        hold.release();
        await hold.done;

        const response = await pending;
        expect(response.status).toBe(409);
        expect(errorCode(response.body as Envelope)).toBe('STALE_EDIT');
        expect((response.body as Envelope).error?.message).toBe(STALE);
        // The colleague's name, and the minimum this save would have changed, untouched.
        expect(await stored()).toEqual({
          organization_name: colleague.name,
          donation_minimum_paise: opened.donation_minimum_paise,
        });
        expect(await audited(queued.reason)).toBe(0);
      } finally {
        // Never leave the row locked for the suites running beside this one.
        hold.release();
        await hold.done.catch(() => undefined);
        spy.mockRestore();
      }
    });

    it('refuses a malformed fingerprint as invalid, and writes nothing', async () => {
      const opened = await open();
      const before = await stored();
      const fingerprint = opened.editFingerprints.organization_name;

      for (const sent of [
        '',
        'not-a-fingerprint',
        `${fingerprint}=`, // padded
        fingerprint.slice(1), // 42 characters
        `${'ab+/'.repeat(10)}abc`, // 43, but base64, not base64url
        42,
        null,
      ]) {
        const response = await save({
          organization_name: unique('malformed').name,
          expectedFingerprints: { organization_name: sent },
        });
        expect(response.status, JSON.stringify(sent)).toBe(422);
        expect(errorCode(response.body as Envelope)).toBe('VALIDATION_FAILED');
      }

      // A key that is not a setting, and maps that are not maps.
      for (const expectedFingerprints of [
        { ...ours(opened), made_up_setting: fingerprint },
        [fingerprint],
        fingerprint,
      ]) {
        const response = await save({
          organization_name: unique('malformed map').name,
          expectedFingerprints,
        });
        expect(response.status, JSON.stringify(expectedFingerprints)).toBe(422);
      }

      expect(await stored()).toEqual(before);
    });

    it('refuses a map that does not vouch for every setting the save writes', async () => {
      const opened = await open();
      const before = await stored();

      const response = await save({
        organization_name: unique('half-vouched').name,
        donation_minimum_paise: opened.donation_minimum_paise + 1,
        expectedFingerprints: { organization_name: opened.editFingerprints.organization_name },
      });
      expect(response.status).toBe(422);
      expect(errorCode(response.body as Envelope)).toBe('VALIDATION_FAILED');
      expect((response.body as Envelope).error?.details).toContainEqual(
        expect.objectContaining({ field: 'expectedFingerprints.donation_minimum_paise' }),
      );

      const empty = await save({
        organization_name: unique('unvouched').name,
        expectedFingerprints: {},
      });
      expect(empty.status).toBe(422);
      expect((empty.body as Envelope).error?.details).toContainEqual(
        expect.objectContaining({ field: 'expectedFingerprints.organization_name' }),
      );

      expect(await stored()).toEqual(before);
    });

    it('refuses a well-formed fingerprint that is not the current one, and writes nothing', async () => {
      const opened = await open();
      const before = await stored();
      const { name, reason } = unique('forged');

      const forged = await save({
        organization_name: name,
        reason,
        expectedFingerprints: { organization_name: 'A'.repeat(43) },
      });
      expect(forged.status).toBe(409);
      expect(errorCode(forged.body as Envelope)).toBe('STALE_EDIT');

      // Another setting's fingerprint is not this one's either.
      const swapped = await save({
        organization_name: name,
        reason,
        expectedFingerprints: { organization_name: opened.editFingerprints.donation_minimum_paise },
      });
      expect(swapped.status).toBe(409);

      expect(await stored()).toEqual(before);
      expect(await audited(reason)).toBe(0);
    });

    it('still saves a request that sends no fingerprints, as before', async () => {
      // Scripts and older pages send none; they keep working unchanged.
      const { name, reason } = unique('no fingerprints');
      const response = await save({ organization_name: name, reason });

      expect(response.status).toBe(200);
      expect(page(response).organization_name).toBe(name);
      expect(ours(page(response))).toEqual(ours(await open()));
      expect(await audited(reason)).toBe(1);
    });

    it('bounds its wait for the settings’ locks, in its own transaction, before it takes them', async () => {
      /*
        Unbounded, a save would wait behind a stuck one for as long as the
        server allows: the pool sets no lock_timeout. The bound is read from
        the save's own transaction at its locked read, because one set on
        another connection, or only after the rows were locked, would not
        bound that wait.
      */
      const [pool] = (await db().execute(sql`SELECT current_setting('lock_timeout') AS t`)).rows!;
      // Otherwise '5s' below could be the connection's default, not the save's own bound.
      expect(pool!.t).not.toBe('5s');

      const opened = await open();
      const seen: unknown[] = [];
      const spy = onLockedRead(async (tx) => {
        const { rows } = await tx.execute(sql`SELECT current_setting('lock_timeout') AS t`);
        seen.push(rows[0]!.t);
      });
      try {
        const { name, reason } = unique('lock bound');
        const response = await save({
          organization_name: name,
          reason,
          expectedFingerprints: ours(opened),
        });

        expect(response.status).toBe(200);
        expect(seen).toEqual(['5s']);
      } finally {
        spy.mockRestore();
      }
    });

    it('answers a save that waited too long behind another one with a 409 to try again', async () => {
      /*
        What Postgres does when the row locks are not granted within the bound
        (`BOUNDED_LOCK_WAIT`, 5 s, pinned by the test above): it cancels the
        locked read with SQLSTATE 55P03. Simulated at that read rather than
        with a real five-second hold, which would stall the settings saves of
        every suite running beside this one.
      */
      const spy = onLockedRead(() =>
        Promise.reject(
          Object.assign(new Error('canceling statement due to lock timeout'), { code: '55P03' }),
        ),
      );
      try {
        const opened = await open();
        const before = await stored();
        const { name, reason } = unique('lock timeout');

        const response = await save({
          organization_name: name,
          reason,
          expectedFingerprints: ours(opened),
        });

        expect(response.status).toBe(409);
        expect(errorCode(response.body as Envelope)).toBe('CONFLICT');
        expect((response.body as Envelope).error?.message).toBe(
          'This is being saved by someone else right now. Try again in a moment.',
        );
        expect(await stored()).toEqual(before);
        expect(await audited(reason)).toBe(0);
      } finally {
        spy.mockRestore();
      }
    });
  });
});
