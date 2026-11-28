import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import { Logger, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import { sql, type SQL } from 'drizzle-orm';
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
  fakeStorage,
  type Envelope,
} from './harness.js';

/**
 * A LIBRARY IMAGE IN USE CANNOT BE DELETED OR MADE PRIVATE (2026-11-28).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * Every place an image can be used is exercised on records THIS SUITE
 * creates (suites run in parallel against the development database, so no
 * test may lean on a seeded row), and every use is set with SQL: the save
 * side has its own tests, and what is under test here is the delete's and
 * make-private's view of the database.
 *
 * Races whose order decides the outcome are FORCED, not hoped for: a holder
 * transaction on its own connection (not the app's pool of five) keeps the
 * image row locked while the request under test queues behind it, then
 * commits — so the outcome is the same on every run.
 * ══════════════════════════════════════════════════════════════════════════
 */

/** A real 1×1 PNG. */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

const TAG = randomUUID().slice(0, 8);

type RecordName =
  'campaign' | 'program' | 'product' | 'blog' | 'event' | 'story' | 'team' | 'impact';

interface SuiteRecord {
  id: string;
  title: string;
  status: string;
}

interface Uploaded {
  id: string;
  storageKey: string;
  url: string;
}

interface Detail {
  code: string;
  field?: string;
  message?: string;
  entityType?: string;
  entityId?: string;
}

interface Tx {
  execute(query: SQL): Promise<{ rows: Record<string, unknown>[] }>;
}

describe('Media in use (integration)', () => {
  let app: INestApplication;
  let server: Server;
  let staff: string;
  let storage: ReturnType<typeof fakeStorage>;
  /** A separate connection for holders and pollers, off the app's pool. */
  let side: DatabaseClient;

  const records = {} as Record<RecordName, SuiteRecord>;
  /** Soft-deleted records, which must NOT count as uses. */
  const deleted = {} as Record<
    'campaign' | 'program' | 'product' | 'blog' | 'event' | 'story' | 'team',
    string
  >;
  const uploaded: string[] = [];

  const db = () =>
    app.get<{ db: { execute(q: SQL): Promise<{ rows?: Record<string, unknown>[] }> } }>(DATABASE)
      .db;
  const auth = () => ({ Authorization: `Bearer ${staff}` });

  async function reauth() {
    await request(server)
      .post(`${PREFIX}/auth/reauth`)
      .set(auth())
      .send({ password: TEST_PASSWORD, totpCode: devTotpCode() })
      .expect(200);
  }

  async function upload(visibility: 'public' | 'private' = 'public'): Promise<Uploaded> {
    const response = await request(server)
      .post(`${PREFIX}/admin/media`)
      .set(auth())
      .field('altText', `A media-usage test image ${TAG}`)
      .field('visibility', visibility)
      .attach('file', PNG, { filename: 'photo.png', contentType: 'image/png' })
      .expect(201);
    const data = (response.body as Envelope<Uploaded & { signedUrl?: string }>).data!;
    uploaded.push(data.id);
    return { id: data.id, storageKey: data.storageKey, url: data.url ?? data.signedUrl! };
  }

  const remove = (id: string) =>
    request(server)
      .delete(`${PREFIX}/admin/media/${id}`)
      .set(auth())
      .then((response) => response);
  const patch = (id: string, body: Record<string, unknown>) =>
    request(server)
      .patch(`${PREFIX}/admin/media/${id}`)
      .set(auth())
      .send(body)
      .then((response) => response);

  async function detail(id: string) {
    const response = await request(server)
      .get(`${PREFIX}/admin/media/${id}`)
      .set(auth())
      .expect(200);
    return (
      response.body as Envelope<{
        references: { kind: string; count: number }[];
        usages: Record<string, unknown>[];
      }>
    ).data!;
  }

  async function mediaRow(id: string) {
    const result = await db().execute(
      sql`SELECT visibility::text AS visibility, url FROM media WHERE id = ${id}::uuid`,
    );
    return result.rows?.[0] as { visibility: string; url: string | null } | undefined;
  }

  const details = (body: unknown) => ((body as Envelope).error?.details ?? []) as Detail[];

  // -------------------------------------------------------------------------
  beforeAll(async () => {
    storage = fakeStorage();
    app = await createTestApp({ storage });
    // Several requests at once need ONE listening socket (events.spec.ts).
    server = app.getHttpServer() as Server;
    if (!server.listening) await new Promise<void>((resolve) => server.listen(0, resolve));

    side = createDatabaseClient({ connectionString: process.env.DATABASE_URL!, maxConnections: 4 });

    const login = await request(server)
      .post(`${PREFIX}/auth/staff/login`)
      .send({ email: TEST_USERS.superAdmin, password: TEST_PASSWORD });
    staff = (login.body as Envelope<{ accessToken: string }>).data!.accessToken;

    const one = async (query: SQL) =>
      (await db().execute(query)).rows![0] as { id: string; title: string; status: string };
    const slug = (name: string) => `media-usage-${name}-${TAG}`;

    records.campaign = await one(sql`
      INSERT INTO campaigns (title, slug, fundraising_goal)
      VALUES (${`Osprey campaign ${TAG}`}, ${slug('campaign')}, 100000)
      RETURNING id, title, status::text AS status`);
    records.program = await one(sql`
      INSERT INTO programs (title, slug) VALUES (${`Heron programme ${TAG}`}, ${slug('program')})
      RETURNING id, title, status::text AS status`);
    records.product = await one(sql`
      INSERT INTO products (name, slug, description, default_price)
      VALUES (${`Lantern kit ${TAG}`}, ${slug('product')}, 'x', 5000)
      RETURNING id, name AS title, status::text AS status`);
    records.blog = await one(sql`
      INSERT INTO blog_posts (title, slug) VALUES (${`Monsoon notes ${TAG}`}, ${slug('blog')})
      RETURNING id, title, status::text AS status`);
    records.event = await one(sql`
      INSERT INTO events (title, slug, start_date)
      VALUES (${`River walk ${TAG}`}, ${slug('event')}, now() + interval '30 days')
      RETURNING id, title, status::text AS status`);
    records.story = await one(sql`
      INSERT INTO success_stories (title, slug) VALUES (${`Second spring ${TAG}`}, ${slug('story')})
      RETURNING id, title, status::text AS status`);
    records.team = await one(sql`
      INSERT INTO team_members (name, slug, designation)
      VALUES (${`Wren Talwar ${TAG}`}, ${slug('team')}, 'Volunteer lead')
      RETURNING id, name AS title, status::text AS status`);
    // An impact update needs a parent (impact_updates_has_parent).
    records.impact = await one(sql`
      INSERT INTO impact_updates (title, slug, description, impact_date, campaign_id)
      VALUES (${`Wells restored ${TAG}`}, ${slug('impact')}, 'x', current_date,
              ${records.campaign.id}::uuid)
      RETURNING id, title, status::text AS status`);

    const gone = async (query: SQL) => String((await db().execute(query)).rows![0]!.id);
    deleted.campaign = await gone(sql`
      INSERT INTO campaigns (title, slug, fundraising_goal, deleted_at)
      VALUES (${`Gone campaign ${TAG}`}, ${slug('gone-campaign')}, 100000, now()) RETURNING id`);
    deleted.program = await gone(sql`
      INSERT INTO programs (title, slug, status, deleted_at)
      VALUES (${`Gone programme ${TAG}`}, ${slug('gone-program')}, 'archived', now()) RETURNING id`);
    deleted.product = await gone(sql`
      INSERT INTO products (name, slug, description, default_price, deleted_at)
      VALUES (${`Gone kit ${TAG}`}, ${slug('gone-product')}, 'x', 5000, now()) RETURNING id`);
    deleted.blog = await gone(sql`
      INSERT INTO blog_posts (title, slug, deleted_at)
      VALUES (${`Gone post ${TAG}`}, ${slug('gone-blog')}, now()) RETURNING id`);
    deleted.event = await gone(sql`
      INSERT INTO events (title, slug, start_date, deleted_at)
      VALUES (${`Gone event ${TAG}`}, ${slug('gone-event')}, now(), now()) RETURNING id`);
    deleted.story = await gone(sql`
      INSERT INTO success_stories (title, slug, deleted_at)
      VALUES (${`Gone story ${TAG}`}, ${slug('gone-story')}, now()) RETURNING id`);
    deleted.team = await gone(sql`
      INSERT INTO team_members (name, slug, designation, deleted_at)
      VALUES (${`Gone member ${TAG}`}, ${slug('gone-team')}, 'x', now()) RETURNING id`);
  }, 60_000);

  afterAll(async () => {
    if (app) {
      // Impact updates before their parent campaign (its SET NULL would break
      // impact_updates_has_parent); then campaigns, whose gallery rows go
      // with them (ON DELETE CASCADE).
      await db().execute(sql`DELETE FROM impact_updates WHERE slug LIKE ${`media-usage-%-${TAG}`}`);
      await db().execute(sql`DELETE FROM campaigns WHERE slug LIKE ${`media-usage-%-${TAG}`}`);
      for (const table of [
        'programs',
        'products',
        'blog_posts',
        'events',
        'success_stories',
        'team_members',
      ]) {
        await db().execute(
          sql`DELETE FROM ${sql.identifier(table)} WHERE slug LIKE ${`media-usage-%-${TAG}`}`,
        );
      }
      for (const id of uploaded) {
        await db().execute(sql`DELETE FROM campaign_gallery WHERE media_id = ${id}::uuid`);
        await db().execute(sql`DELETE FROM media WHERE id = ${id}::uuid`);
      }
    }
    await side?.close();
    await app?.close();
  }, 60_000);

  // =========================================================================
  describe('every place an image can be used', () => {
    interface Place {
      label: string;
      kind: string;
      record: RecordName;
      entityType: string;
      sentence: (title: string) => string;
      set: (image: Uploaded, id: string) => SQL;
      clear: (image: Uploaded, id: string) => SQL;
    }

    const json = (image: Uploaded, extra: string) =>
      sql`jsonb_build_array(jsonb_build_object('url', ${image.url}::text, 'alt', ${extra}::text))`;

    const PLACES: Place[] = [
      {
        label: 'a campaign cover',
        kind: 'campaign cover',
        record: 'campaign',
        entityType: 'campaign',
        sentence: (t) => `The cover of campaign “${t}”`,
        set: (i, id) => sql`UPDATE campaigns SET cover_image = ${i.url} WHERE id = ${id}::uuid`,
        clear: (_, id) => sql`UPDATE campaigns SET cover_image = NULL WHERE id = ${id}::uuid`,
      },
      {
        label: 'in a campaign gallery',
        kind: 'campaign gallery',
        record: 'campaign',
        entityType: 'campaign',
        sentence: (t) => `A photo in the gallery of campaign “${t}”`,
        set: (i, id) => sql`
          INSERT INTO campaign_gallery (campaign_id, media_id, display_order)
          VALUES (${id}::uuid, ${i.id}::uuid, 1)`,
        clear: (i, id) => sql`
          DELETE FROM campaign_gallery WHERE campaign_id = ${id}::uuid AND media_id = ${i.id}::uuid`,
      },
      {
        // The story is Markdown from the blog's editor (2026-11-28).
        label: 'inside a campaign story',
        kind: 'campaign story image',
        record: 'campaign',
        entityType: 'campaign',
        sentence: (t) => `A photo in the story of campaign “${t}”`,
        set: (i, id) => sql`
          UPDATE campaigns
             SET description = ${`## The need\n\nBefore.\n\n![A test image](${i.url})\n\nAfter.`}
           WHERE id = ${id}::uuid`,
        clear: (_, id) => sql`UPDATE campaigns SET description = NULL WHERE id = ${id}::uuid`,
      },
      {
        label: 'a programme cover',
        kind: 'programme cover',
        record: 'program',
        entityType: 'program',
        sentence: (t) => `The cover of programme “${t}”`,
        set: (i, id) => sql`UPDATE programs SET cover_image = ${i.url} WHERE id = ${id}::uuid`,
        clear: (_, id) => sql`UPDATE programs SET cover_image = NULL WHERE id = ${id}::uuid`,
      },
      {
        label: 'a product image',
        kind: 'product image',
        record: 'product',
        entityType: 'product',
        sentence: (t) => `The image of product “${t}”`,
        set: (i, id) => sql`UPDATE products SET image = ${i.url} WHERE id = ${id}::uuid`,
        clear: (_, id) => sql`UPDATE products SET image = NULL WHERE id = ${id}::uuid`,
      },
      {
        label: 'a blog featured image',
        kind: 'blog featured image',
        record: 'blog',
        entityType: 'blog',
        sentence: (t) => `The featured image of blog post “${t}”`,
        set: (i, id) =>
          sql`UPDATE blog_posts SET featured_media_id = ${i.id}::uuid WHERE id = ${id}::uuid`,
        clear: (_, id) =>
          sql`UPDATE blog_posts SET featured_media_id = NULL WHERE id = ${id}::uuid`,
      },
      {
        label: 'inside a blog article',
        kind: 'blog article image',
        record: 'blog',
        entityType: 'blog',
        sentence: (t) => `An image in blog post “${t}”`,
        set: (i, id) => sql`
          UPDATE blog_posts SET content = ${`Before.\n\n![A test image](${i.url})\n\nAfter.`}
           WHERE id = ${id}::uuid`,
        clear: (_, id) => sql`UPDATE blog_posts SET content = NULL WHERE id = ${id}::uuid`,
      },
      {
        label: 'an event cover',
        kind: 'event cover',
        record: 'event',
        entityType: 'event',
        sentence: (t) => `The cover of event “${t}”`,
        set: (i, id) => sql`UPDATE events SET cover_image = ${i.url} WHERE id = ${id}::uuid`,
        clear: (_, id) => sql`UPDATE events SET cover_image = NULL WHERE id = ${id}::uuid`,
      },
      {
        label: 'in an event gallery',
        kind: 'event gallery',
        record: 'event',
        entityType: 'event',
        sentence: (t) => `A photo in the gallery of event “${t}”`,
        set: (i, id) =>
          sql`UPDATE events SET gallery = ${json(i, 'A photo')} WHERE id = ${id}::uuid`,
        clear: (_, id) => sql`UPDATE events SET gallery = NULL WHERE id = ${id}::uuid`,
      },
      {
        label: 'a story cover',
        kind: 'story cover',
        record: 'story',
        entityType: 'story',
        sentence: (t) => `The cover of story “${t}”`,
        set: (i, id) =>
          sql`UPDATE success_stories SET cover_image = ${i.url} WHERE id = ${id}::uuid`,
        clear: (_, id) => sql`UPDATE success_stories SET cover_image = NULL WHERE id = ${id}::uuid`,
      },
      {
        label: 'in a story gallery',
        kind: 'story gallery',
        record: 'story',
        entityType: 'story',
        sentence: (t) => `A photo in the gallery of story “${t}”`,
        set: (i, id) =>
          sql`UPDATE success_stories SET gallery = ${json(i, 'A photo')} WHERE id = ${id}::uuid`,
        clear: (_, id) => sql`UPDATE success_stories SET gallery = NULL WHERE id = ${id}::uuid`,
      },
      {
        label: 'a team photo',
        kind: 'team photo',
        record: 'team',
        entityType: 'team_member',
        sentence: (t) => `The photo of team member “${t}”`,
        set: (i, id) => sql`UPDATE team_members SET photo_url = ${i.url} WHERE id = ${id}::uuid`,
        clear: (_, id) => sql`UPDATE team_members SET photo_url = NULL WHERE id = ${id}::uuid`,
      },
      {
        label: 'an impact cover',
        kind: 'impact cover',
        record: 'impact',
        entityType: 'impact_update',
        sentence: (t) => `The cover of impact update “${t}”`,
        set: (i, id) =>
          sql`UPDATE impact_updates SET cover_image = ${i.url} WHERE id = ${id}::uuid`,
        clear: (_, id) => sql`UPDATE impact_updates SET cover_image = NULL WHERE id = ${id}::uuid`,
      },
      ...(['images', 'videos', 'documents'] as const).map((column): Place => ({
        label: `in an impact update's ${column}`,
        kind: 'impact media',
        record: 'impact',
        entityType: 'impact_update',
        sentence: (t) => `A photo, video or document of impact update “${t}”`,
        set: (i, id) => sql`
            UPDATE impact_updates SET ${sql.identifier(column)} = ${json(i, column)}
             WHERE id = ${id}::uuid`,
        clear: (_, id) =>
          sql`UPDATE impact_updates SET ${sql.identifier(column)} = NULL WHERE id = ${id}::uuid`,
      })),
    ];

    it.each(PLACES)(
      'refuses to delete an image used as $label, naming the record only in details, then deletes it once removed',
      async (place) => {
        const record = records[place.record];
        const image = await upload();
        await db().execute(place.set(image, record.id));

        await reauth();
        const refused = await remove(image.id);
        expect(refused.status).toBe(409);
        const error = (refused.body as Envelope).error!;
        // Generic: it is logged. The title travels only in the details.
        expect(error.message).toBe(MEDIA_IN_USE);
        expect(details(refused.body)).toEqual([
          {
            code: 'media_in_use',
            message: place.sentence(record.title),
            entityType: place.entityType,
            entityId: record.id,
          },
        ]);
        // Nothing was destroyed on the way to refusing.
        expect(await mediaRow(image.id)).toBeDefined();
        expect(storage.copiesOf(image.storageKey)).toBe(1);

        // The media page lists the same use, with what it needs to link to it.
        const shown = await detail(image.id);
        expect(shown.usages).toEqual([
          {
            kind: place.kind,
            entityType: place.entityType,
            entityId: record.id,
            title: record.title,
            status: record.status,
            public: true,
            description: place.sentence(record.title),
            // An impact update has no admin page: the link goes to its parent.
            ...(place.entityType === 'impact_update'
              ? { parentType: 'campaign', parentId: records.campaign.id }
              : {}),
          },
        ]);
        expect(shown.references).toEqual([{ kind: place.kind, count: 1 }]);

        await db().execute(place.clear(image, record.id));
        await reauth();
        const removed = await remove(image.id);
        expect(removed.status).toBe(200);
        expect(await mediaRow(image.id)).toBeUndefined();
        expect(storage.copiesOf(image.storageKey)).toBe(0);
      },
    );

    it('matches the address however it is written, and counts drafts and archived records', async () => {
      const image = await upload();
      const campaign = records.campaign.id;

      for (const written of [
        image.storageKey,
        `${image.url}?v=2`,
        `https://old-cdn.test.invalid/${image.storageKey}`,
      ]) {
        await db().execute(
          sql`UPDATE campaigns SET cover_image = ${written} WHERE id = ${campaign}::uuid`,
        );
        await reauth();
        const refused = await remove(image.id);
        expect(refused.status, written).toBe(409);
      }
      await db().execute(sql`UPDATE campaigns SET cover_image = NULL WHERE id = ${campaign}::uuid`);

      // An archived product is still a use: restoring it must not bring back a hole.
      await db().execute(sql`
        UPDATE products SET image = ${image.url}, status = 'archived'
         WHERE id = ${records.product.id}::uuid`);
      try {
        await reauth();
        const refused = await remove(image.id);
        expect(refused.status).toBe(409);
        expect((await detail(image.id)).usages).toEqual([
          expect.objectContaining({ kind: 'product image', status: 'archived' }),
        ]);
      } finally {
        await db().execute(sql`
          UPDATE products SET image = NULL, status = 'active' WHERE id = ${records.product.id}::uuid`);
      }
    });

    it('does not count deleted records, and clears a deleted campaign’s gallery rows', async () => {
      const image = await upload();
      const named = image.url;
      await db().execute(sql`
        INSERT INTO campaign_gallery (campaign_id, media_id, display_order)
        VALUES (${deleted.campaign}::uuid, ${image.id}::uuid, 1)`);
      await db().execute(sql`
        UPDATE campaigns SET cover_image = ${named}, description = ${`![x](${named})`}
         WHERE id = ${deleted.campaign}::uuid`);
      await db().execute(
        sql`UPDATE programs SET cover_image = ${named} WHERE id = ${deleted.program}::uuid`,
      );
      await db().execute(
        sql`UPDATE products SET image = ${named} WHERE id = ${deleted.product}::uuid`,
      );
      await db().execute(sql`
        UPDATE blog_posts SET featured_media_id = ${image.id}::uuid, content = ${`![x](${named})`}
         WHERE id = ${deleted.blog}::uuid`);
      await db().execute(
        sql`UPDATE events SET cover_image = ${named} WHERE id = ${deleted.event}::uuid`,
      );
      await db().execute(
        sql`UPDATE success_stories SET cover_image = ${named} WHERE id = ${deleted.story}::uuid`,
      );
      await db().execute(
        sql`UPDATE team_members SET photo_url = ${named} WHERE id = ${deleted.team}::uuid`,
      );

      expect((await detail(image.id)).usages).toEqual([]);

      await reauth();
      const removed = await remove(image.id);
      // Not 409 (nothing live uses it), and not 500 (the gallery key is RESTRICT).
      expect(removed.status).toBe(200);
      expect(await mediaRow(image.id)).toBeUndefined();
      expect(storage.copiesOf(image.storageKey)).toBe(0);

      const left = await db().execute(
        sql`SELECT count(*)::int AS n FROM campaign_gallery WHERE media_id = ${image.id}::uuid`,
      );
      expect(left.rows![0]!.n).toBe(0);
      const audit = await db().execute(sql`
        SELECT old_values->>'removedFromDeletedCampaigns' AS cleared
          FROM audit_logs WHERE action = 'media.delete' AND entity_id = ${image.id}::uuid`);
      expect(audit.rows![0]!.cleared).toBe('1');
    });
  });

  // =========================================================================
  describe('making an image private', () => {
    it('is refused while the site shows it, listing only the uses the site shows', async () => {
      const image = await upload();
      await db().execute(
        sql`UPDATE products SET image = ${image.url} WHERE id = ${records.product.id}::uuid`,
      );
      // A staff-only gallery item does not stop it, so it is not listed.
      await db().execute(sql`
        INSERT INTO campaign_gallery (campaign_id, media_id, display_order, visibility)
        VALUES (${records.campaign.id}::uuid, ${image.id}::uuid, 1, 'private')`);

      try {
        const refused = await patch(image.id, { visibility: 'private' });
        expect(refused.status).toBe(409);
        expect((refused.body as Envelope).error!.message).toBe(MEDIA_SHOWN);
        expect(details(refused.body)).toEqual([
          { field: 'visibility', code: 'media_shown', message: MEDIA_SHOWN },
          {
            code: 'media_in_use',
            message: `The image of product “${records.product.title}”`,
            entityType: 'product',
            entityId: records.product.id,
          },
        ]);
        // Still public, with its address, and the object never left.
        expect(await mediaRow(image.id)).toEqual({ visibility: 'public', url: image.url });
        expect(storage.bucketOf(image.storageKey)).toBe('public');
        expect(storage.copiesOf(image.storageKey)).toBe(1);
      } finally {
        await db().execute(
          sql`UPDATE products SET image = NULL WHERE id = ${records.product.id}::uuid`,
        );
      }
    });

    it('is refused while a campaign’s story shows it, a draft’s included', async () => {
      const image = await upload();
      const campaign = records.campaign;
      // The suite's campaign is a draft: its story is shown once it is published.
      expect(campaign.status).toBe('draft');
      await db().execute(sql`
        UPDATE campaigns SET description = ${`A story.\n\n![A photo](${image.url})`}
         WHERE id = ${campaign.id}::uuid`);

      try {
        const refused = await patch(image.id, { visibility: 'private' });
        expect(refused.status).toBe(409);
        expect((refused.body as Envelope).error!.message).toBe(MEDIA_SHOWN);
        expect(details(refused.body)).toEqual([
          { field: 'visibility', code: 'media_shown', message: MEDIA_SHOWN },
          {
            code: 'media_in_use',
            message: `A photo in the story of campaign “${campaign.title}”`,
            entityType: 'campaign',
            entityId: campaign.id,
          },
        ]);
        // Still public, with its address, and the object never left.
        expect(await mediaRow(image.id)).toEqual({ visibility: 'public', url: image.url });
        expect(storage.bucketOf(image.storageKey)).toBe('public');
        expect(storage.copiesOf(image.storageKey)).toBe(1);
      } finally {
        await db().execute(
          sql`UPDATE campaigns SET description = NULL WHERE id = ${campaign.id}::uuid`,
        );
      }

      // Out of the story, it can be made private.
      expect((await patch(image.id, { visibility: 'private' })).status).toBe(200);
      expect(await mediaRow(image.id)).toEqual({ visibility: 'private', url: null });
    });

    it('is allowed when its only use is a staff-only gallery item, which still blocks deleting it', async () => {
      const image = await upload();
      await db().execute(sql`
        INSERT INTO campaign_gallery (campaign_id, media_id, display_order, visibility)
        VALUES (${records.campaign.id}::uuid, ${image.id}::uuid, 2, 'private')`);

      const moved = await patch(image.id, { visibility: 'private' });
      expect(moved.status).toBe(200);
      expect(await mediaRow(image.id)).toEqual({ visibility: 'private', url: null });
      expect(storage.bucketOf(image.storageKey)).toBe('private');
      expect(storage.copiesOf(image.storageKey)).toBe(1);

      expect((await detail(image.id)).usages).toEqual([
        expect.objectContaining({
          kind: 'campaign gallery',
          public: false,
          description: `A photo in the gallery of campaign “${records.campaign.title}” (staff only)`,
        }),
      ]);

      await reauth();
      expect((await remove(image.id)).status).toBe(409);
    });

    it('never refuses making it public, whatever uses it', async () => {
      const image = await upload('private');
      await db().execute(sql`
        UPDATE campaigns SET cover_image = ${image.storageKey} WHERE id = ${records.campaign.id}::uuid`);
      try {
        const moved = await patch(image.id, { visibility: 'public' });
        expect(moved.status).toBe(200);
        expect(storage.bucketOf(image.storageKey)).toBe('public');
        expect(storage.copiesOf(image.storageKey)).toBe(1);
      } finally {
        await db().execute(
          sql`UPDATE campaigns SET cover_image = NULL WHERE id = ${records.campaign.id}::uuid`,
        );
      }
    });

    it('a make-public whose private copy cannot be removed still commits: never a private row with a public copy', async () => {
      const image = await upload('private');
      const realDelete = storage.delete!.bind(storage);
      let failed = false;
      const spy = vi
        .spyOn(storage as { delete: typeof realDelete }, 'delete')
        .mockImplementation(async (bucket, key) => {
          if (bucket === 'private' && key === image.storageKey && !failed) {
            failed = true;
            throw new Error('The private bucket did not answer.');
          }
          return realDelete(bucket, key);
        });
      let moved: request.Response;
      try {
        moved = await patch(image.id, { visibility: 'public' });
      } finally {
        spy.mockRestore();
      }

      expect(failed).toBe(true);
      expect(moved.status).toBe(200);
      // The row says public, and the object is where the row says.
      expect(await mediaRow(image.id)).toEqual({
        visibility: 'public',
        url: `https://media.test.invalid/${image.storageKey}`,
      });
      expect(storage.objects.has(`public:${image.storageKey}`)).toBe(true);
      // The private leftover nobody can reach goes when the image is deleted.
      expect(storage.objects.has(`private:${image.storageKey}`)).toBe(true);
      await reauth();
      expect((await remove(image.id)).status).toBe(200);
      expect(storage.copiesOf(image.storageKey)).toBe(0);
    });
  });

  // =========================================================================
  describe('what is logged', () => {
    it('logs a refusal without any title or name, while the details carry them', async () => {
      const image = await upload();
      await db().execute(sql`
        UPDATE team_members SET photo_url = ${image.url} WHERE id = ${records.team.id}::uuid`);
      await db().execute(sql`
        UPDATE campaigns SET cover_image = ${image.url} WHERE id = ${records.campaign.id}::uuid`);

      /*
        The exception filter logs every 4xx through its Nest `Logger` (nestjs-pino
        behind it in production), message and all. Spying on the Logger
        prototype sees exactly what the filter hands the log, whichever backend
        is installed.
      */
      const levels = ['log', 'warn', 'error', 'debug', 'verbose'] as const;
      const spies = levels.map((level) => vi.spyOn(Logger.prototype, level));
      let deleteRefused: request.Response;
      let privateRefused: request.Response;
      try {
        await reauth();
        deleteRefused = await remove(image.id);
        privateRefused = await patch(image.id, { visibility: 'private' });
      } finally {
        await db().execute(sql`
          UPDATE team_members SET photo_url = NULL WHERE id = ${records.team.id}::uuid`);
        await db().execute(sql`
          UPDATE campaigns SET cover_image = NULL WHERE id = ${records.campaign.id}::uuid`);
      }
      const logged = JSON.stringify(spies.flatMap((spy) => spy.mock.calls));
      for (const spy of spies) spy.mockRestore();

      expect(deleteRefused.status).toBe(409);
      expect(privateRefused.status).toBe(409);
      // The spy really saw the filter's lines…
      expect(logged).toContain(MEDIA_IN_USE);
      expect(logged).toContain(MEDIA_SHOWN);
      // …and no title or name was in them.
      for (const name of [records.team.title, records.campaign.title, TAG]) {
        expect(logged).not.toContain(name);
      }
      // The caller still learns where it is used.
      for (const response of [deleteRefused, privateRefused]) {
        const messages = details(response.body).map((entry) => entry.message ?? '');
        expect(messages).toContain(`The photo of team member “${records.team.title}”`);
        expect(messages).toContain(`The cover of campaign “${records.campaign.title}”`);
      }
    });
  });

  // =========================================================================
  describe('at the same moment', () => {
    /**
     * Holds the image row locked (`share`: as a save adding a use does;
     * `update`: as another delete or visibility change does) on the side
     * connection until `release()`. `during` runs inside the holder before
     * the request under test is fired — its writes are invisible to others
     * until the holder commits. `held` resolves with the holder's pid.
     */
    function holdMedia(id: string, mode: 'share' | 'update', during?: (tx: Tx) => Promise<void>) {
      let release!: () => void;
      const released = new Promise<void>((resolve) => (release = resolve));
      let markHeld!: (pid: number) => void;
      const held = new Promise<number>((resolve) => (markHeld = resolve));
      const done = side.db.transaction(async (tx) => {
        await tx.execute(
          mode === 'share'
            ? sql`SELECT id FROM media WHERE id = ${id}::uuid FOR SHARE`
            : sql`SELECT id FROM media WHERE id = ${id}::uuid FOR UPDATE`,
        );
        if (during) await during(tx as unknown as Tx);
        const { rows } = await tx.execute(sql`SELECT pg_backend_pid() AS pid`);
        markHeld(Number(rows[0]!.pid));
        await released;
      });
      return { held, release, done };
    }

    /**
     * Resolves once `count` backends wait, directly or behind one another, on
     * the holder `pid`. Scoped to that pid, so another suite's lock waits
     * running in parallel are never counted (a second request queues behind
     * the first, not behind the holder, hence the closure).
     */
    async function waitUntilQueuedBehind(pid: number, count = 1) {
      const until = Date.now() + 10_000;
      for (;;) {
        const result = await side.db.execute(sql`
          WITH RECURSIVE queued(pid) AS (
            SELECT a.pid FROM pg_stat_activity a WHERE ${pid}::int = ANY(pg_blocking_pids(a.pid))
            UNION
            SELECT a.pid FROM pg_stat_activity a JOIN queued q ON q.pid = ANY(pg_blocking_pids(a.pid))
          )
          SELECT count(*)::int AS n FROM queued`);
        if (Number(result.rows[0]!.n) >= count) return;
        if (Date.now() > until) throw new Error(`Fewer than ${count} queued behind ${pid}.`);
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
    }

    // -- the delete --------------------------------------------------------

    it('a delete waits for a save that is adding a use, then refuses', async () => {
      const image = await upload();
      const product = records.product.id;
      const hold = holdMedia(image.id, 'share', async (tx) => {
        await tx.execute(sql`UPDATE products SET image = ${image.url} WHERE id = ${product}::uuid`);
      });
      try {
        const pid = await hold.held;
        await reauth();
        const pending = remove(image.id);
        await waitUntilQueuedBehind(pid);
        hold.release();
        await hold.done;

        const response = await pending;
        expect(response.status).toBe(409);
        expect(details(response.body)).toEqual([
          expect.objectContaining({ entityType: 'product', entityId: product }),
        ]);
        expect(await mediaRow(image.id)).toBeDefined();
        expect(storage.copiesOf(image.storageKey)).toBe(1);
      } finally {
        hold.release();
        await hold.done.catch(() => undefined);
        await db().execute(sql`UPDATE products SET image = NULL WHERE id = ${product}::uuid`);
      }
    });

    it('a delete scans only once it holds the image: it sees a use committed while it waited', async () => {
      const image = await upload();
      const blog = records.blog.id;
      const hold = holdMedia(image.id, 'update', async (tx) => {
        await tx.execute(sql`
          UPDATE blog_posts SET content = ${`![x](${image.url})`} WHERE id = ${blog}::uuid`);
      });
      try {
        const pid = await hold.held;
        await reauth();
        const pending = remove(image.id);
        await waitUntilQueuedBehind(pid);
        hold.release();
        await hold.done;

        const response = await pending;
        expect(response.status).toBe(409);
        expect(details(response.body)).toEqual([
          expect.objectContaining({
            message: `An image in blog post “${records.blog.title}”`,
            entityId: blog,
          }),
        ]);
        expect(await mediaRow(image.id)).toBeDefined();
      } finally {
        hold.release();
        await hold.done.catch(() => undefined);
        await db().execute(sql`UPDATE blog_posts SET content = NULL WHERE id = ${blog}::uuid`);
      }
    });

    it('…and a use removed while it waited no longer stops it', async () => {
      const image = await upload();
      const campaign = records.campaign.id;
      await db().execute(
        sql`UPDATE campaigns SET cover_image = ${image.url} WHERE id = ${campaign}::uuid`,
      );
      const hold = holdMedia(image.id, 'update', async (tx) => {
        await tx.execute(sql`UPDATE campaigns SET cover_image = NULL WHERE id = ${campaign}::uuid`);
      });
      try {
        const pid = await hold.held;
        await reauth();
        const pending = remove(image.id);
        await waitUntilQueuedBehind(pid);
        hold.release();
        await hold.done;

        expect((await pending).status).toBe(200);
        expect(await mediaRow(image.id)).toBeUndefined();
        expect(storage.copiesOf(image.storageKey)).toBe(0);
      } finally {
        hold.release();
        await hold.done.catch(() => undefined);
        await db().execute(
          sql`UPDATE campaigns SET cover_image = NULL WHERE id = ${campaign}::uuid`,
        );
      }
    });

    it('never waits more than five seconds on the image: 409 "being changed", nothing touched', async () => {
      const image = await upload();
      const hold = holdMedia(image.id, 'share');
      try {
        await hold.held;
        await reauth();

        let started = Date.now();
        const deleting = await remove(image.id);
        let waited = Date.now() - started;
        expect(deleting.status).toBe(409);
        expect((deleting.body as Envelope).error!.message).toBe(MEDIA_BUSY);
        expect(waited).toBeLessThan(9_000);

        started = Date.now();
        const hiding = await patch(image.id, { visibility: 'private' });
        waited = Date.now() - started;
        expect(hiding.status).toBe(409);
        expect((hiding.body as Envelope).error!.message).toBe(MEDIA_BUSY);
        expect(waited).toBeLessThan(9_000);
      } finally {
        hold.release();
        await hold.done.catch(() => undefined);
      }
      expect(await mediaRow(image.id)).toEqual({ visibility: 'public', url: image.url });
      // The real object never moved.
      expect(storage.objects.has(`public:${image.storageKey}`)).toBe(true);
      // The make-private's early copy is left in the PRIVATE bucket on purpose
      // (unreachable; removing it without the lock could remove a concurrent
      // change's real object)…
      expect(storage.objects.has(`private:${image.storageKey}`)).toBe(true);

      // …and deleting the image removes it too: no bytes outlive the image.
      await reauth();
      expect((await remove(image.id)).status).toBe(200);
      expect(await mediaRow(image.id)).toBeUndefined();
      expect(storage.copiesOf(image.storageKey)).toBe(0);
    }, 40_000);

    // -- making private, and public ---------------------------------------

    it('a make-private waits for a save that is adding a use, then refuses and removes its copy', async () => {
      const image = await upload();
      const product = records.product.id;
      const hold = holdMedia(image.id, 'share', async (tx) => {
        await tx.execute(sql`UPDATE products SET image = ${image.url} WHERE id = ${product}::uuid`);
      });
      try {
        const pid = await hold.held;
        const pending = patch(image.id, { visibility: 'private' });
        await waitUntilQueuedBehind(pid);
        hold.release();
        await hold.done;

        const response = await pending;
        expect(response.status).toBe(409);
        expect((response.body as Envelope).error!.message).toBe(MEDIA_SHOWN);
        expect(details(response.body)).toContainEqual(
          expect.objectContaining({ entityType: 'product', entityId: product }),
        );
        expect(await mediaRow(image.id)).toEqual({ visibility: 'public', url: image.url });
        expect(storage.bucketOf(image.storageKey)).toBe('public');
        expect(storage.copiesOf(image.storageKey)).toBe(1);
      } finally {
        hold.release();
        await hold.done.catch(() => undefined);
        await db().execute(sql`UPDATE products SET image = NULL WHERE id = ${product}::uuid`);
      }
    });

    it('two make-private at once on an unused image: both succeed, one copy is left', async () => {
      const image = await upload();
      const hold = holdMedia(image.id, 'update');
      try {
        const pid = await hold.held;
        const first = patch(image.id, { visibility: 'private' });
        await waitUntilQueuedBehind(pid, 1);
        const second = patch(image.id, { visibility: 'private' });
        await waitUntilQueuedBehind(pid, 2);
        hold.release();
        await hold.done;

        expect([(await first).status, (await second).status]).toEqual([200, 200]);
        expect(await mediaRow(image.id)).toEqual({ visibility: 'private', url: null });
        expect(storage.bucketOf(image.storageKey)).toBe('private');
        expect(storage.copiesOf(image.storageKey)).toBe(1);
      } finally {
        hold.release();
        await hold.done.catch(() => undefined);
      }
    });

    it('a make-private whose early copy finds the public bucket already emptied still succeeds', async () => {
      const image = await upload();
      const read = storage.read!.bind(storage);
      let open!: () => void;
      const gate = new Promise<void>((resolve) => (open = resolve));
      let markReached!: () => void;
      const reached = new Promise<void>((resolve) => (markReached = resolve));
      // The FIRST read (the slow request's early copy) waits until the other
      // request has moved the object out of the public bucket.
      const spy = vi
        .spyOn(storage as { read: typeof read }, 'read')
        .mockImplementationOnce(async (bucket, key) => {
          markReached();
          await gate;
          return read(bucket, key);
        });
      try {
        const slow = patch(image.id, { visibility: 'private' });
        await reached;
        const fast = await patch(image.id, { visibility: 'private' });
        expect(fast.status).toBe(200);
        open();

        expect((await slow).status).toBe(200);
        expect(await mediaRow(image.id)).toEqual({ visibility: 'private', url: null });
        expect(storage.copiesOf(image.storageKey)).toBe(1);
        expect(storage.bucketOf(image.storageKey)).toBe('private');
      } finally {
        open();
        spy.mockRestore();
      }
    });

    it('a refusal never removes the copy a make-private queued behind it relies on', async () => {
      /*
        The refused request removes ITS copy under its lock. A second
        make-private found that copy in place before queueing (so made none of
        its own), and the removal took it away. The second, once the use is
        gone, must notice and copy again before deleting the public object —
        or the image would be in neither bucket.
      */
      const image = await upload();
      const product = records.product.id;
      const hold = holdMedia(image.id, 'share', async (tx) => {
        await tx.execute(sql`UPDATE products SET image = ${image.url} WHERE id = ${product}::uuid`);
      });
      const realDelete = storage.delete!.bind(storage);
      let clearedUse = false;
      const spy = vi
        .spyOn(storage as { delete: typeof realDelete }, 'delete')
        .mockImplementation(async (bucket, key) => {
          await realDelete(bucket, key);
          // The refusal's clean-up: now the use goes, before the next turn.
          if (bucket === 'private' && !clearedUse) {
            clearedUse = true;
            await side.db.execute(
              sql`UPDATE products SET image = NULL WHERE id = ${product}::uuid`,
            );
          }
        });
      try {
        const pid = await hold.held;
        const refused = patch(image.id, { visibility: 'private' });
        await waitUntilQueuedBehind(pid, 1);
        const allowed = patch(image.id, { visibility: 'private' });
        await waitUntilQueuedBehind(pid, 2);
        hold.release();
        await hold.done;

        expect((await refused).status).toBe(409);
        expect((await allowed).status).toBe(200);
        expect(clearedUse).toBe(true);
        expect(await mediaRow(image.id)).toEqual({ visibility: 'private', url: null });
        expect(storage.bucketOf(image.storageKey)).toBe('private');
        expect(storage.copiesOf(image.storageKey)).toBe(1);
      } finally {
        spy.mockRestore();
        hold.release();
        await hold.done.catch(() => undefined);
        await db().execute(sql`UPDATE products SET image = NULL WHERE id = ${product}::uuid`);
      }
    });

    it('…nor when both made their own early copy: the one allowed copies again under its lock', async () => {
      /*
        Both requests check the private bucket before either has copied (the
        first copy waits for the second check), so each makes, and counts on,
        its own copy of the same key. The one refused under the lock removes
        that key; the other must not trust its own earlier copy.
      */
      const image = await upload();
      const product = records.product.id;
      const key = image.storageKey;
      const hold = holdMedia(image.id, 'share', async (tx) => {
        await tx.execute(sql`UPDATE products SET image = ${image.url} WHERE id = ${product}::uuid`);
      });
      const real = {
        put: storage.put!.bind(storage),
        exists: storage.exists!.bind(storage),
        delete: storage.delete!.bind(storage),
      };
      let checks = 0;
      let markChecked!: () => void;
      const bothChecked = new Promise<void>((resolve) => (markChecked = resolve));
      let puts = 0;
      let clearedUse = false;
      const spies = [
        vi
          .spyOn(storage as { exists: typeof real.exists }, 'exists')
          .mockImplementation(async (bucket, name) => {
            const found = await real.exists(bucket, name);
            if (bucket === 'private' && name === key && ++checks === 2) markChecked();
            return found;
          }),
        vi
          .spyOn(storage as { put: typeof real.put }, 'put')
          .mockImplementation(async (bucket, name, body, type) => {
            if (bucket === 'private' && name === key && ++puts === 1) await bothChecked;
            return real.put(bucket, name, body, type);
          }),
        vi
          .spyOn(storage as { delete: typeof real.delete }, 'delete')
          .mockImplementation(async (bucket, name) => {
            await real.delete(bucket, name);
            // The refusal's clean-up: now the use goes, before the next turn.
            if (bucket === 'private' && name === key && !clearedUse) {
              clearedUse = true;
              await side.db.execute(
                sql`UPDATE products SET image = NULL WHERE id = ${product}::uuid`,
              );
            }
          }),
      ];
      try {
        const pid = await hold.held;
        const first = patch(image.id, { visibility: 'private' });
        const second = patch(image.id, { visibility: 'private' });
        await waitUntilQueuedBehind(pid, 2);
        hold.release();
        await hold.done;

        // Whichever locked first was refused; the other was allowed.
        const statuses = [(await first).status, (await second).status].sort();
        expect(statuses).toEqual([200, 409]);
        expect(clearedUse).toBe(true);
        // Two early copies, then the allowed one's copy under its lock.
        expect(puts).toBe(3);
        expect(await mediaRow(image.id)).toEqual({ visibility: 'private', url: null });
        expect(storage.bucketOf(key)).toBe('private');
        expect(storage.copiesOf(key)).toBe(1);
      } finally {
        for (const spy of spies) spy.mockRestore();
        markChecked();
        hold.release();
        await hold.done.catch(() => undefined);
        await db().execute(sql`UPDATE products SET image = NULL WHERE id = ${product}::uuid`);
      }
    });

    it('a delete racing a make-public deletes the object from the bucket it is really in', async () => {
      const image = await upload('private');
      // Before anything queues: a password check (argon2id) under a full
      // parallel run must not eat into a queued request's five-second wait.
      await reauth();
      const hold = holdMedia(image.id, 'update');
      try {
        const pid = await hold.held;
        const publishing = patch(image.id, { visibility: 'public' });
        await waitUntilQueuedBehind(pid, 1);
        const deleting = remove(image.id);
        await waitUntilQueuedBehind(pid, 2);
        hold.release();
        await hold.done;

        // The move committed first; the delete then found the row public.
        expect((await publishing).status).toBe(200);
        expect((await deleting).status).toBe(200);
        expect(await mediaRow(image.id)).toBeUndefined();
        expect(storage.copiesOf(image.storageKey)).toBe(0);
      } finally {
        hold.release();
        await hold.done.catch(() => undefined);
      }
    });

    it('a make-private that loses the race to a delete answers 404 and leaves no copy', async () => {
      const image = await upload();
      const hold = holdMedia(image.id, 'update');
      try {
        const pid = await hold.held;
        await reauth();
        const deleting = remove(image.id);
        await waitUntilQueuedBehind(pid, 1);
        const hiding = patch(image.id, { visibility: 'private' });
        await waitUntilQueuedBehind(pid, 2);
        hold.release();
        await hold.done;

        expect((await deleting).status).toBe(200);
        expect((await hiding).status).toBe(404);
        expect(storage.copiesOf(image.storageKey)).toBe(0);
      } finally {
        hold.release();
        await hold.done.catch(() => undefined);
      }
    });

    it('with one store for both buckets (local storage), a make-private refused under the lock keeps the file', async () => {
      /*
        Without R2, StorageService ignores the bucket: "public" and "private"
        are one file. A make-private that "copied" early would only rewrite the
        real object, and its refusal clean-up would then delete it, leaving an
        image in use with no file. Modelled by routing every call to one bucket.
      */
      const image = await upload();
      const product = records.product.id;
      const real = {
        put: storage.put!.bind(storage),
        read: storage.read!.bind(storage),
        delete: storage.delete!.bind(storage),
        exists: storage.exists!.bind(storage),
      };
      const spies = [
        vi
          .spyOn(storage as { put: typeof real.put }, 'put')
          .mockImplementation((_bucket, key, body, type) => real.put('public', key, body, type)),
        vi
          .spyOn(storage as { read: typeof real.read }, 'read')
          .mockImplementation((_bucket, key) => real.read('public', key)),
        vi
          .spyOn(storage as { delete: typeof real.delete }, 'delete')
          .mockImplementation((_bucket, key) => real.delete('public', key)),
        vi
          .spyOn(storage as { exists: typeof real.exists }, 'exists')
          .mockImplementation((_bucket, key) => real.exists('public', key)),
      ];
      const hold = holdMedia(image.id, 'share', async (tx) => {
        await tx.execute(sql`UPDATE products SET image = ${image.url} WHERE id = ${product}::uuid`);
      });
      try {
        const pid = await hold.held;
        const pending = patch(image.id, { visibility: 'private' });
        await waitUntilQueuedBehind(pid);
        hold.release();
        await hold.done;

        const response = await pending;
        expect(response.status).toBe(409);
        expect((response.body as Envelope).error!.message).toBe(MEDIA_SHOWN);
        expect(await mediaRow(image.id)).toEqual({ visibility: 'public', url: image.url });
        // The one file is still there for the product that now shows it.
        expect(storage.objects.has(`public:${image.storageKey}`)).toBe(true);
      } finally {
        for (const spy of spies) spy.mockRestore();
        hold.release();
        await hold.done.catch(() => undefined);
        await db().execute(sql`UPDATE products SET image = NULL WHERE id = ${product}::uuid`);
      }
    });
  });
});
