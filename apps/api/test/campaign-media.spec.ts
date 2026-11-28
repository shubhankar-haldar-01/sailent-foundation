import { randomBytes, randomUUID } from 'node:crypto';
import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import { sql, type SQL } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { createDatabaseClient, type DatabaseClient } from '@sailent/database';

import { DATABASE } from '../src/modules/database/database.module.js';
import { MEDIA_BUSY } from '../src/modules/media/media-locks.js';
import { MEDIA_IN_USE, MEDIA_SHOWN } from '../src/modules/media/media-usage.js';
import {
  PREFIX,
  TEST_PASSWORD,
  TEST_USERS,
  createTestApp,
  devTotpCode,
  errorCode,
  fakeStorage,
  type Envelope,
} from './harness.js';

/**
 * A campaign's cover and gallery images, and a delete (or make-private) of the
 * same image at the same moment (owner, 2026-11-28: "go ahead with all").
 *
 * ══════════════════════════════════════════════════════════════════════════
 * Four writes can add a use of a library image to a campaign: a save that
 * sets its cover, a save that adds an image to its gallery, the gallery's
 * "add", and making a staff-only gallery item public. Each locks the image
 * rows it names FOR SHARE inside its own transaction, BEFORE the campaign row
 * (THE ORDER, `media-locks.ts`). Deleting an image, or making it private,
 * takes FOR UPDATE on its row and only then scans for uses. Each order of the
 * two is forced here with a held transaction rather than left to timing:
 *
 *   1. the delete (or make-private) holds the row and changes it; the write
 *      queues behind it, and once that commits the write answers 422 on its
 *      field and has written nothing;
 *   2. the write holds its share lock until it commits; a REAL delete (or
 *      make-private) through the media library queues behind it, and once
 *      the write commits answers 409, naming the campaign in its details;
 *   3. a write never waits more than the bound: past five seconds it answers
 *      409 "being changed", not a hang and not a 500.
 *
 * The campaign row is locked FOR NO KEY UPDATE (no longer FOR UPDATE), so a
 * donor's checkout inserting a donation for the campaign never waits for an
 * admin's save or gallery change; that is proved here too.
 *
 * Holders and polling run on a connection pool of the suite's own, not the
 * app's (five connections in development). Every campaign and image here is
 * the suite's own, made and removed by it; the campaigns are ARCHIVED, so no
 * other suite picks one from the admin's default list or the public site.
 * ══════════════════════════════════════════════════════════════════════════
 */
const STAMP = `cmedia-${randomUUID().slice(0, 8)}`;
const ALT = `Campaign media spec ${STAMP}`;
const BEING_SAVED = 'This is being saved by someone else right now. Try again in a moment.';

/** The statements a write waits in, so a waiter from another suite can never count. */
const WAITS_ON_IMAGE = /FROM media m[\s\S]*FOR (SHARE|NO KEY UPDATE)/;
const WAITS_ON_CAMPAIGN = /from "campaigns" where [\s\S]* for no key update/;
const WAITS_TO_LOCK_IMAGE = /from "media" where [\s\S]* for update/;

interface Image {
  id: string;
  key: string;
  url: string;
}

interface Campaign {
  id: string;
  slug: string;
  /** Its only gallery item, when it was made with one. */
  itemId?: string;
  /** The gallery images a save posts back, before the image under test. */
  keep: string[];
}

interface Tx {
  execute(query: unknown): Promise<{ rows: Record<string, unknown>[] }>;
}
type Transaction = <T>(run: (tx: Tx) => Promise<T>, config?: unknown) => Promise<T>;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('Campaign covers and galleries at the same moment as a delete (integration)', () => {
  let app: INestApplication;
  let server: Server;
  let token: string;
  let storage: ReturnType<typeof fakeStorage>;
  /** A connection pool of the suite's own: the holders and the polling. */
  let side: DatabaseClient;

  const imageIds: string[] = [];
  let made = 0;

  const auth = () => ({ Authorization: `Bearer ${token}` });

  async function rows(query: SQL) {
    return (await side.db.execute(query)).rows as Record<string, unknown>[];
  }

  async function reauth() {
    await request(server)
      .post(`${PREFIX}/auth/reauth`)
      .set(auth())
      .send({ password: TEST_PASSWORD, totpCode: devTotpCode() })
      .expect(200);
  }

  /** A library image, as an upload leaves it: a key in the library's format, its object stored. */
  async function newImage(visibility: 'public' | 'private' = 'public'): Promise<Image> {
    const key = `media/2026/11/${randomBytes(16).toString('hex')}.webp`;
    const url = `https://media.example.test/${key}`;
    const [row] = await rows(sql`
      INSERT INTO media (storage_key, url, alt_text, mime_type, size_bytes, visibility)
      VALUES (${key}, ${visibility === 'public' ? url : null}, ${ALT}, 'image/webp', 1024, ${visibility})
      RETURNING id
    `);
    const id = String(row!.id);
    imageIds.push(id);
    await storage.put!(visibility, key, Buffer.from(`bytes of ${key}`), 'image/webp');
    return { id, key, url };
  }

  /** An archived campaign of the suite's own, with this cover and gallery. */
  async function newCampaign({
    cover = null,
    gallery = [],
  }: {
    cover?: string | null;
    gallery?: { image: Image; visibility: 'public' | 'private' }[];
  } = {}): Promise<Campaign> {
    made += 1;
    const slug = `${STAMP}-${made}`;
    const [row] = await rows(sql`
      INSERT INTO campaigns (title, slug, fundraising_goal, status, cover_image)
      VALUES (${`Campaign media ${STAMP} #${made}`}, ${slug}, 100000, 'archived', ${cover})
      RETURNING id
    `);
    const id = String(row!.id);
    let itemId: string | undefined;
    for (const [index, item] of gallery.entries()) {
      const [inserted] = await rows(sql`
        INSERT INTO campaign_gallery (campaign_id, media_id, display_order, visibility)
        VALUES (${id}::uuid, ${item.image.id}::uuid, ${(index + 1) * 10}, ${item.visibility})
        RETURNING id
      `);
      itemId ??= String(inserted!.id);
    }
    return { id, slug, itemId, keep: gallery.map((item) => item.image.id) };
  }

  /** The campaign's row and its gallery, whole, to show a refused write wrote nothing. */
  async function snapshot(campaign: Campaign) {
    const [row] = await rows(sql`
      SELECT (SELECT to_jsonb(c)::text FROM campaigns c WHERE c.id = ${campaign.id}::uuid) AS campaign,
             (SELECT coalesce(json_agg(to_jsonb(g) ORDER BY g.id), '[]'::json)::text
                FROM campaign_gallery g WHERE g.campaign_id = ${campaign.id}::uuid) AS gallery
    `);
    return `${String(row!.campaign)}\n${String(row!.gallery)}`;
  }

  async function mediaRow(image: Image) {
    const [row] = await rows(
      sql`SELECT to_jsonb(m)::text AS row FROM media m WHERE id = ${image.id}::uuid`,
    );
    return row ? String(row.row) : null;
  }

  async function galleryOf(campaign: Campaign) {
    return (
      await rows(sql`
        SELECT media_id::text AS media_id, visibility::text AS visibility FROM campaign_gallery
         WHERE campaign_id = ${campaign.id}::uuid ORDER BY display_order, id
      `)
    ).map((row) => ({ mediaId: String(row.media_id), visibility: String(row.visibility) }));
  }

  /** The 422's fields and codes, flattened. */
  function problems(response: request.Response) {
    const details = ((response.body as Envelope).error?.details ?? []) as {
      field?: string;
      code?: string;
    }[];
    return details.map((detail) => `${detail.field}:${detail.code}`);
  }

  /** The 422's messages, as the admin reads them. */
  function messages(response: request.Response) {
    const details = ((response.body as Envelope).error?.details ?? []) as { message?: string }[];
    return details.map((detail) => detail.message);
  }

  // -------------------------------------------------------------------------
  // The forced orders
  // -------------------------------------------------------------------------

  /**
   * A test transaction on the suite's own pool that runs `statements` in order
   * and then holds every lock they took until `release()`. `held` resolves
   * with its backend pid once the last statement has run; `done` with its
   * commit.
   */
  function hold(statements: SQL[]) {
    let release!: () => void;
    const released = new Promise<void>((resolve) => (release = resolve));
    let markHeld!: (pid: number) => void;
    const held = new Promise<number>((resolve) => (markHeld = resolve));
    const done = side.db.transaction(async (tx) => {
      const {
        rows: [backend],
      } = await tx.execute(sql`SELECT pg_backend_pid() AS pid`);
      for (const statement of statements) await tx.execute(statement);
      markHeld(Number(backend!.pid));
      await released;
    });
    return { held, release, done };
  }

  /** What the real delete and make-private do first: FOR UPDATE on the image row. */
  const lockImageRow = (image: Image) =>
    sql`SELECT id FROM media WHERE id = ${image.id}::uuid FOR UPDATE`;

  /** The lock every gallery route and campaign save takes on the campaign row. */
  const lockCampaignRow = (campaign: Campaign) =>
    sql`SELECT id FROM campaigns WHERE id = ${campaign.id}::uuid FOR NO KEY UPDATE`;

  /**
   * The delete side: FOR UPDATE on the image row, as the real delete and
   * make-private take first, then (optionally) what they write, held until
   * `release()`.
   */
  function holdImage(image: Image, change: 'delete' | 'private' | 'nothing') {
    const statements = [lockImageRow(image)];
    if (change === 'delete') {
      statements.push(sql`DELETE FROM media WHERE id = ${image.id}::uuid`);
    } else if (change === 'private') {
      statements.push(
        sql`UPDATE media SET visibility = 'private', url = NULL WHERE id = ${image.id}::uuid`,
      );
    }
    return hold(statements);
  }

  /**
   * `holdTransaction` (account-security.spec.ts): holds the app's NEXT
   * transaction open after its last statement and before its commit, until
   * `release()` — the write's, with its locks taken and its rows written.
   * `held` resolves with its backend pid.
   */
  function holdNextTransaction() {
    const db = app.get<{ db: { transaction: Transaction } }>(DATABASE).db;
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
      if (calls !== 1) return real(run, config);
      return real(async (tx) => {
        const result = await run(tx);
        const {
          rows: [backend],
        } = await tx.execute(sql`SELECT pg_backend_pid() AS pid`);
        markHeld(Number(backend!.pid));
        await released;
        return result;
      }, config);
    }) as Transaction);
    return { held, release, restore: () => spy.mockRestore() };
  }

  /**
   * The held transaction's pid, or a clear failure if the write ended without
   * reaching it (a refusal before its last statement would otherwise hang the
   * test). Neither side of the race can reject later, unhandled.
   */
  async function heldOrFailed(
    held: Promise<number>,
    pending: Promise<request.Response>,
  ): Promise<number> {
    const first = await Promise.race([
      held.then((pid) => ({ pid })),
      pending.then(
        (response) => ({ ended: String(response.status) }),
        (error: unknown) => ({ ended: String(error) }),
      ),
    ]);
    if ('pid' in first) return first.pid;
    throw new Error(`The write ended (${first.ended}) before its transaction was held.`);
  }

  /**
   * `waitUntilQueuedBehind` (account-security.spec.ts), filtered by the
   * statement expected to wait and told whether it saw the wait. TRUE once a
   * backend waiting on a lock that `pid` holds is running `statement`; FALSE
   * if `pending` settled first, which means the request never queued — one
   * still waiting cannot settle while the holder holds, so a queued request
   * is always seen. Every caller asserts TRUE: a write that took no lock
   * would otherwise pass an order test on its answer alone.
   */
  async function queuedBehind(
    pid: number,
    pending: Promise<unknown>,
    statement: RegExp,
  ): Promise<boolean> {
    let settled = false;
    void pending.then(
      () => (settled = true),
      () => (settled = true),
    );
    const until = Date.now() + 10_000;
    for (;;) {
      const waiting = await rows(sql`
        SELECT query FROM pg_stat_activity WHERE ${pid}::int = ANY(pg_blocking_pids(pid))
      `);
      if (waiting.some((row) => statement.test(String(row.query)))) return true;
      if (settled) return false;
      if (Date.now() > until) throw new Error(`Nothing queued behind backend ${pid}.`);
      await pause(20);
    }
  }

  /** Can another transaction take this lock on the row right now? */
  async function lockNowait(
    table: 'media' | 'campaigns',
    id: string,
    strength: 'UPDATE' | 'NO KEY UPDATE' | 'SHARE' | 'KEY SHARE',
  ) {
    try {
      await side.db.execute(
        sql`SELECT id FROM ${sql.raw(table)} WHERE id = ${id}::uuid FOR ${sql.raw(strength)} NOWAIT`,
      );
      return 'granted';
    } catch (error) {
      return (error as { code?: string }).code ?? 'error';
    }
  }

  /**
   * What a donor's checkout writes first: a donation row for the campaign. In
   * a transaction of its own that waits at most a second for any lock, and
   * is rolled back, so nothing is kept. 'inserted', or the error's code.
   */
  async function insertDonation(campaign: Campaign): Promise<string> {
    const rollBack = new Error('Roll the test donation back.');
    try {
      await side.db.transaction(async (tx) => {
        await tx.execute(sql`SET LOCAL lock_timeout = '1s'`);
        await tx.execute(sql`
          INSERT INTO donations (reference, campaign_id, amount)
          VALUES (${`CM${randomBytes(8).toString('hex')}`}, ${campaign.id}::uuid, 50000)
        `);
        throw rollBack;
      });
      return 'committed';
    } catch (error) {
      if (error === rollBack || (error as { cause?: unknown }).cause === rollBack)
        return 'inserted';
      return (error as { code?: string }).code ?? String(error);
    }
  }

  // -------------------------------------------------------------------------
  // The four writes that add a use of an image to a campaign
  // -------------------------------------------------------------------------

  interface Assignment {
    name: string;
    field: string;
    /**
     * The 422's code when the image went private while the write waited, and
     * when it was deleted. Making an item public has no delete case: its
     * image is in the gallery already, so the library refuses to delete it.
     */
    refused: { private: string; delete?: string };
    /** The media library's own requests that must wait for the write, then refuse. */
    contenders: ('delete' | 'private')[];
    status: number;
    setUp(image: Image): Promise<Campaign>;
    write(campaign: Campaign, image: Image): Promise<request.Response>;
    /** Does the campaign now use the image (publicly)? */
    uses(campaign: Campaign, image: Image): Promise<boolean>;
  }

  const inGallery = async (campaign: Campaign, image: Image) =>
    (await galleryOf(campaign)).some(
      (item) => item.mediaId === image.id && item.visibility === 'public',
    );

  const assignments: Assignment[] = [
    {
      name: 'a cover, set by a campaign save',
      field: 'coverImage',
      refused: { delete: 'not_in_library', private: 'not_in_library' },
      contenders: ['delete', 'private'],
      status: 200,
      setUp: () => newCampaign(),
      write: (campaign, image) =>
        request(server)
          .patch(`${PREFIX}/admin/campaigns/${campaign.id}`)
          .set(auth())
          .send({ coverImage: image.url, description: 'Saved by the campaign media suite.' })
          .then((response) => response),
      uses: async (campaign, image) =>
        (await rows(sql`SELECT cover_image FROM campaigns WHERE id = ${campaign.id}::uuid`))[0]!
          .cover_image === image.url,
    },
    {
      name: 'a new gallery image, added by a campaign save',
      field: 'galleryMediaIds',
      refused: { delete: 'media_missing', private: 'media_private' },
      contenders: ['delete', 'private'],
      status: 200,
      setUp: async () =>
        newCampaign({ gallery: [{ image: await newImage(), visibility: 'public' }] }),
      write: (campaign, image) =>
        request(server)
          .patch(`${PREFIX}/admin/campaigns/${campaign.id}`)
          .set(auth())
          .send({ galleryMediaIds: [...campaign.keep, image.id] })
          .then((response) => response),
      uses: inGallery,
    },
    {
      name: 'the gallery’s add',
      field: 'mediaId',
      refused: { delete: 'media_missing', private: 'media_private' },
      contenders: ['delete', 'private'],
      status: 201,
      setUp: () => newCampaign(),
      write: (campaign, image) =>
        request(server)
          .post(`${PREFIX}/admin/campaigns/${campaign.id}/gallery`)
          .set(auth())
          .send({ mediaId: image.id })
          .then((response) => response),
      uses: inGallery,
    },
    {
      name: 'making a staff-only gallery item public',
      field: 'visibility',
      refused: { private: 'media_private' },
      contenders: ['private'],
      status: 200,
      setUp: (image) => newCampaign({ gallery: [{ image, visibility: 'private' }] }),
      write: (campaign) =>
        request(server)
          .patch(`${PREFIX}/admin/campaigns/${campaign.id}/gallery/${campaign.itemId}`)
          .set(auth())
          .send({ visibility: 'public' })
          .then((response) => response),
      uses: inGallery,
    },
  ];

  beforeAll(async () => {
    storage = fakeStorage();
    app = await createTestApp({ storage });
    server = app.getHttpServer() as Server;
    // Requests in flight together need ONE listening socket (see
    // account-security.spec.ts): supertest otherwise binds a server per request.
    if (!server.listening) await new Promise<void>((resolve) => server.listen(0, resolve));

    // The harness has already pointed DATABASE_URL at the local test database
    // and refused anything else.
    side = createDatabaseClient({ connectionString: process.env.DATABASE_URL!, maxConnections: 4 });

    const login = await request(server)
      .post(`${PREFIX}/auth/staff/login`)
      .send({ email: TEST_USERS.superAdmin, password: TEST_PASSWORD, totpCode: devTotpCode() });
    token = (login.body as Envelope<{ accessToken: string }>).data!.accessToken;
  }, 60_000);

  afterAll(async () => {
    // Campaigns first: an image a campaign still uses is one the library keeps.
    const mine = sql`(SELECT id FROM campaigns WHERE slug LIKE ${`${STAMP}-%`})`;
    await side?.db.execute(sql`DELETE FROM campaign_gallery WHERE campaign_id IN ${mine}`);
    await side?.db.execute(
      sql`DELETE FROM slug_history WHERE entity_type = 'campaign' AND entity_id IN ${mine}`,
    );
    await side?.db.execute(sql`DELETE FROM slug_history WHERE slug LIKE ${`${STAMP}-%`}`);
    await side?.db.execute(sql`DELETE FROM campaigns WHERE slug LIKE ${`${STAMP}-%`}`);
    for (const id of imageIds) {
      await side?.db.execute(sql`DELETE FROM campaign_gallery WHERE media_id = ${id}::uuid`);
      await side?.db.execute(sql`DELETE FROM media WHERE id = ${id}::uuid`);
    }
    await side?.db.execute(sql`DELETE FROM media WHERE alt_text LIKE ${`${ALT}%`}`);
    await side?.close();
    await app?.close();
  });

  // =========================================================================
  for (const assignment of assignments) {
    describe(assignment.name, () => {
      for (const change of ['delete', 'private'] as const) {
        const code = assignment.refused[change];
        if (!code) continue;

        it(`waits for a ${change === 'delete' ? 'delete' : 'make-private'} in progress, then answers 422 and writes nothing`, async () => {
          const image = await newImage();
          const campaign = await assignment.setUp(image);
          const before = await snapshot(campaign);

          const holder = holdImage(image, change);
          let pending!: Promise<request.Response>;
          let queued = false;
          try {
            const pid = await holder.held;
            pending = assignment.write(campaign, image);
            queued = await queuedBehind(pid, pending, WAITS_ON_IMAGE);
          } finally {
            holder.release();
          }
          await holder.done;

          const response = await pending;
          // It really waited behind the change, on the image, rather than reading past it.
          expect(queued).toBe(true);
          expect(response.status).toBe(422);
          expect(problems(response)).toContain(`${assignment.field}:${code}`);
          expect(await assignment.uses(campaign, image)).toBe(false);
          expect(await snapshot(campaign)).toBe(before);
        });
      }

      for (const contender of assignment.contenders) {
        it(`holds its share lock until it commits, so a real ${contender === 'delete' ? 'delete' : 'make-private'} waits, then answers 409`, async () => {
          const image = await newImage();
          const campaign = await assignment.setUp(image);
          // DELETE is @Sensitive; re-authenticated before the hold, whose count it would join.
          if (contender === 'delete') await reauth();

          const hold = holdNextTransaction();
          let library!: Promise<request.Response>;
          let written!: request.Response;
          let queued = false;
          let imageLock = 'not tried';
          try {
            const pending = assignment.write(campaign, image);
            const pid = await heldOrFailed(hold.held, pending);

            // Every statement of the write has run and nothing is committed.
            // FOR NO KEY UPDATE conflicts with the write's FOR SHARE but not
            // with the FOR KEY SHARE a gallery INSERT's foreign-key check
            // takes on the image, so only the write's own share lock can
            // refuse it. (The real request below waits on either.)
            imageLock = await lockNowait('media', image.id, 'NO KEY UPDATE');
            library =
              contender === 'delete'
                ? request(server)
                    .delete(`${PREFIX}/admin/media/${image.id}`)
                    .set(auth())
                    .then((response) => response)
                : request(server)
                    .patch(`${PREFIX}/admin/media/${image.id}`)
                    .set(auth())
                    .send({ visibility: 'private' })
                    .then((response) => response);
            queued = await queuedBehind(pid, library, WAITS_TO_LOCK_IMAGE);

            hold.release();
            written = await pending;
          } finally {
            hold.release();
            hold.restore();
          }
          const refusal = await library;

          expect(imageLock).toBe('55P03');
          expect(queued).toBe(true);
          expect(written.status).toBe(assignment.status);
          expect(await assignment.uses(campaign, image)).toBe(true);

          // The library's scan ran after the write committed, and saw the use.
          expect(refusal.status).toBe(409);
          expect(errorCode(refusal.body as Envelope)).toBe('CONFLICT');
          expect((refusal.body as Envelope).error?.message).toBe(
            contender === 'delete' ? MEDIA_IN_USE : MEDIA_SHOWN,
          );
          expect((refusal.body as Envelope).error?.details).toContainEqual(
            expect.objectContaining({
              code: 'media_in_use',
              entityType: 'campaign',
              entityId: campaign.id,
            }),
          );
          const [row] = await rows(
            sql`SELECT visibility::text AS visibility, url FROM media WHERE id = ${image.id}::uuid`,
          );
          expect(row).toEqual({ visibility: 'public', url: image.url });
        });
      }

      it('answers 409 "being changed" after waiting five seconds for the image, writing nothing', async () => {
        const image = await newImage();
        const campaign = await assignment.setUp(image);
        const before = await snapshot(campaign);

        const holder = holdImage(image, 'nothing');
        let pending!: Promise<request.Response>;
        let outcome: request.Response | 'still waiting' = 'still waiting';
        let waited = 0;
        let queued = false;
        try {
          const pid = await holder.held;
          const started = Date.now();
          pending = assignment.write(campaign, image);
          queued = await queuedBehind(pid, pending, WAITS_ON_IMAGE);
          // Twice the bound. A write still waiting then would wait for ever, so
          // the holder lets go regardless and the test says so, not a timeout.
          outcome = await Promise.race([
            pending,
            pause(10_000).then(() => 'still waiting' as const),
          ]);
          waited = Date.now() - started;
        } finally {
          holder.release();
        }
        await holder.done;
        await pending;

        expect(queued).toBe(true);
        expect(outcome).not.toBe('still waiting');
        const response = outcome as request.Response;
        expect(response.status).toBe(409);
        expect(errorCode(response.body as Envelope)).toBe('CONFLICT');
        expect((response.body as Envelope).error?.message).toBe(MEDIA_BUSY);
        expect(waited).toBeGreaterThanOrEqual(4_900);
        expect(await snapshot(campaign)).toBe(before);
      }, 30_000);

      it('locks the image before the campaign row (THE ORDER)', async () => {
        const image = await newImage();
        const campaign = await assignment.setUp(image);

        // A colleague's save holds the campaign row, so the write stops there.
        const holder = hold([lockCampaignRow(campaign)]);
        let pending!: Promise<request.Response>;
        let queued = false;
        let imageLock = 'not tried';
        try {
          const pid = await holder.held;
          pending = assignment.write(campaign, image);
          queued = await queuedBehind(pid, pending, WAITS_ON_CAMPAIGN);
          // Waiting for the campaign, the write already holds the image's share
          // lock, so a delete's first step cannot take the image now. A write
          // that locked the campaign first would be waiting with the image free.
          imageLock = await lockNowait('media', image.id, 'UPDATE');
        } finally {
          holder.release();
        }
        await holder.done;

        const response = await pending;
        expect(queued).toBe(true);
        expect(imageLock).toBe('55P03');
        expect(response.status).toBe(assignment.status);
        expect(await assignment.uses(campaign, image)).toBe(true);
      });
    });
  }

  // =========================================================================
  describe('the campaign row is locked FOR NO KEY UPDATE', () => {
    it.each<[string, (campaign: Campaign, image: Image) => Promise<request.Response>, number]>([
      [
        'a campaign save',
        (campaign) =>
          request(server)
            .patch(`${PREFIX}/admin/campaigns/${campaign.id}`)
            .set(auth())
            .send({ description: 'Saved while a donor checked out.' })
            .then((response) => response),
        200,
      ],
      [
        'a gallery add',
        (campaign, image) =>
          request(server)
            .post(`${PREFIX}/admin/campaigns/${campaign.id}/gallery`)
            .set(auth())
            .send({ mediaId: image.id })
            .then((response) => response),
        201,
      ],
    ])(
      'lets a donor’s checkout record a donation for the campaign while %s holds its row',
      async (_label, write, status) => {
        const image = await newImage();
        const campaign = await newCampaign();

        const hold = holdNextTransaction();
        let saveLock = 'not tried';
        let captureLock = 'not tried';
        let donation = 'not tried';
        let written!: request.Response;
        try {
          const pending = write(campaign, image);
          await heldOrFailed(hold.held, pending);

          // The write holds the row: another save, a gallery route and the
          // payment capture's FOR UPDATE would all wait for it.
          saveLock = await lockNowait('campaigns', campaign.id, 'NO KEY UPDATE');
          captureLock = await lockNowait('campaigns', campaign.id, 'UPDATE');
          // A donation's INSERT takes only FOR KEY SHARE on the row, for its
          // foreign key: with FOR UPDATE held it would wait, and time out here.
          donation = await insertDonation(campaign);

          hold.release();
          written = await pending;
        } finally {
          hold.release();
          hold.restore();
        }

        expect(saveLock).toBe('55P03');
        expect(captureLock).toBe('55P03');
        expect(donation).toBe('inserted');
        expect(written.status).toBe(status);
        // Rolled back: the suite leaves no donation behind.
        const [left] = await rows(
          sql`SELECT count(*)::int AS n FROM donations WHERE campaign_id = ${campaign.id}::uuid`,
        );
        expect(Number(left!.n)).toBe(0);
      },
    );

    it.each<[string, (campaign: Campaign, image: Image) => Promise<request.Response>]>([
      [
        'add',
        (campaign, image) =>
          request(server)
            .post(`${PREFIX}/admin/campaigns/${campaign.id}/gallery`)
            .set(auth())
            .send({ mediaId: image.id })
            .then((response) => response),
      ],
      [
        'reorder',
        (campaign) =>
          request(server)
            .put(`${PREFIX}/admin/campaigns/${campaign.id}/gallery/order`)
            .set(auth())
            .send({ ids: [campaign.itemId] })
            .then((response) => response),
      ],
      [
        'remove',
        (campaign) =>
          request(server)
            .delete(`${PREFIX}/admin/campaigns/${campaign.id}/gallery/${campaign.itemId}`)
            .set(auth())
            .then((response) => response),
      ],
    ])(
      'answers a gallery %s that waited five seconds for a save of the campaign with 409, changing nothing',
      async (_label, write) => {
        const image = await newImage();
        const campaign = await newCampaign({
          gallery: [{ image: await newImage(), visibility: 'public' }],
        });
        const before = await snapshot(campaign);

        const holder = hold([lockCampaignRow(campaign)]);
        let pending!: Promise<request.Response>;
        let outcome: request.Response | 'still waiting' = 'still waiting';
        let queued = false;
        try {
          const pid = await holder.held;
          pending = write(campaign, image);
          queued = await queuedBehind(pid, pending, WAITS_ON_CAMPAIGN);
          outcome = await Promise.race([
            pending,
            pause(10_000).then(() => 'still waiting' as const),
          ]);
        } finally {
          holder.release();
        }
        await holder.done;
        await pending;

        expect(queued).toBe(true);
        expect(outcome).not.toBe('still waiting');
        const response = outcome as request.Response;
        expect(response.status).toBe(409);
        expect(errorCode(response.body as Envelope)).toBe('CONFLICT');
        // The wait that ran out was on the campaign, not on the image.
        expect((response.body as Envelope).error?.message).toBe(BEING_SAVED);
        expect(await snapshot(campaign)).toBe(before);
      },
      30_000,
    );

    /*
      A RENAME TAKES ITS STRONGEST LOCK FIRST. The slug is a key column (its
      unique index), so the UPDATE that changes it needs FOR UPDATE; a save
      that took FOR NO KEY UPDATE and upgraded at that UPDATE would wait for
      checkouts while already holding the row. The holder here is what a
      checkout's INSERT of a donation holds on the campaign until it commits:
      FOR KEY SHARE. A plain save does not wait for it at all; a rename waits,
      at its FIRST lock of the campaign row, taken FOR UPDATE.
    */
    it('locks FOR UPDATE from the first statement only for a save that renames the slug', async () => {
      const campaign = await newCampaign();
      const checkout = hold([
        sql`SELECT id FROM campaigns WHERE id = ${campaign.id}::uuid FOR KEY SHARE`,
      ]);
      let plain!: request.Response;
      let pending!: Promise<request.Response>;
      let queued = false;
      try {
        const pid = await checkout.held;

        // Answered while the checkout still holds its lock.
        plain = await request(server)
          .patch(`${PREFIX}/admin/campaigns/${campaign.id}`)
          .set(auth())
          .send({ description: 'Saved while a donor checked out.' });

        pending = request(server)
          .patch(`${PREFIX}/admin/campaigns/${campaign.id}`)
          .set(auth())
          .send({ slug: `${campaign.slug}-renamed` })
          .then((response) => response);
        queued = await queuedBehind(
          pid,
          pending,
          /^select .* from "campaigns" where .* for update$/,
        );
      } finally {
        checkout.release();
      }
      await checkout.done;
      const renamed = await pending;

      expect(plain.status).toBe(200);
      expect(queued).toBe(true);
      expect(renamed.status).toBe(200);
      const [row] = await rows(
        sql`SELECT slug, description FROM campaigns WHERE id = ${campaign.id}::uuid`,
      );
      expect(row).toEqual({
        slug: `${campaign.slug}-renamed`,
        description: 'Saved while a donor checked out.',
      });
    });
  });

  // =========================================================================
  describe('the gallery item PATCH changes the item, not the image', () => {
    it('makes an item private without touching the image row', async () => {
      const image = await newImage();
      // Another use of the same image, which must keep its picture.
      const other = await newCampaign({ cover: image.url });
      const campaign = await newCampaign({ gallery: [{ image, visibility: 'public' }] });
      const before = await mediaRow(image);

      const response = await request(server)
        .patch(`${PREFIX}/admin/campaigns/${campaign.id}/gallery/${campaign.itemId}`)
        .set(auth())
        .send({ visibility: 'private' });

      expect(response.status).toBe(200);
      expect(await galleryOf(campaign)).toEqual([{ mediaId: image.id, visibility: 'private' }]);
      // Not its visibility, not its url, not even its updated_at.
      expect(await mediaRow(image)).toBe(before);
      const [cover] = await rows(sql`
        SELECT m.visibility::text AS visibility, m.url FROM campaigns c
          JOIN media m ON m.url = c.cover_image WHERE c.id = ${other.id}::uuid
      `);
      expect(cover).toEqual({ visibility: 'public', url: image.url });
    });

    it('refuses to make an item public while its image is private, changing nothing', async () => {
      const secret = await newImage('private');
      const campaign = await newCampaign({ gallery: [{ image: secret, visibility: 'private' }] });
      const before = await snapshot(campaign);
      const media = await mediaRow(secret);

      const response = await request(server)
        .patch(`${PREFIX}/admin/campaigns/${campaign.id}/gallery/${campaign.itemId}`)
        .set(auth())
        .send({ visibility: 'public' });

      expect(response.status).toBe(422);
      expect(problems(response)).toEqual(['visibility:media_private']);
      // About this item's image, and where to change it.
      expect(messages(response)).toEqual([
        'This image is private. Make it public in the media library first.',
      ]);
      expect(await snapshot(campaign)).toBe(before);
      expect(await mediaRow(secret)).toBe(media);
    });

    it('still writes an alt text to the image, under FOR NO KEY UPDATE taken before the campaign', async () => {
      const image = await newImage();
      const campaign = await newCampaign({ gallery: [{ image, visibility: 'public' }] });
      const altText = `${ALT} edited in the gallery`;

      const holder = hold([lockCampaignRow(campaign)]);
      let pending!: Promise<request.Response>;
      let queued = false;
      let share = 'not tried';
      let keyShare = 'not tried';
      try {
        const pid = await holder.held;
        pending = request(server)
          .patch(`${PREFIX}/admin/campaigns/${campaign.id}/gallery/${campaign.itemId}`)
          .set(auth())
          .send({ altText, caption: 'A caption from the gallery.' })
          .then((response) => response);
        queued = await queuedBehind(pid, pending, WAITS_ON_CAMPAIGN);
        // Waiting for the campaign, it already holds the image FOR NO KEY
        // UPDATE: a share lock (another save adding the image) must wait,
        // which it would not for a share lock of its own; a key-share lock
        // (a foreign-key check) need not.
        share = await lockNowait('media', image.id, 'SHARE');
        keyShare = await lockNowait('media', image.id, 'KEY SHARE');
      } finally {
        holder.release();
      }
      await holder.done;

      const response = await pending;
      expect(queued).toBe(true);
      expect(share).toBe('55P03');
      expect(keyShare).toBe('granted');
      expect(response.status).toBe(200);
      const [row] = await rows(sql`
        SELECT alt_text, caption, visibility::text AS visibility FROM media WHERE id = ${image.id}::uuid
      `);
      expect(row).toEqual({
        alt_text: altText,
        caption: 'A caption from the gallery.',
        visibility: 'public',
      });
    });

    it('answers 404 for an item of a deleted campaign, changing nothing', async () => {
      const image = await newImage();
      const campaign = await newCampaign({ gallery: [{ image, visibility: 'private' }] });
      await side.db.execute(
        sql`UPDATE campaigns SET deleted_at = now() WHERE id = ${campaign.id}::uuid`,
      );
      const before = await snapshot(campaign);
      const media = await mediaRow(image);
      const item = `${PREFIX}/admin/campaigns/${campaign.id}/gallery/${campaign.itemId}`;

      const responses = [
        await request(server).patch(item).set(auth()).send({ visibility: 'public' }),
        await request(server)
          .patch(item)
          .set(auth())
          .send({ altText: `${ALT} never written` }),
        await request(server).patch(item).set(auth()).send({ displayOrder: 1 }),
        await request(server).delete(item).set(auth()),
      ];

      for (const response of responses) {
        expect(response.status).toBe(404);
        expect(errorCode(response.body as Envelope)).toBe('NOT_FOUND');
      }
      expect(await snapshot(campaign)).toBe(before);
      expect(await mediaRow(image)).toBe(media);
    });

    it('refuses to add an image that is not in the library with 422, adding nothing', async () => {
      const campaign = await newCampaign();
      const response = await request(server)
        .post(`${PREFIX}/admin/campaigns/${campaign.id}/gallery`)
        .set(auth())
        .send({ mediaId: randomUUID() });

      expect(response.status).toBe(422);
      expect(problems(response)).toEqual(['mediaId:media_missing']);
      expect(messages(response)).toEqual(['That image is not in the media library.']);
      expect(await galleryOf(campaign)).toEqual([]);
    });

    it('adds a private image only as a staff-only item, saying what to do otherwise', async () => {
      const secret = await newImage('private');
      const campaign = await newCampaign();
      const add = (body: Record<string, unknown>) =>
        request(server)
          .post(`${PREFIX}/admin/campaigns/${campaign.id}/gallery`)
          .set(auth())
          .send({ mediaId: secret.id, ...body });

      const refused = await add({});
      expect(refused.status).toBe(422);
      expect(problems(refused)).toEqual(['mediaId:media_private']);
      expect(messages(refused)).toEqual([
        'That image is private. Make it public in the media library first.',
      ]);
      expect(await galleryOf(campaign)).toEqual([]);

      const staffOnly = await add({ visibility: 'private' });
      expect(staffOnly.status).toBe(201);
      expect(await galleryOf(campaign)).toEqual([{ mediaId: secret.id, visibility: 'private' }]);
    });
  });

  // =========================================================================
  describe('campaign saves and the images they name', () => {
    it('refuses a gallery image that is not in the library with 422 (not a 500), writing nothing', async () => {
      const base = await newImage();
      const campaign = await newCampaign({ gallery: [{ image: base, visibility: 'public' }] });
      const before = await snapshot(campaign);

      const response = await request(server)
        .patch(`${PREFIX}/admin/campaigns/${campaign.id}`)
        .set(auth())
        .send({ title: `Never saved ${STAMP}`, galleryMediaIds: [base.id, randomUUID()] });

      expect(response.status).toBe(422);
      expect(problems(response)).toEqual(['galleryMediaIds:media_missing']);
      expect(await snapshot(campaign)).toBe(before);
    });

    it('refuses a NEW gallery image that is private: it would be a public item', async () => {
      const base = await newImage();
      const secret = await newImage('private');
      const campaign = await newCampaign({ gallery: [{ image: base, visibility: 'public' }] });
      const before = await snapshot(campaign);

      const response = await request(server)
        .patch(`${PREFIX}/admin/campaigns/${campaign.id}`)
        .set(auth())
        .send({ galleryMediaIds: [base.id, secret.id] });

      expect(response.status).toBe(422);
      expect(problems(response)).toEqual(['galleryMediaIds:media_private']);
      expect(await snapshot(campaign)).toBe(before);
    });

    it('keeps what the campaign already holds — a cover from before the library, a staff-only item — on an unrelated save', async () => {
      const secret = await newImage('private');
      const legacy = `/images/${STAMP}-legacy.webp`;
      const campaign = await newCampaign({
        cover: legacy,
        gallery: [{ image: secret, visibility: 'private' }],
      });

      // The form posts back everything it shows; the id in upper case, as a
      // route accepts it.
      const response = await request(server)
        .patch(`${PREFIX}/admin/campaigns/${campaign.id}`)
        .set(auth())
        .send({
          coverImage: legacy,
          galleryMediaIds: [secret.id.toUpperCase()],
          description: 'Edited by the campaign media suite.',
        });

      expect(response.status).toBe(200);
      expect(await galleryOf(campaign)).toEqual([{ mediaId: secret.id, visibility: 'private' }]);
      const [row] = await rows(
        sql`SELECT cover_image, description FROM campaigns WHERE id = ${campaign.id}::uuid`,
      );
      expect(row).toEqual({
        cover_image: legacy,
        description: 'Edited by the campaign media suite.',
      });

      // A different value that is not a library image is still refused.
      const changed = await request(server)
        .patch(`${PREFIX}/admin/campaigns/${campaign.id}`)
        .set(auth())
        .send({ coverImage: `/images/${STAMP}-other.webp` });
      expect(changed.status).toBe(422);
      expect(problems(changed)).toEqual(['coverImage:not_in_library']);
    });

    it('checks every image on create, before any row is written', async () => {
      const secret = await newImage('private');
      const cases: [string, Record<string, unknown>, string][] = [
        ['missing', { galleryMediaIds: [randomUUID()] }, 'galleryMediaIds:media_missing'],
        ['private', { galleryMediaIds: [secret.id] }, 'galleryMediaIds:media_private'],
        [
          'elsewhere',
          { coverImage: 'https://elsewhere.example/x.jpg' },
          'coverImage:not_in_library',
        ],
      ];
      for (const [label, body, problem] of cases) {
        const slug = `${STAMP}-refused-${label}`;
        const response = await request(server)
          .post(`${PREFIX}/admin/campaigns`)
          .set(auth())
          .send({ title: `Refused ${STAMP} ${label}`, slug, ...body });
        expect(response.status).toBe(422);
        expect(problems(response)).toEqual([problem]);
        expect(await rows(sql`SELECT id FROM campaigns WHERE slug = ${slug}`)).toEqual([]);
      }

      // And a cover and a gallery image from the library are written together.
      const image = await newImage();
      const slug = `${STAMP}-created`;
      const created = await request(server)
        .post(`${PREFIX}/admin/campaigns`)
        .set(auth())
        .send({
          title: `Created ${STAMP}`,
          slug,
          coverImage: image.url,
          galleryMediaIds: [image.id],
        });
      expect(created.status).toBe(201);
      const id = (created.body as Envelope<{ id: string }>).data!.id;
      // Off every list at once (see the note at the top of this file).
      await side.db.execute(sql`UPDATE campaigns SET status = 'archived' WHERE id = ${id}::uuid`);
      expect(await galleryOf({ id, slug, keep: [] })).toEqual([
        { mediaId: image.id, visibility: 'public' },
      ]);
      const [row] = await rows(sql`SELECT cover_image FROM campaigns WHERE id = ${id}::uuid`);
      expect(row!.cover_image).toBe(image.url);
    });
  });

  // =========================================================================
  describe('"already held" is judged from the locked campaign row', () => {
    /*
      The three-request gap (challenge problem 6). The save's form still shows
      an image the campaign held when it was opened. Meanwhile a colleague took
      the image off the campaign, and a delete then removed it: it had no use
      left, so the delete was right. A save that judged "already held" from a
      read made before its transaction would write the deleted image back.
      Both later steps run in one held transaction here, so the order is fixed.
    */
    it('a cover the campaign no longer holds is refused, not written back', async () => {
      const gone = await newImage();
      const replacement = await newImage();
      const campaign = await newCampaign({ cover: gone.url });

      const holder = hold([
        lockCampaignRow(campaign),
        sql`UPDATE campaigns SET cover_image = ${replacement.url} WHERE id = ${campaign.id}::uuid`,
        lockImageRow(gone),
        sql`DELETE FROM media WHERE id = ${gone.id}::uuid`,
      ]);
      let pending!: Promise<request.Response>;
      let queued = false;
      try {
        const pid = await holder.held;
        pending = request(server)
          .patch(`${PREFIX}/admin/campaigns/${campaign.id}`)
          .set(auth())
          .send({ coverImage: gone.url, description: 'Edited while its cover was replaced.' })
          .then((response) => response);
        queued = await queuedBehind(pid, pending, WAITS_ON_IMAGE);
      } finally {
        holder.release();
      }
      await holder.done;

      const response = await pending;
      expect(queued).toBe(true);
      expect(response.status).toBe(422);
      expect(problems(response)).toEqual(['coverImage:not_in_library']);
      const [row] = await rows(
        sql`SELECT cover_image, description FROM campaigns WHERE id = ${campaign.id}::uuid`,
      );
      expect(row).toEqual({ cover_image: replacement.url, description: null });
    });

    it('a gallery image the campaign no longer holds is refused, not written back', async () => {
      const kept = await newImage();
      const gone = await newImage();
      const campaign = await newCampaign({
        gallery: [
          { image: kept, visibility: 'public' },
          { image: gone, visibility: 'public' },
        ],
      });

      // The gallery's remove, then the library's delete of the image.
      const holder = hold([
        lockCampaignRow(campaign),
        sql`DELETE FROM campaign_gallery WHERE campaign_id = ${campaign.id}::uuid AND media_id = ${gone.id}::uuid`,
        lockImageRow(gone),
        sql`DELETE FROM media WHERE id = ${gone.id}::uuid`,
      ]);
      let pending!: Promise<request.Response>;
      let queued = false;
      try {
        const pid = await holder.held;
        pending = request(server)
          .patch(`${PREFIX}/admin/campaigns/${campaign.id}`)
          .set(auth())
          .send({ galleryMediaIds: [kept.id, gone.id], description: 'Never saved.' })
          .then((response) => response);
        queued = await queuedBehind(pid, pending, WAITS_ON_IMAGE);
      } finally {
        holder.release();
      }
      await holder.done;

      const response = await pending;
      expect(queued).toBe(true);
      expect(response.status).toBe(422);
      expect(problems(response)).toEqual(['galleryMediaIds:media_missing']);
      expect(await galleryOf(campaign)).toEqual([{ mediaId: kept.id, visibility: 'public' }]);
    });
  });
});
