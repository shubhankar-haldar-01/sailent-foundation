import { randomBytes, randomUUID } from 'node:crypto';
import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import { sql, type SQL } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { createDatabaseClient, type DatabaseClient } from '@sailent/database';

import { DATABASE } from '../src/modules/database/database.module.js';
import { MEDIA_BUSY } from '../src/modules/media/media-locks.js';
import {
  PREFIX,
  TEST_PASSWORD,
  TEST_USERS,
  createTestApp,
  devTotpCode,
  errorCode,
  type Envelope,
} from './harness.js';

/**
 * A save that adds a library image, and a delete (or make-private) of that
 * image at the same moment (2026-11-28).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * The saves here — a product's image, a programme's cover, a blog post's
 * featured image and the photos inside its body — lock the image rows they
 * name FOR SHARE inside their own transaction, before their own row
 * (`media-locks.ts`). Deleting an image, or making it private, takes FOR
 * UPDATE on its row first. The two take turns, and each order is forced here
 * with a held transaction rather than left to timing:
 *
 *   1. the delete (or make-private) holds the row and changes it; the save
 *      queues behind it, and once the change commits the save is refused with
 *      422 on its field and writes nothing;
 *   2. the save holds its share lock until it commits, so the delete's FOR
 *      UPDATE cannot slip in before the save's use is visible to its scan;
 *   3. a save never waits more than the bound: past five seconds it answers
 *      409 "being changed", not a hang and not a 500.
 *
 * The delete side is played by a test transaction on a connection of its own
 * (not the app's pool, so a waiting save and the holder never compete for
 * the app's five connections), doing what the real delete does to the row.
 *
 * Every record and image here is the suite's own, made and removed by it.
 * ══════════════════════════════════════════════════════════════════════════
 */
const STAMP = randomUUID().slice(0, 8);
const ALT = `Media assignment spec ${STAMP}`;

interface Image {
  id: string;
  key: string;
  url: string;
}

interface Tx {
  execute(query: unknown): Promise<{ rows: Record<string, unknown>[] }>;
}
type Transaction = <T>(run: (tx: Tx) => Promise<T>, config?: unknown) => Promise<T>;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('Media assignments at the same moment as a delete (integration)', () => {
  let app: INestApplication;
  let server: Server;
  let token: string;
  /** A connection pool of the suite's own: the holders and the polling. */
  let side: DatabaseClient;

  const imageIds: string[] = [];
  const postIds: string[] = [];
  let productId: string;
  let programmeId: string;
  let postId: string;

  const auth = () => ({ Authorization: `Bearer ${token}` });

  async function rows(query: ReturnType<typeof sql>) {
    return (await side.db.execute(query)).rows as Record<string, unknown>[];
  }

  /** A public library image, as an upload leaves it: a key in the library's format. */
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
    return { id, key, url };
  }

  /** The two images, the one Postgres sorts first first (`ORDER BY id`). */
  async function inIdOrder(a: Image, b: Image): Promise<[Image, Image]> {
    const [first] = await rows(sql`
      SELECT id FROM media WHERE id IN (${a.id}::uuid, ${b.id}::uuid) ORDER BY id LIMIT 1
    `);
    return String(first!.id) === a.id ? [a, b] : [b, a];
  }

  /** The 422's fields and codes, flattened. */
  function problems(response: request.Response) {
    const details = ((response.body as Envelope).error?.details ?? []) as {
      field?: string;
      code?: string;
    }[];
    return details.map((detail) => `${detail.field}:${detail.code}`);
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

  /**
   * The delete side: a transaction that takes FOR UPDATE on the image row, as
   * the real delete and make-private do first, then (optionally) deletes it or
   * makes it private, and holds until `release()`.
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
   * Holds the app's NEXT transaction open after its last statement and before
   * its commit, until `release()` — the save's, with its share lock taken and
   * its write made. `held` resolves with its backend pid.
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
   * `waitUntilQueuedBehind` (account-security.spec.ts), told whether it saw
   * the wait. TRUE once some backend is waiting on a lock that `pid` holds;
   * FALSE if `pending` settled first, which means the save never queued — a
   * request still waiting cannot settle while the holder holds, so a queued
   * save is always seen. Every caller asserts TRUE: a save that skipped the
   * held row (SKIP LOCKED, or no lock at all) would otherwise pass an order
   * test on its answer alone. The settle exit only stops a hang.
   */
  async function queuedBehind(pid: number, pending: Promise<unknown>): Promise<boolean> {
    let settled = false;
    void pending.then(
      () => (settled = true),
      () => (settled = true),
    );
    const until = Date.now() + 10_000;
    for (;;) {
      const [row] = await rows(sql`
        SELECT count(*)::int AS n FROM pg_stat_activity
         WHERE ${pid}::int = ANY(pg_blocking_pids(pid))
      `);
      if (Number(row!.n) > 0) return true;
      if (settled) return false;
      if (Date.now() > until) throw new Error(`Nothing queued behind backend ${pid}.`);
      await pause(20);
    }
  }

  /** Can another transaction take this lock on the image row right now? */
  async function lockNowait(image: Image, strength: 'UPDATE' | 'NO KEY UPDATE') {
    const statement =
      strength === 'UPDATE'
        ? sql`SELECT id FROM media WHERE id = ${image.id}::uuid FOR UPDATE NOWAIT`
        : sql`SELECT id FROM media WHERE id = ${image.id}::uuid FOR NO KEY UPDATE NOWAIT`;
    try {
      await side.db.execute(statement);
      return 'granted';
    } catch (error) {
      return (error as { code?: string }).code ?? 'error';
    }
  }

  // -------------------------------------------------------------------------
  // The four saves that add an image
  // -------------------------------------------------------------------------

  interface Assignment {
    name: string;
    field: string;
    /** The codes of the 422 when the image is gone, and when it went private. */
    refused: { delete: string; private: string };
    reset(): Promise<void>;
    save(image: Image): Promise<request.Response>;
    /** The record's row, whole, to show a refused save wrote nothing. */
    snapshot(): Promise<string>;
    /** Does the record now name the image? */
    names(image: Image): Promise<boolean>;
    /** FOR UPDATE on the record's own row, for a holder (THE ORDER test). */
    lockRow(): SQL;
  }

  const assignments: Assignment[] = [
    {
      name: 'a product image',
      field: 'image',
      refused: { delete: 'not_in_library', private: 'not_in_library' },
      reset: async () => {
        await side.db.execute(sql`UPDATE products SET image = NULL WHERE id = ${productId}::uuid`);
      },
      save: (image) =>
        request(server)
          .patch(`${PREFIX}/admin/products/${productId}`)
          .set(auth())
          .send({ image: image.url })
          .then((response) => response),
      snapshot: async () =>
        String(
          (
            await rows(
              sql`SELECT to_jsonb(p)::text AS row FROM products p WHERE id = ${productId}::uuid`,
            )
          )[0]!.row,
        ),
      names: async (image) =>
        (await rows(sql`SELECT image FROM products WHERE id = ${productId}::uuid`))[0]!.image ===
        image.url,
      lockRow: () => sql`SELECT id FROM products WHERE id = ${productId}::uuid FOR UPDATE`,
    },
    {
      name: 'a programme cover',
      field: 'coverImage',
      refused: { delete: 'not_in_library', private: 'not_in_library' },
      reset: async () => {
        await side.db.execute(
          sql`UPDATE programs SET cover_image = NULL WHERE id = ${programmeId}::uuid`,
        );
      },
      save: (image) =>
        request(server)
          .patch(`${PREFIX}/admin/programs/${programmeId}`)
          .set(auth())
          .send({ coverImage: image.url })
          .then((response) => response),
      snapshot: async () =>
        String(
          (
            await rows(
              sql`SELECT to_jsonb(p)::text AS row FROM programs p WHERE id = ${programmeId}::uuid`,
            )
          )[0]!.row,
        ),
      names: async (image) =>
        (await rows(sql`SELECT cover_image FROM programs WHERE id = ${programmeId}::uuid`))[0]!
          .cover_image === image.url,
      lockRow: () => sql`SELECT id FROM programs WHERE id = ${programmeId}::uuid FOR UPDATE`,
    },
    {
      name: 'a blog featured image',
      field: 'featuredMediaId',
      refused: { delete: 'NOT_FOUND', private: 'NOT_PUBLIC' },
      reset: async () => {
        await side.db.execute(
          sql`UPDATE blog_posts SET featured_media_id = NULL WHERE id = ${postId}::uuid`,
        );
      },
      save: (image) =>
        request(server)
          .patch(`${PREFIX}/admin/blog/${postId}`)
          .set(auth())
          .send({ featuredMediaId: image.id })
          .then((response) => response),
      snapshot: async () =>
        String(
          (
            await rows(
              sql`SELECT to_jsonb(b)::text AS row FROM blog_posts b WHERE id = ${postId}::uuid`,
            )
          )[0]!.row,
        ),
      names: async (image) =>
        (
          await rows(
            sql`SELECT featured_media_id::text AS id FROM blog_posts WHERE id = ${postId}::uuid`,
          )
        )[0]!.id === image.id,
      lockRow: () => sql`SELECT id FROM blog_posts WHERE id = ${postId}::uuid FOR UPDATE`,
    },
    {
      name: 'a photo inside a blog article',
      field: 'content',
      refused: { delete: 'media_missing', private: 'media_private' },
      reset: async () => {
        await side.db.execute(
          sql`UPDATE blog_posts SET content = 'A body with no photograph.' WHERE id = ${postId}::uuid`,
        );
      },
      save: (image) =>
        request(server)
          .patch(`${PREFIX}/admin/blog/${postId}`)
          .set(auth())
          .send({ content: `A body.\n\n![A photograph](${image.url})\n\nMore text.` })
          .then((response) => response),
      snapshot: async () =>
        String(
          (
            await rows(
              sql`SELECT to_jsonb(b)::text AS row FROM blog_posts b WHERE id = ${postId}::uuid`,
            )
          )[0]!.row,
        ),
      names: async (image) =>
        String(
          (await rows(sql`SELECT content FROM blog_posts WHERE id = ${postId}::uuid`))[0]!
            .content ?? '',
        ).includes(image.key),
      lockRow: () => sql`SELECT id FROM blog_posts WHERE id = ${postId}::uuid FOR UPDATE`,
    },
  ];

  beforeAll(async () => {
    app = await createTestApp();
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

    const product = await request(server)
      .post(`${PREFIX}/admin/products`)
      .set(auth())
      .send({
        name: `Massign kit ${STAMP}`,
        slug: `massign-${STAMP}-kit`,
        description: 'Made by the media-assignments suite.',
        defaultPrice: 50_000,
      })
      .expect(201);
    productId = (product.body as Envelope<{ id: string }>).data!.id;

    const programme = await request(server)
      .post(`${PREFIX}/admin/programs`)
      .set(auth())
      .send({ title: `Massign programme ${STAMP}`, slug: `massign-${STAMP}-programme` })
      .expect(201);
    programmeId = (programme.body as Envelope<{ id: string }>).data!.id;

    const post = await request(server)
      .post(`${PREFIX}/admin/blog`)
      .set(auth())
      .send({
        title: `Massign post ${STAMP}`,
        excerpt: 'A summary.',
        content: 'A body with no photograph.',
      })
      .expect(201);
    postId = (post.body as Envelope<{ id: string }>).data!.id;
    postIds.push(postId);
  }, 60_000);

  afterAll(async () => {
    // Records first: an image a record still names is one the library keeps.
    for (const id of postIds) {
      await side?.db.execute(sql`DELETE FROM blog_post_tags WHERE post_id = ${id}::uuid`);
      await side?.db.execute(sql`DELETE FROM slug_history WHERE entity_id = ${id}::uuid`);
      await side?.db.execute(sql`DELETE FROM blog_posts WHERE id = ${id}::uuid`);
    }
    await side?.db.execute(sql`DELETE FROM blog_posts WHERE title LIKE ${`Massign % ${STAMP}%`}`);
    await side?.db.execute(sql`DELETE FROM products WHERE slug LIKE ${`massign-${STAMP}-%`}`);
    await side?.db.execute(sql`DELETE FROM programs WHERE slug LIKE ${`massign-${STAMP}-%`}`);
    await side?.db.execute(sql`DELETE FROM slug_history WHERE slug LIKE ${`massign-${STAMP}-%`}`);
    for (const id of imageIds) {
      await side?.db.execute(sql`DELETE FROM media WHERE id = ${id}::uuid`);
    }
    await side?.db.execute(sql`DELETE FROM media WHERE alt_text = ${ALT}`);
    await side?.close();
    await app?.close();
  });

  // =========================================================================
  for (const assignment of assignments) {
    describe(assignment.name, () => {
      for (const change of ['delete', 'private'] as const) {
        it(`waits for a ${change === 'delete' ? 'delete' : 'make-private'} in progress, then is refused and writes nothing`, async () => {
          const image = await newImage();
          await assignment.reset();
          const before = await assignment.snapshot();

          const holder = holdImage(image, change);
          let pending!: Promise<request.Response>;
          let queued = false;
          try {
            const pid = await holder.held;
            pending = assignment.save(image);
            queued = await queuedBehind(pid, pending);
          } finally {
            holder.release();
          }
          await holder.done;

          const response = await pending;
          // It really waited behind the change, rather than skipping the row.
          expect(queued).toBe(true);
          expect(response.status).toBe(422);
          expect(problems(response)).toContain(`${assignment.field}:${assignment.refused[change]}`);
          expect(await assignment.names(image)).toBe(false);
          expect(await assignment.snapshot()).toBe(before);
        });
      }

      it('holds its share lock on the image until it commits', async () => {
        const image = await newImage();
        await assignment.reset();

        const hold = holdNextTransaction();
        try {
          const pending = assignment.save(image);
          await hold.held;

          // Every statement has run and nothing is committed: a delete's (or a
          // make-private's) first step cannot take the row now.
          expect(await lockNowait(image, 'UPDATE')).toBe('55P03');
          // FOR NO KEY UPDATE conflicts with FOR SHARE but not with the FOR KEY
          // SHARE a foreign-key check takes: refused, so the share lock is ours.
          expect(await lockNowait(image, 'NO KEY UPDATE')).toBe('55P03');

          hold.release();
          expect((await pending).status).toBe(200);
        } finally {
          hold.release();
          hold.restore();
        }

        expect(await assignment.names(image)).toBe(true);
        // Committed: the row is free again.
        expect(await lockNowait(image, 'UPDATE')).toBe('granted');
        await assignment.reset();
      });

      it('answers 409 "being changed" after waiting the bound, not a hang or a 500', async () => {
        const image = await newImage();
        await assignment.reset();
        const before = await assignment.snapshot();

        const holder = holdImage(image, 'nothing');
        let pending!: Promise<request.Response>;
        let outcome: request.Response | 'still waiting' = 'still waiting';
        let waited = 0;
        let queued = false;
        try {
          const pid = await holder.held;
          const started = Date.now();
          pending = assignment.save(image);
          queued = await queuedBehind(pid, pending);
          // Twice the bound. A save still waiting then would wait for ever, so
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
        expect(await assignment.snapshot()).toBe(before);
      }, 30_000);

      it('locks the image before its own row (THE ORDER)', async () => {
        const image = await newImage();
        await assignment.reset();

        // Something else holds the record's own row, so the save stops there.
        const holder = hold([assignment.lockRow()]);
        let pending!: Promise<request.Response>;
        let queued = false;
        let imageLock = 'not tried';
        try {
          const pid = await holder.held;
          pending = assignment.save(image);
          queued = await queuedBehind(pid, pending);
          // Waiting for its own row, the save already holds the image's share
          // lock, so a delete's first step cannot take the image now. A save
          // that locked its row first would be waiting with the image free.
          imageLock = await lockNowait(image, 'UPDATE');
        } finally {
          holder.release();
        }
        await holder.done;

        const response = await pending;
        expect(queued).toBe(true);
        expect(imageLock).toBe('55P03');
        expect(response.status).toBe(200);
        expect(await assignment.names(image)).toBe(true);
        await assignment.reset();
      });
    });
  }

  // =========================================================================
  describe('"unchanged" and "already held" are judged from the locked row', () => {
    /*
      The three-request gap (challenge problem 6). The save read its record
      before its transaction. Meanwhile another save took the image off the
      record and committed, and a delete then removed the image: it had no use
      left, so the delete was right. A save that judged "unchanged" or "already
      held" from its early read would write the deleted image back. Both later
      steps run in one held transaction here, so the order is fixed.
    */
    it('a product image the product no longer holds is refused, not written back', async () => {
      const gone = await newImage();
      const replacement = await newImage();
      await side.db.execute(
        sql`UPDATE products SET image = ${gone.url} WHERE id = ${productId}::uuid`,
      );
      const [prior] = await rows(
        sql`SELECT description FROM products WHERE id = ${productId}::uuid`,
      );

      const holder = hold([
        sql`UPDATE products SET image = ${replacement.url} WHERE id = ${productId}::uuid`,
        lockImageRow(gone),
        sql`DELETE FROM media WHERE id = ${gone.id}::uuid`,
      ]);
      let pending!: Promise<request.Response>;
      let queued = false;
      try {
        const pid = await holder.held;
        // The editor's form still shows the old image and sends it back unchanged.
        pending = request(server)
          .patch(`${PREFIX}/admin/products/${productId}`)
          .set(auth())
          .send({ description: 'Edited while its image was replaced.', image: gone.url })
          .then((response) => response);
        queued = await queuedBehind(pid, pending);
      } finally {
        holder.release();
      }
      await holder.done;

      const response = await pending;
      expect(queued).toBe(true);
      expect(response.status).toBe(422);
      expect(problems(response)).toEqual(['image:not_in_library']);
      const [after] = await rows(
        sql`SELECT image, description FROM products WHERE id = ${productId}::uuid`,
      );
      expect(after!.image).toBe(replacement.url);
      expect(after!.description).toBe(prior!.description);
      await side.db.execute(sql`UPDATE products SET image = NULL WHERE id = ${productId}::uuid`);
    });

    it('a photo the article no longer holds is refused, not written back', async () => {
      const gone = await newImage();
      const held = `A body.\n\n![A photograph](${gone.url})`;
      await side.db.execute(
        sql`UPDATE blog_posts SET content = ${held} WHERE id = ${postId}::uuid`,
      );

      const holder = hold([
        sql`UPDATE blog_posts SET content = 'A body with no photograph.' WHERE id = ${postId}::uuid`,
        lockImageRow(gone),
        sql`DELETE FROM media WHERE id = ${gone.id}::uuid`,
      ]);
      let pending!: Promise<request.Response>;
      let queued = false;
      try {
        const pid = await holder.held;
        // The editor's form still shows the photo; only other text changed.
        pending = request(server)
          .patch(`${PREFIX}/admin/blog/${postId}`)
          .set(auth())
          .send({ content: `${held}\n\nAn edited closing line.` })
          .then((response) => response);
        queued = await queuedBehind(pid, pending);
      } finally {
        holder.release();
      }
      await holder.done;

      const response = await pending;
      expect(queued).toBe(true);
      expect(response.status).toBe(422);
      expect(problems(response)).toEqual(['content:media_missing']);
      const [after] = await rows(sql`SELECT content FROM blog_posts WHERE id = ${postId}::uuid`);
      expect(after!.content).toBe('A body with no photograph.');
    });
  });

  // =========================================================================
  describe('creating a record with an image deleted or made private at that moment', () => {
    const creates = [
      {
        name: 'a product',
        field: 'image',
        send: (image: Image, n: string) =>
          request(server)
            .post(`${PREFIX}/admin/products`)
            .set(auth())
            .send({
              name: `Massign refused ${STAMP} ${n}`,
              slug: `massign-${STAMP}-refused-${n}`,
              description: 'x',
              defaultPrice: 50_000,
              image: image.url,
            })
            .then((response) => response),
        written: async (n: string) =>
          (await rows(sql`SELECT id FROM products WHERE slug = ${`massign-${STAMP}-refused-${n}`}`))
            .length,
      },
      {
        name: 'a programme',
        field: 'coverImage',
        send: (image: Image, n: string) =>
          request(server)
            .post(`${PREFIX}/admin/programs`)
            .set(auth())
            .send({
              title: `Massign refused ${STAMP} ${n}`,
              slug: `massign-${STAMP}-refused-${n}`,
              coverImage: image.url,
            })
            .then((response) => response),
        written: async (n: string) =>
          (await rows(sql`SELECT id FROM programs WHERE slug = ${`massign-${STAMP}-refused-${n}`}`))
            .length,
      },
      {
        name: 'a blog post',
        field: 'featuredMediaId',
        send: (image: Image, n: string) =>
          request(server)
            .post(`${PREFIX}/admin/blog`)
            .set(auth())
            .send({
              title: `Massign refused ${STAMP} ${n}`,
              excerpt: 'A summary.',
              content: `![A photograph](${image.url})`,
              featuredMediaId: image.id,
            })
            .then((response) => response),
        written: async (n: string) =>
          (
            await rows(
              sql`SELECT id FROM blog_posts WHERE title = ${`Massign refused ${STAMP} ${n}`}`,
            )
          ).length,
      },
    ];

    for (const create of creates) {
      for (const change of ['delete', 'private'] as const) {
        it(`refuses ${create.name} whose image is ${change === 'delete' ? 'deleted' : 'made private'} meanwhile, and writes no row`, async () => {
          const image = await newImage();
          const n = randomUUID().slice(0, 6);

          const holder = holdImage(image, change);
          let pending!: Promise<request.Response>;
          let queued = false;
          try {
            const pid = await holder.held;
            pending = create.send(image, n);
            queued = await queuedBehind(pid, pending);
          } finally {
            holder.release();
          }
          await holder.done;

          const response = await pending;
          expect(queued).toBe(true);
          expect(response.status).toBe(422);
          expect(problems(response).map((problem) => problem.split(':')[0])).toContain(
            create.field,
          );
          expect(await create.written(n)).toBe(0);
        });
      }
    }
  });

  // =========================================================================
  describe('the photos inside an article', () => {
    const patchBody = (content: string) =>
      request(server)
        .patch(`${PREFIX}/admin/blog/${postId}`)
        .set(auth())
        .send({ content })
        .then((response) => response);
    const setBody = (content: string) =>
      side.db.execute(sql`UPDATE blog_posts SET content = ${content} WHERE id = ${postId}::uuid`);
    const goneKey = () => `media/2026/11/${randomBytes(16).toString('hex')}.webp`;

    it('refuses to add a private library image, on `content`', async () => {
      const image = await newImage('private');
      await setBody('A body with no photograph.');

      const response = await patchBody(`Look: ![A photograph](${image.url})`);
      expect(response.status).toBe(422);
      expect(problems(response)).toEqual(['content:media_private']);
    });

    it('refuses to add the address of a library upload that is gone, however it is written', async () => {
      await setBody('A body with no photograph.');
      for (const address of [
        (key: string) => `![A photograph](https://media.example.test/${key})`,
        (key: string) => `![A photograph](https://old-host.example.test/${key}?v=2)`,
        (key: string) => `![A photograph](/uploads/${key} "A title")`,
        (key: string) => `It is at https://media.example.test/${key}.`,
        (key: string) => `<img src="https://media.example.test/${key}">`,
      ]) {
        const response = await patchBody(`A body.\n\n${address(goneKey())}`);
        expect(response.status, address('…')).toBe(422);
        expect(problems(response)).toEqual(['content:media_missing']);
      }
    });

    it('refuses it on a new post too, before any row is written', async () => {
      const title = `Massign refused ${STAMP} body`;
      const response = await request(server)
        .post(`${PREFIX}/admin/blog`)
        .set(auth())
        .send({
          title,
          excerpt: 'A summary.',
          content: `![A photograph](https://media.example.test/${goneKey()})`,
        });
      expect(response.status).toBe(422);
      expect(problems(response)).toEqual(['content:media_missing']);
      expect(await rows(sql`SELECT id FROM blog_posts WHERE title = ${title}`)).toHaveLength(0);
    });

    it('accepts outside images, and tokens that only contain something library-shaped', async () => {
      const hex = randomBytes(16).toString('hex');
      const response = await patchBody(
        [
          '![Outside](https://images.example.org/photo.jpg)',
          // An outside site's own dated media folder: not a library key (32 hex).
          '![Their media folder](https://example.org/media/2024/05/fundraiser2024.jpg)',
          `![Longer name](https://cdn.example.org/media/2026/11/${hex}.webpx)`,
          `![Longer path](https://cdn.example.org/x-media/2026/11/${hex}.webp)`,
          `![Backup](https://cdn.example.org/media/2026/11/${hex}.webp.bak)`,
        ].join('\n\n'),
      );
      expect(response.status).toBe(200);
    });

    it('locks the featured image and the photos in the body in one id order', async () => {
      const [first, later] = await inIdOrder(await newImage(), await newImage());
      await setBody('A body with no photograph.');

      // The featured image is the LATER one in id order; the body names the first.
      const holder = holdImage(first, 'nothing');
      let pending!: Promise<request.Response>;
      let queued = false;
      let laterLock = 'not tried';
      try {
        const pid = await holder.held;
        pending = request(server)
          .patch(`${PREFIX}/admin/blog/${postId}`)
          .set(auth())
          .send({ featuredMediaId: later.id, content: `![A photograph](${first.url})` })
          .then((response) => response);
        queued = await queuedBehind(pid, pending);
        // One statement in id order waits at `first` holding nothing yet. Two
        // statements, featured first, would already hold `later` while they
        // wait: out of the one order every writer follows.
        laterLock = await lockNowait(later, 'UPDATE');
      } finally {
        holder.release();
      }
      await holder.done;

      const response = await pending;
      expect(queued).toBe(true);
      expect(laterLock).toBe('granted');
      expect(response.status).toBe(200);
      await side.db.execute(sql`
        UPDATE blog_posts SET featured_media_id = NULL, content = 'A body with no photograph.'
         WHERE id = ${postId}::uuid
      `);
    });

    it('accepts a public library image it names', async () => {
      const image = await newImage();
      const response = await patchBody(`![A photograph](${image.url})`);
      expect(response.status).toBe(200);
      await setBody('A body with no photograph.');
    });

    it('keeps a private image and a gone address the article already held', async () => {
      const image = await newImage('private');
      const gone = goneKey();
      const held = `![Private](https://media.example.test/${image.key})\n\n![Gone](https://media.example.test/${gone})`;
      await setBody(held);

      // Editing other text never fails over an image the body already held.
      const response = await patchBody(`An edited opening.\n\n${held}`);
      expect(response.status).toBe(200);

      // But it is still the only one: adding another gone address is refused.
      const another = await patchBody(
        `${held}\n\n![Another](https://media.example.test/${goneKey()})`,
      );
      expect(another.status).toBe(422);
      expect(problems(another)).toEqual(['content:media_missing']);
      await setBody('A body with no photograph.');
    });
  });
});
