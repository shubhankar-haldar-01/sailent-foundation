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
 * The images inside a campaign's story, and a delete (or make-private) of the
 * same image at the same moment (2026-11-28, owner: "go ahead with all").
 *
 * ══════════════════════════════════════════════════════════════════════════
 * A campaign's story (`campaigns.description`) is Markdown written in the
 * blog's editor, which inserts media-library images. A campaign save locks
 * every image the NEW story names FOR SHARE — in the same statement as its
 * cover and gallery images, before the campaign row (THE ORDER,
 * `media-locks.ts`) — and refuses with 422 on `description`, as the blog
 * refuses an article body, a story that ADDS a private library image or the
 * address of a library upload that is gone. Deleting an image, or making it
 * private, takes FOR UPDATE on its row and only then scans every use, the
 * story included (`media-usage.ts`). Each order of the two is forced here
 * with a held transaction rather than left to timing:
 *
 *   1. the delete (or make-private) holds the row and changes it; the save
 *      queues behind it, in the statement that locks the story's images, and
 *      once that commits answers 422 on `description`, having written nothing;
 *   2. the save holds its share lock until it commits; a REAL delete (or
 *      make-private) through the media library queues behind it, and once
 *      the save commits answers 409, naming the campaign in its details;
 *   3. a save never waits more than the bound: 409 "being changed".
 *
 * Every campaign and image here is the suite's own, made and removed by it;
 * the campaigns are ARCHIVED, so no other suite picks one from the admin's
 * default list or the public site. Holders and polling run on a connection
 * pool of the suite's own, not the app's (five connections in development).
 * ══════════════════════════════════════════════════════════════════════════
 */
const STAMP = `cstory-${randomUUID().slice(0, 8)}`;
const ALT = `Campaign story spec ${STAMP}`;
const NO_PHOTO = 'A story with no photograph.';

/**
 * The statements a request waits in, so that a waiter from another suite can
 * never count, and so that each test sees the wait it means:
 * - the save's image lock WITH THE STORY'S TEXT IN IT (`namesImage`'s
 *   `strpos`), not merely any lock on `media`;
 * - the save's lock of the campaign row;
 * - the media library's own first step, FOR UPDATE on the image row.
 */
const WAITS_ON_STORY_IMAGE = /FROM media m[\s\S]*strpos\([\s\S]*FOR SHARE/;
const WAITS_ON_CAMPAIGN = /from "campaigns" where [\s\S]* for no key update/;
const WAITS_TO_LOCK_IMAGE = /from "media" where [\s\S]* for update/;

const STORY_PRIVATE =
  'The story shows a private image. Make it public in the media library, or remove it from the story.';
const STORY_MISSING =
  'The story shows an image that is no longer in the media library. Remove it, or choose another.';

interface Image {
  id: string;
  key: string;
  url: string;
}

interface Campaign {
  id: string;
  slug: string;
  title: string;
}

interface Tx {
  execute(query: unknown): Promise<{ rows: Record<string, unknown>[] }>;
}
type Transaction = <T>(run: (tx: Tx) => Promise<T>, config?: unknown) => Promise<T>;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** A story as the editor writes it, showing each address as an image. */
const storyShowing = (...addresses: string[]) =>
  [
    '## Why this matters',
    'Some words about the campaign.',
    ...addresses.map((address, index) => `![Photo ${index + 1}](${address})`),
    'More words.',
  ].join('\n\n');

/** The address of a library upload that has no row: the key format, a key nobody holds. */
const goneKey = () => `media/2026/11/${randomBytes(16).toString('hex')}.webp`;

describe('The images in a campaign’s story at the same moment as a delete (integration)', () => {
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

  /** Images in the order Postgres sorts them (`ORDER BY id`, as the locks are taken). */
  async function inIdOrder(...images: Image[]): Promise<Image[]> {
    const ids = await rows(sql`
      SELECT id::text AS id FROM media
       WHERE id IN (${sql.join(
         images.map((image) => sql`${image.id}::uuid`),
         sql`, `,
       )})
       ORDER BY id
    `);
    return ids.map((row) => images.find((image) => image.id === row.id)!);
  }

  /** An archived campaign of the suite's own, with this story. */
  async function newCampaign(description: string | null = NO_PHOTO): Promise<Campaign> {
    made += 1;
    const slug = `${STAMP}-${made}`;
    const title = `Campaign story ${STAMP} #${made}`;
    const [row] = await rows(sql`
      INSERT INTO campaigns (title, slug, fundraising_goal, status, description)
      VALUES (${title}, ${slug}, 100000, 'archived', ${description})
      RETURNING id
    `);
    return { id: String(row!.id), slug, title };
  }

  /** The campaign's row and its gallery, whole, to show a refused save wrote nothing. */
  async function snapshot(campaign: Campaign) {
    const [row] = await rows(sql`
      SELECT (SELECT to_jsonb(c)::text FROM campaigns c WHERE c.id = ${campaign.id}::uuid) AS campaign,
             (SELECT coalesce(json_agg(to_jsonb(g) ORDER BY g.id), '[]'::json)::text
                FROM campaign_gallery g WHERE g.campaign_id = ${campaign.id}::uuid) AS gallery
    `);
    return `${String(row!.campaign)}\n${String(row!.gallery)}`;
  }

  async function storyOf(campaign: Campaign): Promise<string | null> {
    const [row] = await rows(
      sql`SELECT description FROM campaigns WHERE id = ${campaign.id}::uuid`,
    );
    return (row?.description as string | null) ?? null;
  }

  const save = (campaign: Campaign, body: Record<string, unknown>) =>
    request(server)
      .patch(`${PREFIX}/admin/campaigns/${campaign.id}`)
      .set(auth())
      .send(body)
      .then((response) => response);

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
  // The forced orders (campaign-media.spec.ts has the same helpers)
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

  /** The lock every campaign save and gallery route takes on the campaign row. */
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
   * `release()` — the save's, with its locks taken and its rows written.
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
   * The held transaction's pid, or a clear failure if the save ended without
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
    throw new Error(`The save ended (${first.ended}) before its transaction was held.`);
  }

  /**
   * `waitUntilQueuedBehind` (account-security.spec.ts, as campaign-media.spec.ts
   * filters it): TRUE once a backend waiting on a lock that `pid` holds is
   * running `statement`; FALSE if `pending` settled first, which means the
   * request never queued there — one still waiting cannot settle while the
   * holder holds, so a queued request is always seen. Every caller asserts
   * TRUE: a save that took no lock on the story's images would otherwise pass
   * an order test on its answer alone.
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
    strength: 'UPDATE' | 'NO KEY UPDATE',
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
  describe('a campaign save and the images its story shows', () => {
    it('refuses a story that adds a private library image, on `description`, writing nothing', async () => {
      const secret = await newImage('private');
      const campaign = await newCampaign();
      const before = await snapshot(campaign);

      // The library gives a private image only a signed address, with its key in it.
      const response = await save(campaign, {
        description: storyShowing(`https://media.example.test/${secret.key}?X-Amz-Signature=abc`),
      });

      expect(response.status).toBe(422);
      expect(problems(response)).toEqual(['description:media_private']);
      expect(messages(response)).toEqual([STORY_PRIVATE]);
      expect(await snapshot(campaign)).toBe(before);
    });

    it('refuses a story that adds the address of a library upload that is gone, however it is written', async () => {
      const campaign = await newCampaign();
      const before = await snapshot(campaign);

      for (const address of [
        (key: string) => `https://media.example.test/${key}`,
        (key: string) => `https://old-host.example.test/${key}?v=2`,
        (key: string) => `/uploads/${key} "A title"`,
      ]) {
        const response = await save(campaign, { description: storyShowing(address(goneKey())) });
        expect(response.status, address('…')).toBe(422);
        expect(problems(response)).toEqual(['description:media_missing']);
        expect(messages(response)).toEqual([STORY_MISSING]);
      }
      expect(await snapshot(campaign)).toBe(before);
    });

    it('accepts outside images and a public library image, which then counts as a use', async () => {
      const image = await newImage();
      const campaign = await newCampaign();
      const hex = randomBytes(16).toString('hex');
      const story = storyShowing(
        'https://images.example.org/photo.jpg',
        // An outside site's own dated media folder, and a longer token: not library keys.
        'https://example.org/media/2024/05/fundraiser2024.jpg',
        `https://cdn.example.org/media/2026/11/${hex}.webpx`,
        image.url,
      );

      const response = await save(campaign, { description: story });
      expect(response.status).toBe(200);
      expect(await storyOf(campaign)).toBe(story);

      // The media page lists the story as a use, with the campaign to link to.
      const detail = await request(server)
        .get(`${PREFIX}/admin/media/${image.id}`)
        .set(auth())
        .expect(200);
      expect((detail.body as Envelope<{ usages: unknown[] }>).data!.usages).toEqual([
        {
          kind: 'campaign story image',
          entityType: 'campaign',
          entityId: campaign.id,
          title: campaign.title,
          status: 'archived',
          public: true,
          description: `A photo in the story of campaign “${campaign.title}”`,
        },
      ]);
    });

    it('leaves alone the images the story already showed: a private one, and a gone address', async () => {
      const secret = await newImage('private');
      const held = storyShowing(
        `https://media.example.test/${secret.key}`,
        `https://media.example.test/${goneKey()}`,
      );
      const campaign = await newCampaign(held);

      // The form posts the story back with other text edited: never refused over them.
      const edited = await save(campaign, { description: `An edited opening.\n\n${held}` });
      expect(edited.status).toBe(200);

      // They are still the only ones: adding another gone address is refused.
      const another = await save(campaign, {
        description: `${held}\n\n![Another](https://media.example.test/${goneKey()})`,
      });
      expect(another.status).toBe(422);
      expect(problems(another)).toEqual(['description:media_missing']);
      expect(await storyOf(campaign)).toBe(`An edited opening.\n\n${held}`);
    });

    it('checks the story on create too, before any row is written', async () => {
      const secret = await newImage('private');
      const cases: [string, string, string][] = [
        [
          'private',
          storyShowing(`https://media.example.test/${secret.key}`),
          'description:media_private',
        ],
        [
          'gone',
          storyShowing(`https://media.example.test/${goneKey()}`),
          'description:media_missing',
        ],
      ];
      for (const [label, description, problem] of cases) {
        const slug = `${STAMP}-refused-${label}`;
        const response = await request(server)
          .post(`${PREFIX}/admin/campaigns`)
          .set(auth())
          .send({ title: `Refused ${STAMP} ${label}`, slug, description });
        expect(response.status).toBe(422);
        expect(problems(response)).toEqual([problem]);
        expect(await rows(sql`SELECT id FROM campaigns WHERE slug = ${slug}`)).toEqual([]);
      }

      // And a story with a public library image is written.
      const image = await newImage();
      const slug = `${STAMP}-created`;
      const created = await request(server)
        .post(`${PREFIX}/admin/campaigns`)
        .set(auth())
        .send({ title: `Created ${STAMP}`, slug, description: storyShowing(image.url) });
      expect(created.status).toBe(201);
      const id = (created.body as Envelope<{ id: string }>).data!.id;
      // Off every list at once (see the note at the top of this file).
      await side.db.execute(sql`UPDATE campaigns SET status = 'archived' WHERE id = ${id}::uuid`);
      expect(await storyOf({ id, slug, title: '' })).toBe(storyShowing(image.url));
    });

    /*
      The three-request gap. The save's form still shows a photo the story
      held when it was opened. Meanwhile a colleague took the photo out of the
      story, and a delete then removed the image: it had no use left, so the
      delete was right. A save that judged "already shown" from a read made
      before its transaction would write the deleted image back. Both later
      steps run in one held transaction here, so the order is fixed.
    */
    it('judges "already shown" from the locked campaign row, so a deleted photo is not written back', async () => {
      const gone = await newImage();
      const held = storyShowing(gone.url);
      const campaign = await newCampaign(held);
      const without = 'A story without its photograph.';

      const holder = hold([
        lockCampaignRow(campaign),
        sql`UPDATE campaigns SET description = ${without} WHERE id = ${campaign.id}::uuid`,
        lockImageRow(gone),
        sql`DELETE FROM media WHERE id = ${gone.id}::uuid`,
      ]);
      let pending!: Promise<request.Response>;
      let queued = false;
      try {
        const pid = await holder.held;
        // Only other text changed; the photo is still in what the form sends.
        pending = save(campaign, { description: `${held}\n\nAn edited closing line.` });
        queued = await queuedBehind(pid, pending, WAITS_ON_STORY_IMAGE);
      } finally {
        holder.release();
      }
      await holder.done;

      const response = await pending;
      expect(queued).toBe(true);
      expect(response.status).toBe(422);
      expect(problems(response)).toEqual(['description:media_missing']);
      expect(await storyOf(campaign)).toBe(without);
    });
  });

  // =========================================================================
  describe('a save and a delete (or make-private) of a story image at the same moment', () => {
    for (const change of ['delete', 'private'] as const) {
      const code = change === 'delete' ? 'media_missing' : 'media_private';
      const what = change === 'delete' ? 'delete' : 'make-private';

      it(`waits for a ${what} in progress, locking the story's images, then answers 422 and writes nothing`, async () => {
        const image = await newImage();
        const campaign = await newCampaign();
        const before = await snapshot(campaign);

        const holder = holdImage(image, change);
        let pending!: Promise<request.Response>;
        let queued = false;
        try {
          const pid = await holder.held;
          pending = save(campaign, { description: storyShowing(image.url) });
          queued = await queuedBehind(pid, pending, WAITS_ON_STORY_IMAGE);
        } finally {
          holder.release();
        }
        await holder.done;

        const response = await pending;
        // It really waited behind the change, on the story's image, rather than reading past it.
        expect(queued).toBe(true);
        expect(response.status).toBe(422);
        expect(problems(response)).toEqual([`description:${code}`]);
        expect(await snapshot(campaign)).toBe(before);
      });

      it(`refuses a NEW campaign whose story's image a ${what} in progress changes, writing no row`, async () => {
        const image = await newImage();
        const slug = `${STAMP}-raced-${change}`;

        const holder = holdImage(image, change);
        let pending!: Promise<request.Response>;
        let queued = false;
        try {
          const pid = await holder.held;
          pending = request(server)
            .post(`${PREFIX}/admin/campaigns`)
            .set(auth())
            .send({ title: `Raced ${STAMP} ${change}`, slug, description: storyShowing(image.url) })
            .then((response) => response);
          queued = await queuedBehind(pid, pending, WAITS_ON_STORY_IMAGE);
        } finally {
          holder.release();
        }
        await holder.done;

        const response = await pending;
        expect(queued).toBe(true);
        expect(response.status).toBe(422);
        expect(problems(response)).toEqual([`description:${code}`]);
        expect(await rows(sql`SELECT id FROM campaigns WHERE slug = ${slug}`)).toEqual([]);
      });

      it(`holds its share lock until it commits, so a real ${what} waits, then answers 409 naming the campaign`, async () => {
        const image = await newImage();
        const campaign = await newCampaign();
        // DELETE is @Sensitive; re-authenticated before the hold, whose count it would join.
        if (change === 'delete') await reauth();

        const hold = holdNextTransaction();
        let library!: Promise<request.Response>;
        let written!: request.Response;
        let queued = false;
        let imageLock = 'not tried';
        try {
          const pending = save(campaign, { description: storyShowing(image.url) });
          const pid = await heldOrFailed(hold.held, pending);

          // Every statement of the save has run and nothing is committed: its
          // share lock on the story's image refuses a delete's first step.
          imageLock = await lockNowait('media', image.id, 'NO KEY UPDATE');
          library =
            change === 'delete'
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
        expect(written.status).toBe(200);
        expect(await storyOf(campaign)).toContain(image.key);

        // The library's scan ran after the save committed, and saw the story.
        expect(refusal.status).toBe(409);
        expect(errorCode(refusal.body as Envelope)).toBe('CONFLICT');
        expect((refusal.body as Envelope).error?.message).toBe(
          change === 'delete' ? MEDIA_IN_USE : MEDIA_SHOWN,
        );
        expect((refusal.body as Envelope).error?.details).toContainEqual({
          code: 'media_in_use',
          message: `A photo in the story of campaign “${campaign.title}”`,
          entityType: 'campaign',
          entityId: campaign.id,
        });
        const [row] = await rows(
          sql`SELECT visibility::text AS visibility, url FROM media WHERE id = ${image.id}::uuid`,
        );
        expect(row).toEqual({ visibility: 'public', url: image.url });
        expect(storage.copiesOf(image.key)).toBe(1);
      });
    }

    it('answers 409 "being changed" after waiting five seconds for a story image, writing nothing', async () => {
      const image = await newImage();
      const campaign = await newCampaign();
      const before = await snapshot(campaign);

      const holder = holdImage(image, 'nothing');
      let pending!: Promise<request.Response>;
      let outcome: request.Response | 'still waiting' = 'still waiting';
      let waited = 0;
      let queued = false;
      try {
        const pid = await holder.held;
        const started = Date.now();
        pending = save(campaign, { description: storyShowing(image.url) });
        queued = await queuedBehind(pid, pending, WAITS_ON_STORY_IMAGE);
        // Twice the bound. A save still waiting then would wait for ever, so
        // the holder lets go regardless and the test says so, not a timeout.
        outcome = await Promise.race([pending, pause(10_000).then(() => 'still waiting' as const)]);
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
      // The wait that ran out was on the image, not on the campaign.
      expect((response.body as Envelope).error?.message).toBe(MEDIA_BUSY);
      expect(waited).toBeGreaterThanOrEqual(4_900);
      expect(await snapshot(campaign)).toBe(before);
    }, 30_000);

    it('locks the story’s images before the campaign row (THE ORDER)', async () => {
      const image = await newImage();
      const campaign = await newCampaign();

      // A colleague's save holds the campaign row, so the save stops there.
      const holder = hold([lockCampaignRow(campaign)]);
      let pending!: Promise<request.Response>;
      let queued = false;
      let imageLock = 'not tried';
      try {
        const pid = await holder.held;
        pending = save(campaign, { description: storyShowing(image.url) });
        queued = await queuedBehind(pid, pending, WAITS_ON_CAMPAIGN);
        // Waiting for the campaign, the save already holds the image's share
        // lock, so a delete's first step cannot take the image now. A save
        // that locked the campaign first would be waiting with the image free.
        imageLock = await lockNowait('media', image.id, 'UPDATE');
      } finally {
        holder.release();
      }
      await holder.done;

      const response = await pending;
      expect(queued).toBe(true);
      expect(imageLock).toBe('55P03');
      expect(response.status).toBe(200);
      expect(await storyOf(campaign)).toContain(image.key);
    });

    it('locks the cover, the gallery and the story’s images in ONE id order', async () => {
      const [first, ...others] = await inIdOrder(
        await newImage(),
        await newImage(),
        await newImage(),
      );
      const [cover, inGallery] = others as [Image, Image];
      const campaign = await newCampaign();

      // The story names the image Postgres sorts FIRST; the cover and the
      // gallery name later ones.
      const holder = holdImage(first!, 'nothing');
      let pending!: Promise<request.Response>;
      let queued = false;
      let coverLock = 'not tried';
      let galleryLock = 'not tried';
      try {
        const pid = await holder.held;
        pending = save(campaign, {
          coverImage: cover.url,
          galleryMediaIds: [inGallery.id],
          description: storyShowing(first!.url),
        });
        queued = await queuedBehind(pid, pending, WAITS_ON_STORY_IMAGE);
        // One statement in id order waits at `first` holding nothing yet. Two
        // statements, the cover and gallery first, would already hold both
        // later images while they wait: out of the one order every writer
        // follows.
        coverLock = await lockNowait('media', cover.id, 'UPDATE');
        galleryLock = await lockNowait('media', inGallery.id, 'UPDATE');
      } finally {
        holder.release();
      }
      await holder.done;

      const response = await pending;
      expect(queued).toBe(true);
      expect(coverLock).toBe('granted');
      expect(galleryLock).toBe('granted');
      expect(response.status).toBe(200);
      expect(await storyOf(campaign)).toContain(first!.key);
    });
  });
});
