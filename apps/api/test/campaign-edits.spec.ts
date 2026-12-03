import { randomUUID } from 'node:crypto';

import type { INestApplication } from '@nestjs/common';
import { sql, type SQL } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { AuditService } from '../src/modules/audit/audit.service.js';
import { DATABASE } from '../src/modules/database/database.module.js';
import {
  PREFIX,
  TEST_PASSWORD,
  TEST_USERS,
  createTestApp,
  devTotpCode,
  errorCode,
  type Envelope,
} from './harness.js';

/** Every fixture's slug and storage key starts with this, so cleanup touches nothing else. */
const RUN = `cedit-${randomUUID().slice(0, 8)}`;

const STALE =
  'This campaign has been saved since you opened it, by someone else or in another tab.';
const BUSY = 'This is being saved by someone else right now. Try again in a moment.';
const FINGERPRINT = /^[A-Za-z0-9_-]{43}$/;

/**
 * What a fixture holds in `support_provides`: the "What will your support
 * provide?" box left the form on 2026-11-29 (owner: "remove this section"),
 * but campaigns saved before keep what was typed in it.
 */
const STORED_SUPPORT = 'School kits.';

/**
 * What a fixture holds in `short_description`. The "Short description" and
 * "URL" fields left the form on 2026-11-29 (owner: "remove this from admin
 * side i dont want this"): neither is posted, and the API still takes both
 * from other clients (a URL rename, below, is one).
 */
const STORED_SHORT = 'A campaign made by the edits suite.';

/**
 * Two people editing the same campaign (owner, 2026-11-28: "go ahead with all").
 *
 * The edit form sends every field it shows, and the whole gallery, so a form
 * opened before a colleague saved used to put its older values back over
 * theirs. Now the page opens the form with a fingerprint of what it shows, the
 * save sends it back, and the save is refused (409 STALE_EDIT, nothing
 * written) if the campaign was saved since — by the form, or by a gallery
 * route. A donation, a publish or a pause is not a save.
 *
 * Races Promise.all can start are started that way. Races whose ORDER decides
 * the outcome are forced: the test holds the campaign row's lock in its own
 * transaction, lets the request queue behind it, then commits, so the result
 * is the same on every run, and a save that compared before taking the lock
 * (or not at all) fails these tests.
 *
 * Every campaign here is this suite's own, made by `fixture()` and removed in
 * `afterAll`; no seeded campaign is written.
 */
describe('Campaign edits from a form opened before someone else saved (integration)', () => {
  let app: INestApplication;
  let server: Parameters<typeof request>[0];
  let admin: string;
  let programId: string;
  const images: { id: string; url: string }[] = [];
  let made = 0;

  type Rows = { rows: Record<string, unknown>[] };
  interface Tx {
    execute(query: unknown): Promise<Rows>;
  }
  interface Db extends Tx {
    transaction<T>(run: (tx: Tx) => Promise<T>): Promise<T>;
  }
  const db = () => app.get<{ db: Db }>(DATABASE).db;
  const one = async (query: unknown) => (await db().execute(query)).rows[0]!;
  const auth = () => ({ Authorization: `Bearer ${admin}` });
  const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  beforeAll(async () => {
    app = await createTestApp();
    server = app.getHttpServer();

    // Requests fired together need ONE listening socket: supertest binds an
    // unbound server afresh for each request, and binds racing each other
    // reset connections before the app ever sees them.
    const http = app.getHttpServer() as import('node:http').Server;
    if (!http.listening) await new Promise<void>((resolve) => http.listen(0, resolve));

    const login = await request(server)
      .post(`${PREFIX}/auth/staff/login`)
      .send({ email: TEST_USERS.superAdmin, password: TEST_PASSWORD, totpCode: devTotpCode() });
    admin = (login.body as Envelope<{ accessToken: string }>).data!.accessToken;

    // A programme of the suite's own, left a draft so nothing public lists it.
    programId = (
      await one(sql`
        INSERT INTO programs (title, slug, status)
        VALUES (${`Campaign edits ${RUN}`}, ${`${RUN}-programme`}, 'draft')
        RETURNING id
      `)
    ).id as string;

    for (let n = 1; n <= 4; n += 1) {
      const key = `${RUN}/image-${n}.jpg`;
      const url = `https://media.test.invalid/${key}`;
      const row = await one(sql`
        INSERT INTO media (storage_key, url, alt_text, mime_type, size_bytes, visibility)
        VALUES (${key}, ${url}, ${`Campaign edits image ${n}`}, 'image/jpeg', 1234, 'public')
        RETURNING id
      `);
      images.push({ id: row.id as string, url });
    }
  }, 60_000);

  afterAll(async () => {
    const mine = sql`(SELECT id FROM campaigns WHERE slug LIKE ${`${RUN}%`})`;
    await db().execute(
      sql`DELETE FROM slug_history WHERE entity_type = 'campaign' AND entity_id IN ${mine}`,
    );
    await db().execute(sql`DELETE FROM slug_history WHERE slug LIKE ${`${RUN}%`}`);
    await db().execute(sql`DELETE FROM campaign_gallery WHERE campaign_id IN ${mine}`);
    await db().execute(sql`DELETE FROM campaigns WHERE slug LIKE ${`${RUN}%`}`);
    await db().execute(sql`DELETE FROM media WHERE storage_key LIKE ${`${RUN}/%`}`);
    await db().execute(sql`DELETE FROM programs WHERE slug LIKE ${`${RUN}%`}`);
    await app?.close();
  });

  // -------------------------------------------------------------------------
  // Fixtures and helpers
  // -------------------------------------------------------------------------

  /** What the edit form shows and posts back, for one fixture. */
  interface Form {
    title: string;
    programId: string;
    coverImage: string;
    description: string;
    videoUrl: string;
    galleryMediaIds: string[];
    location: string;
    state: string;
    fundraisingGoal: number;
    beneficiaryTarget: number;
    presetAmounts: number[];
    isFeatured: boolean;
    featuredOrder: number | null;
    /** The homepage hero slides (2026-12-03); the web form always sends both. */
    isHero?: boolean;
    heroOrder?: number | null;
  }

  interface Fixture {
    id: string;
    /** Its URL: not on the form, made by the fixture. */
    slug: string;
    form: Form;
  }

  /**
   * A campaign of the suite's own with EVERY field the edit form posts set —
   * so each fingerprint comparison runs over real values of every type (text,
   * money, integers, a JSON list, a flag) — and a gallery of the first two
   * images.
   *
   * ARCHIVED unless a test needs otherwise: the edit form and the gallery
   * routes do not look at the status, and an archived campaign is left out of
   * the admin's default list, which other suites running at the same time
   * pick a "seeded campaign with a gallery" from (catalog.spec's FAQs and
   * gallery block). A draft or public fixture gets no gallery, for the same
   * reason.
   */
  async function fixture({
    featured = true,
    status = 'archived',
  }: { featured?: boolean; status?: 'archived' | 'draft' } = {}): Promise<Fixture> {
    made += 1;
    const withGallery = status === 'archived';
    const slug = `${RUN}-${made}`;
    const form: Form = {
      title: `Campaign edits ${RUN} #${made}`,
      programId,
      coverImage: images[0]!.url,
      description: 'Why this campaign.',
      videoUrl: 'https://video.test.invalid/clip.mp4',
      galleryMediaIds: withGallery ? [images[0]!.id, images[1]!.id] : [],
      location: 'Ranchi',
      state: 'Jharkhand',
      fundraisingGoal: 50_000_000,
      beneficiaryTarget: 250,
      presetAmounts: [500, 1000, 2500],
      isFeatured: featured,
      featuredOrder: featured ? 7 : null,
    };
    const row = await one(sql`
      INSERT INTO campaigns (
        title, slug, program_id, cover_image, short_description, description, support_provides,
        video_url, location, state, fundraising_goal, beneficiary_target, preset_amounts,
        is_featured, featured_order, status
      ) VALUES (
        ${form.title}, ${slug}, ${programId}::uuid, ${form.coverImage},
        ${STORED_SHORT}, ${form.description}, ${STORED_SUPPORT}, ${form.videoUrl},
        ${form.location}, ${form.state}, ${form.fundraisingGoal}, ${form.beneficiaryTarget},
        ${JSON.stringify(form.presetAmounts)}::jsonb, ${form.isFeatured}, ${form.featuredOrder},
        ${status}::campaign_status
      )
      RETURNING id
    `);
    const id = row.id as string;
    if (withGallery) {
      await db().execute(sql`
        INSERT INTO campaign_gallery (campaign_id, media_id, display_order, visibility)
        VALUES (${id}::uuid, ${images[0]!.id}::uuid, 10, 'public'),
               (${id}::uuid, ${images[1]!.id}::uuid, 20, 'public')
      `);
    }
    return { id, slug, form };
  }

  interface Opened {
    editFingerprint: string;
    title: string;
    amountRaised: number;
  }

  /** The edit page's read: GET /admin/campaigns/:id. */
  async function open(id: string): Promise<Opened> {
    const response = await request(server)
      .get(`${PREFIX}/admin/campaigns/${id}`)
      .set(auth())
      .expect(200);
    return (response.body as Envelope<Opened>).data!;
  }

  /** The form's save, its whole body (as `updateCampaign` sends it) with changes. */
  const save = (id: string, body: Record<string, unknown>) =>
    request(server).patch(`${PREFIX}/admin/campaigns/${id}`).set(auth()).send(body);

  /** What the API still takes from other clients, though the form no longer posts it. */
  interface NotOnTheForm {
    slug?: string;
    shortDescription?: string;
  }

  const fromForm = (
    f: Fixture,
    expectedFingerprint: unknown,
    changes: Partial<Form> & NotOnTheForm = {},
  ) => ({
    ...f.form,
    ...changes,
    expectedFingerprint,
  });

  async function stored(id: string) {
    return (await one(sql`
      SELECT title, slug, description, city, meta_description, internal_notes,
             support_provides, short_description, deleted_at
        FROM campaigns WHERE id = ${id}::uuid
    `)) as {
      title: string;
      slug: string;
      description: string;
      city: string | null;
      meta_description: string | null;
      internal_notes: string | null;
      support_provides: string | null;
      short_description: string | null;
    };
  }

  /** The gallery's images in the order it shows them. */
  async function gallery(id: string) {
    const { rows } = await db().execute(sql`
      SELECT media_id FROM campaign_gallery
       WHERE campaign_id = ${id}::uuid ORDER BY display_order, id
    `);
    return rows.map((row) => row.media_id as string);
  }

  /** The gallery items' own ids, in order, as the gallery routes name them. */
  async function galleryItems(id: string) {
    const { rows } = await db().execute(sql`
      SELECT id FROM campaign_gallery WHERE campaign_id = ${id}::uuid ORDER BY display_order, id
    `);
    return rows.map((row) => row.id as string);
  }

  async function updateAudits(id: string) {
    const row = await one(sql`
      SELECT count(*)::int AS n FROM audit_logs
       WHERE action = 'campaign.update' AND entity_id = ${id}::uuid
    `);
    return Number(row.n);
  }

  async function retiredSlugs(id: string) {
    const { rows } = await db().execute(sql`
      SELECT slug FROM slug_history WHERE entity_type = 'campaign' AND entity_id = ${id}::uuid
    `);
    return rows.map((row) => row.slug as string);
  }

  /**
   * Hold the campaign row's lock in the test's own transaction, as a
   * colleague's save in progress does, until `release()`. `beforeCommit` runs
   * inside it — what that save writes — and commits with it. `locked`
   * resolves with the holder's backend pid, for `waitUntilQueuedBehind`.
   *
   * `FOR UPDATE` by default, the lock the payment capture takes; a save waits
   * behind it as behind another save. `FOR NO KEY UPDATE` is the lock a save
   * and the gallery routes take themselves (2026-11-28), and is for proving
   * that a request takes the campaign lock ITSELF: it makes a
   * `FOR NO KEY UPDATE` or a `FOR UPDATE` wait, but not the share lock a
   * foreign-key check takes, so a gallery insert that never locked the
   * campaign would not wait on it.
   */
  function holdCampaign(
    id: string,
    beforeCommit: (tx: Tx) => Promise<void> = async () => {},
    { mode = 'FOR UPDATE' }: { mode?: 'FOR UPDATE' | 'FOR NO KEY UPDATE' } = {},
  ) {
    let release!: () => void;
    const released = new Promise<void>((resolve) => (release = resolve));
    let markLocked!: (pid: number) => void;
    const locked = new Promise<number>((resolve) => (markLocked = resolve));
    const done = db().transaction(async (tx) => {
      await tx.execute(sql`SELECT id FROM campaigns WHERE id = ${id}::uuid ${sql.raw(mode)}`);
      const { rows } = await tx.execute(sql`SELECT pg_backend_pid() AS pid`);
      markLocked(Number(rows[0]!.pid));
      await released;
      await beforeCommit(tx);
    });
    return { locked, release, done };
  }

  /**
   * Resolves once some other backend is waiting on a lock that `pid` holds,
   * with that backend's pid and the statement it is waiting in.
   */
  async function waitUntilQueuedBehind(pid: number): Promise<{ pid: number; query: string }> {
    const until = Date.now() + 10_000;
    for (;;) {
      const { rows } = await db().execute(sql`
        SELECT pid, query FROM pg_stat_activity
         WHERE ${pid}::int = ANY(pg_blocking_pids(pid))
      `);
      if (rows.length > 0) return { pid: Number(rows[0]!.pid), query: String(rows[0]!.query) };
      if (Date.now() > until) throw new Error(`Nothing queued behind backend ${pid}.`);
      await pause(20);
    }
  }

  /**
   * Which of the gallery's tables a backend holds any lock on. Reading a
   * table takes one, and so does writing it, so none means the backend has
   * not touched the gallery or the media library yet in its transaction.
   */
  async function galleryTablesLockedBy(pid: number) {
    const { rows } = await db().execute(sql`
      SELECT DISTINCT relation::regclass::text AS name FROM pg_locks
       WHERE pid = ${pid}::int
         AND relation IN ('campaign_gallery'::regclass, 'media'::regclass)
    `);
    return rows.map((row) => row.name as string);
  }

  // =========================================================================
  describe('opening the form', () => {
    it('opens with a fingerprint, the same on every open', async () => {
      const f = await fixture();
      const first = await open(f.id);
      expect(first.editFingerprint).toMatch(FINGERPRINT);
      expect((await open(f.id)).editFingerprint).toBe(first.editFingerprint);
    });

    it('keeps it through a donation, which moves only the totals and the time', async () => {
      const f = await fixture();
      const opened = await open(f.id);

      // What the payment capture writes to a campaign row, and nothing else
      // (donation-capture.service.ts).
      await db().execute(sql`
        UPDATE campaigns
           SET amount_raised = amount_raised + 250000, donor_count = donor_count + 1,
               updated_at = now()
         WHERE id = ${f.id}::uuid
      `);

      const after = await open(f.id);
      expect(after.amountRaised).toBe(opened.amountRaised + 250_000);
      expect(after.editFingerprint).toBe(opened.editFingerprint);

      const response = await save(
        f.id,
        fromForm(f, opened.editFingerprint, { description: 'Edited after a donation.' }),
      );
      expect(response.status).toBe(200);
    });

    it('keeps it through a publish, an opening for donations and a pause', async () => {
      // Not featured: it is public for a moment, and must not move the homepage.
      const f = await fixture({ featured: false, status: 'draft' });
      const { editFingerprint } = await open(f.id);

      const steps: [string, object][] = [
        ['publish', {}],
        ['activate', {}],
        ['pause', { reason: 'Paused by the campaign edits suite.' }],
      ];
      try {
        for (const [route, body] of steps) {
          await request(server)
            .post(`${PREFIX}/admin/campaigns/${f.id}/${route}`)
            .set(auth())
            .send(body)
            .expect(200);
          expect((await open(f.id)).editFingerprint).toBe(editFingerprint);
        }

        const response = await save(
          f.id,
          fromForm(f, editFingerprint, { description: 'Edited while paused.' }),
        );
        expect(response.status).toBe(200);
      } finally {
        // Off the public site again at once.
        await db().execute(sql`UPDATE campaigns SET status = 'archived' WHERE id = ${f.id}::uuid`);
      }
    });

    it('leaves it out of the public campaign page and the public list', async () => {
      // Not featured: it is public for a moment, and must not move the homepage.
      const f = await fixture({ featured: false, status: 'draft' });
      await db().execute(sql`
        UPDATE campaigns SET status = 'active', published_at = now() WHERE id = ${f.id}::uuid
      `);
      try {
        const list = await request(server)
          .get(`${PREFIX}/campaigns?programSlug=${RUN}-programme&limit=100`)
          .expect(200);
        const items = (list.body as Envelope<{ items: Record<string, unknown>[] }>).data!.items;
        expect(items.map((item) => item.slug)).toContain(f.slug);
        for (const item of items) expect(item).not.toHaveProperty('editFingerprint');

        const page = await request(server).get(`${PREFIX}/campaigns/${f.slug}`).expect(200);
        const campaign = (page.body as Envelope<Record<string, unknown>>).data!;
        expect(campaign.title).toBe(f.form.title);
        expect(campaign).not.toHaveProperty('editFingerprint');
      } finally {
        await db().execute(sql`UPDATE campaigns SET status = 'archived' WHERE id = ${f.id}::uuid`);
      }
    });
  });

  // =========================================================================
  describe('saving', () => {
    it('saves from a fresh fingerprint and returns the one the next open gives', async () => {
      // With a URL rename: the form no longer sends one (2026-11-29), but the
      // API still takes it from other clients, with the slug history as before.
      const f = await fixture();
      const { editFingerprint } = await open(f.id);
      const audits = await updateAudits(f.id);
      const renamed = `${f.slug}-renamed`;

      const response = await save(
        f.id,
        fromForm(f, editFingerprint, {
          title: `${f.form.title} (saved)`,
          slug: renamed,
          galleryMediaIds: [images[1]!.id, images[0]!.id, images[2]!.id],
          presetAmounts: [100, 200],
          beneficiaryTarget: 300,
          featuredOrder: 3,
        }),
      );

      expect(response.status).toBe(200);
      const saved = (response.body as Envelope<Opened & { slug: string }>).data!;
      expect(saved.title).toBe(`${f.form.title} (saved)`);
      expect(saved.slug).toBe(renamed);
      expect(saved.editFingerprint).toMatch(FINGERPRINT);
      expect(saved.editFingerprint).not.toBe(editFingerprint);
      expect((await open(f.id)).editFingerprint).toBe(saved.editFingerprint);
      expect(await gallery(f.id)).toEqual([images[1]!.id, images[0]!.id, images[2]!.id]);

      // The slug history and the audit trail, as before: one retired slug, one
      // update row, and the fingerprint is not part of what was saved.
      expect(await retiredSlugs(f.id)).toEqual([f.slug]);
      expect(await updateAudits(f.id)).toBe(audits + 1);
      const audited = await one(sql`
        SELECT new_values FROM audit_logs
         WHERE action = 'campaign.update' AND entity_id = ${f.id}::uuid
         ORDER BY created_at DESC LIMIT 1
      `);
      const newValues = audited.new_values as Record<string, unknown>;
      expect(newValues).toMatchObject({ title: `${f.form.title} (saved)`, slug: renamed });
      expect(newValues).not.toHaveProperty('expectedFingerprint');
    });

    it('refuses the second of two saves from the same opened form, and writes nothing of it', async () => {
      const f = await fixture();
      const { editFingerprint } = await open(f.id);
      const audits = await updateAudits(f.id);

      const first = await save(
        f.id,
        fromForm(f, editFingerprint, { title: `${f.form.title} (first)`, description: 'First.' }),
      );
      expect(first.status).toBe(200);

      const second = await save(
        f.id,
        fromForm(f, editFingerprint, {
          title: `${f.form.title} (second)`,
          description: 'Second.',
          slug: `${f.slug}-second`,
          galleryMediaIds: [images[3]!.id],
        }),
      );
      expect(second.status).toBe(409);
      expect(errorCode(second.body as Envelope)).toBe('STALE_EDIT');
      expect((second.body as Envelope).error?.message).toBe(STALE);

      // Nothing of the second save: not its fields, its slug or its gallery,
      // and no second update in the audit trail.
      const row = await stored(f.id);
      expect(row.title).toBe(`${f.form.title} (first)`);
      expect(row.description).toBe('First.');
      expect(row.slug).toBe(f.slug);
      expect(await gallery(f.id)).toEqual([images[0]!.id, images[1]!.id]);
      expect(await retiredSlugs(f.id)).toEqual([]);
      expect(await updateAudits(f.id)).toBe(audits + 1);

      // Opened again, the same change saves.
      const reopened = await open(f.id);
      const again = await save(
        f.id,
        fromForm(f, reopened.editFingerprint, {
          title: `${f.form.title} (second)`,
          description: 'Second.',
        }),
      );
      expect(again.status).toBe(200);
      expect((await stored(f.id)).description).toBe('Second.');
    });

    it('lets exactly one of two simultaneous saves through', async () => {
      const f = await fixture();
      const { editFingerprint } = await open(f.id);
      const audits = await updateAudits(f.id);
      const titles = [`${f.form.title} (left)`, `${f.form.title} (right)`];

      const responses = await Promise.all(
        titles.map((title) => save(f.id, fromForm(f, editFingerprint, { title })).then((r) => r)),
      );

      expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
      const winner = responses.findIndex((response) => response.status === 200);
      expect(errorCode(responses[1 - winner]!.body as Envelope)).toBe('STALE_EDIT');
      expect((await stored(f.id)).title).toBe(titles[winner]);
      expect(await updateAudits(f.id)).toBe(audits + 1);
    });

    it('still saves when a colleague changed only what the form does not show', async () => {
      const f = await fixture();
      const { editFingerprint } = await open(f.id);

      await db().execute(sql`
        UPDATE campaigns
           SET city = 'Dumka', meta_description = 'Written elsewhere.',
               internal_notes = 'A note.', stop_at_goal = true,
               support_provides = 'Their support.', short_description = 'Their summary.',
               slug = ${`${f.slug}-theirs`}, updated_at = now()
         WHERE id = ${f.id}::uuid
      `);
      expect((await open(f.id)).editFingerprint).toBe(editFingerprint);

      const response = await save(f.id, fromForm(f, editFingerprint, { description: 'Edited.' }));
      expect(response.status).toBe(200);
      const row = await stored(f.id);
      expect(row.description).toBe('Edited.');
      // The form never sends these, so its save left them as the colleague set them.
      expect(row.city).toBe('Dumka');
      expect(row.meta_description).toBe('Written elsewhere.');
      expect(row.internal_notes).toBe('A note.');
      // "What will your support provide?", "URL" and "Short description" left
      // the form on 2026-11-29 (owner: "remove this section"; "remove this from
      // admin side i dont want this"): out of the fingerprint, and kept as stored.
      expect(row.support_provides).toBe('Their support.');
      expect(row.short_description).toBe('Their summary.');
      expect(row.slug).toBe(`${f.slug}-theirs`);
    });

    /*
      EVERY field the form posts, changed alone by a colleague, refuses a form
      opened before. So no field can drop out of the fingerprint unnoticed: a
      stale save of that one field would put the old value back silently.
      Each value is read back as text, so every type compares the same way.
    */
    const eachFormField: [keyof Form, string, (f: Fixture) => SQL][] = [
      ['title', 'title', (f) => sql`${`${f.form.title} (theirs)`}`],
      ['programId', 'program_id', () => sql`NULL`],
      ['coverImage', 'cover_image', () => sql`${images[1]!.url}`],
      ['description', 'description', () => sql`${'Their description.'}`],
      ['videoUrl', 'video_url', () => sql`${'https://video.test.invalid/theirs.mp4'}`],
      ['location', 'location', () => sql`${'Dumka'}`],
      ['state', 'state', () => sql`${'Bihar'}`],
      ['fundraisingGoal', 'fundraising_goal', () => sql`60000000`],
      ['beneficiaryTarget', 'beneficiary_target', () => sql`300`],
      ['presetAmounts', 'preset_amounts', () => sql`'[700]'::jsonb`],
      ['isFeatured', 'is_featured', () => sql`false`],
      ['featuredOrder', 'featured_order', () => sql`8`],
    ];

    it('names every field the form posts, besides the gallery, in the case list below', () => {
      const posted: (keyof Form)[] = Object.keys({
        title: 0,
        programId: 0,
        coverImage: 0,
        description: 0,
        videoUrl: 0,
        galleryMediaIds: 0,
        location: 0,
        state: 0,
        fundraisingGoal: 0,
        beneficiaryTarget: 0,
        presetAmounts: 0,
        isFeatured: 0,
        featuredOrder: 0,
      } satisfies Record<keyof Form, 0>) as (keyof Form)[];
      expect(eachFormField.map(([field]) => field).sort()).toEqual(
        posted.filter((field) => field !== 'galleryMediaIds').sort(),
      );
    });

    it.each(eachFormField)(
      'refuses a form opened before a colleague changed only %s, keeping their value',
      async (_field, column, theirs) => {
        const f = await fixture();
        const { editFingerprint } = await open(f.id);
        const value = async () =>
          (
            await one(sql`
              SELECT ${sql.identifier(column)}::text AS value FROM campaigns WHERE id = ${f.id}::uuid
            `)
          ).value;
        const original = await value();

        await db().execute(sql`
          UPDATE campaigns SET ${sql.identifier(column)} = ${theirs(f)} WHERE id = ${f.id}::uuid
        `);
        const changed = await value();
        expect(changed).not.toEqual(original);
        expect((await open(f.id)).editFingerprint).not.toBe(editFingerprint);

        // The form as it was opened, every field as it showed them.
        const response = await save(f.id, fromForm(f, editFingerprint));
        expect(response.status).toBe(409);
        expect(errorCode(response.body as Envelope)).toBe('STALE_EDIT');
        expect(await value()).toEqual(changed);
      },
    );

    it('agrees with itself whatever the case of the id in the address', async () => {
      const f = await fixture();
      const upper = f.id.toUpperCase();
      expect(upper).not.toBe(f.id);

      // Opened at an upper-case address; saved to the id the form gets back.
      const opened = await open(upper);
      expect(opened.editFingerprint).toBe((await open(f.id)).editFingerprint);
      const first = await save(
        f.id,
        fromForm(f, opened.editFingerprint, { description: 'Opened upper-case.' }),
      );
      expect(first.status).toBe(200);

      // And the other way round, with the fingerprint the save returns.
      const reopened = await open(f.id);
      const second = await save(
        upper,
        fromForm(f, reopened.editFingerprint, { description: 'Saved upper-case.' }),
      );
      expect(second.status).toBe(200);
      expect((second.body as Envelope<Opened>).data!.editFingerprint).toBe(
        (await open(f.id)).editFingerprint,
      );
      expect((await stored(f.id)).description).toBe('Saved upper-case.');
    });

    it.each<[string, (f: Fixture) => Promise<void>]>([
      [
        'an image was added',
        async (f) => {
          await request(server)
            .post(`${PREFIX}/admin/campaigns/${f.id}/gallery`)
            .set(auth())
            .send({ mediaId: images[2]!.id })
            .expect(201);
        },
      ],
      [
        'the images were reordered',
        async (f) => {
          await request(server)
            .put(`${PREFIX}/admin/campaigns/${f.id}/gallery/order`)
            .set(auth())
            .send({ ids: (await galleryItems(f.id)).reverse() })
            .expect(200);
        },
      ],
      [
        'one image was moved by its own order',
        async (f) => {
          const [, second] = await galleryItems(f.id);
          await request(server)
            .patch(`${PREFIX}/admin/campaigns/${f.id}/gallery/${second}`)
            .set(auth())
            .send({ displayOrder: 1 })
            .expect(200);
        },
      ],
      [
        'an image was removed',
        async (f) => {
          const [, second] = await galleryItems(f.id);
          await request(server)
            .delete(`${PREFIX}/admin/campaigns/${f.id}/gallery/${second}`)
            .set(auth())
            .expect(200);
        },
      ],
    ])(
      'refuses a save from a form opened before %s through the gallery routes, leaving the gallery as that left it',
      async (_label, change) => {
        const f = await fixture();
        const { editFingerprint } = await open(f.id);
        await change(f);
        const changed = await gallery(f.id);
        expect(changed).not.toEqual(f.form.galleryMediaIds);

        // The form still holds the gallery it was opened with; saved, it
        // would have put that back.
        const response = await save(
          f.id,
          fromForm(f, editFingerprint, { title: `${f.form.title} (stale)` }),
        );
        expect(response.status).toBe(409);
        expect(errorCode(response.body as Envelope)).toBe('STALE_EDIT');
        expect(await gallery(f.id)).toEqual(changed);
        expect((await stored(f.id)).title).toBe(f.form.title);
      },
    );

    it('returns the fingerprint of what it wrote, never of a save that landed just after it', async () => {
      const f = await fixture();
      const { editFingerprint } = await open(f.id);
      const mine = `${f.form.title} (mine)`;
      const theirs = `${f.form.title} (theirs, a moment later)`;

      // A colleague's save lands after this one commits and before its
      // response is put together: the audit row is written in between.
      const audit = app.get(AuditService);
      const record = audit.record.bind(audit);
      const spy = vi.spyOn(audit, 'record').mockImplementation(async (entry) => {
        if (entry.action === 'campaign.update' && entry.entityId === f.id) {
          await db().execute(sql`UPDATE campaigns SET title = ${theirs} WHERE id = ${f.id}::uuid`);
        }
        return record(entry);
      });
      let response: Awaited<ReturnType<typeof save>>;
      try {
        response = await save(f.id, fromForm(f, editFingerprint, { title: mine }));
      } finally {
        spy.mockRestore();
      }
      expect(response.status).toBe(200);
      const returned = (response.body as Envelope<Opened>).data!.editFingerprint;

      // The form, still showing "mine", must not save over "theirs"…
      const next = await save(
        f.id,
        fromForm(f, returned, { title: mine, description: 'Mine again.' }),
      );
      expect(next.status).toBe(409);
      expect((await stored(f.id)).title).toBe(theirs);

      // …because what it was given is exactly the fingerprint of what it saved.
      await db().execute(sql`UPDATE campaigns SET title = ${mine} WHERE id = ${f.id}::uuid`);
      expect((await open(f.id)).editFingerprint).toBe(returned);
    });

    it('writes the campaign and its gallery together, or neither', async () => {
      const f = await fixture();
      const { editFingerprint } = await open(f.id);

      // The first two images dropped, a third added, then one that is not in
      // the library. Since 2026-11-28 the save refuses it (422 on
      // `galleryMediaIds`, campaign-media.spec) inside the same transaction
      // as the row and the rest of the gallery, so neither is written.
      const response = await save(
        f.id,
        fromForm(f, editFingerprint, {
          title: `${f.form.title} (half saved?)`,
          galleryMediaIds: [images[2]!.id, randomUUID()],
        }),
      );
      expect(response.ok).toBe(false);
      expect((response.body as Envelope).success).toBe(false);

      expect((await stored(f.id)).title).toBe(f.form.title);
      expect(await gallery(f.id)).toEqual([images[0]!.id, images[1]!.id]);
      expect((await open(f.id)).editFingerprint).toBe(editFingerprint);
    });
  });

  // =========================================================================
  describe('a save that waits behind another', () => {
    it('is refused when the save it waited for changed a field the form shows', async () => {
      const f = await fixture();
      const { editFingerprint } = await open(f.id);
      const audits = await updateAudits(f.id);
      const theirs = `${f.form.title} (theirs)`;

      const holder = holdCampaign(f.id, async (tx) => {
        await tx.execute(sql`UPDATE campaigns SET title = ${theirs} WHERE id = ${f.id}::uuid`);
      });
      let pending: Promise<request.Response>;
      try {
        const pid = await holder.locked;
        // Opened with the CURRENT fingerprint: only a comparison made under
        // the lock, after the colleague's commit, can refuse it.
        pending = save(
          f.id,
          fromForm(f, editFingerprint, { title: `${f.form.title} (mine)` }),
        ).then((r) => r);
        await waitUntilQueuedBehind(pid);
      } finally {
        holder.release();
        await holder.done;
      }

      const response = await pending;
      expect(response.status).toBe(409);
      expect(errorCode(response.body as Envelope)).toBe('STALE_EDIT');
      expect((await stored(f.id)).title).toBe(theirs);
      expect(await gallery(f.id)).toEqual([images[0]!.id, images[1]!.id]);
      expect(await updateAudits(f.id)).toBe(audits);
    });

    it('answers 404 when the campaign is deleted while the save waits', async () => {
      const f = await fixture();
      const { editFingerprint } = await open(f.id);

      const holder = holdCampaign(f.id, async (tx) => {
        await tx.execute(sql`UPDATE campaigns SET deleted_at = now() WHERE id = ${f.id}::uuid`);
      });
      let pending: Promise<request.Response>;
      try {
        const pid = await holder.locked;
        pending = save(
          f.id,
          fromForm(f, editFingerprint, { title: `${f.form.title} (too late)` }),
        ).then((r) => r);
        await waitUntilQueuedBehind(pid);
      } finally {
        holder.release();
        await holder.done;
      }

      const response = await pending;
      expect(response.status).toBe(404);
      expect(errorCode(response.body as Envelope)).toBe('NOT_FOUND');
      expect((await stored(f.id)).title).toBe(f.form.title);
    });

    it('answers 409 CONFLICT after five seconds behind another save, writing nothing', async () => {
      const f = await fixture();
      const { editFingerprint } = await open(f.id);
      const body = fromForm(f, editFingerprint, { title: `${f.form.title} (waited)` });

      const holder = holdCampaign(f.id);
      await holder.locked;
      try {
        const started = Date.now();
        const response = await save(f.id, body);
        expect(response.status).toBe(409);
        expect(errorCode(response.body as Envelope)).toBe('CONFLICT');
        expect((response.body as Envelope).error?.message).toBe(BUSY);
        expect(Date.now() - started).toBeLessThan(9_000);
      } finally {
        holder.release();
        await holder.done;
      }

      expect((await stored(f.id)).title).toBe(f.form.title);
      // Nothing was saved, so the same form saves once the other save is done.
      expect((await save(f.id, body)).status).toBe(200);
    }, 30_000);
  });

  // =========================================================================
  describe('refusals at the edge', () => {
    it.each<[string, unknown]>([
      ['an empty', ''],
      ['a short', 'abc'],
      ['a one-character-too-long', 'A'.repeat(44)],
      ['a padded', `${'A'.repeat(42)}=`],
      ['a non-base64url', `${'A'.repeat(42)}+`],
      ['a null', null],
      ['a numeric', 12345],
    ])(
      'refuses %s fingerprint with 422 and writes nothing',
      async (_label, expectedFingerprint) => {
        const f = await fixture();
        const response = await save(
          f.id,
          fromForm(f, expectedFingerprint, { title: `${f.form.title} (malformed)` }),
        );
        expect(response.status).toBe(422);
        expect(errorCode(response.body as Envelope)).toBe('VALIDATION_FAILED');
        expect(JSON.stringify((response.body as Envelope).error?.details)).toContain(
          'expectedFingerprint',
        );
        expect((await stored(f.id)).title).toBe(f.form.title);
      },
    );

    it('refuses a well-formed fingerprint it never issued, and one of another campaign', async () => {
      const f = await fixture();
      const other = await fixture();

      const forged = await save(
        f.id,
        fromForm(f, 'A'.repeat(43), { title: `${f.form.title} (forged)` }),
      );
      expect(forged.status).toBe(409);
      expect(errorCode(forged.body as Envelope)).toBe('STALE_EDIT');

      const borrowed = await save(
        f.id,
        fromForm(f, (await open(other.id)).editFingerprint, { title: `${f.form.title} (other)` }),
      );
      expect(borrowed.status).toBe(409);
      expect(errorCode(borrowed.body as Envelope)).toBe('STALE_EDIT');

      expect((await stored(f.id)).title).toBe(f.form.title);
    });

    it('still saves a request that sends no fingerprint (scripts, older pages)', async () => {
      const f = await fixture();
      const response = await save(f.id, { description: 'Saved by a script.' });
      expect(response.status).toBe(200);
      expect((response.body as Envelope<Opened>).data!.editFingerprint).toMatch(FINGERPRINT);
      expect((await stored(f.id)).description).toBe('Saved by a script.');
    });

    it('treats a fingerprint alone as nothing to update', async () => {
      const f = await fixture();
      const { editFingerprint } = await open(f.id);
      const response = await save(f.id, { expectedFingerprint: editFingerprint });
      expect(response.status).toBe(422);
      expect(errorCode(response.body as Envelope)).toBe('VALIDATION_FAILED');
    });

    it('answers 404, not 409, for a campaign deleted since the form was opened', async () => {
      const f = await fixture();
      const { editFingerprint } = await open(f.id);
      await db().execute(sql`UPDATE campaigns SET deleted_at = now() WHERE id = ${f.id}::uuid`);

      const response = await save(
        f.id,
        fromForm(f, editFingerprint, { title: `${f.form.title} (deleted)` }),
      );
      expect(response.status).toBe(404);
      expect(errorCode(response.body as Envelope)).toBe('NOT_FOUND');
      expect((await stored(f.id)).title).toBe(f.form.title);
    });
  });

  // =========================================================================
  describe('the gallery routes take the campaign’s lock before any gallery row', () => {
    const gallerySteps: [string, (f: Fixture) => Promise<request.Response>][] = [
      [
        'add',
        (f) =>
          request(server)
            .post(`${PREFIX}/admin/campaigns/${f.id}/gallery`)
            .set(auth())
            .send({ mediaId: images[2]!.id })
            .then((r) => r),
      ],
      [
        'reorder',
        async (f) =>
          request(server)
            .put(`${PREFIX}/admin/campaigns/${f.id}/gallery/order`)
            .set(auth())
            .send({ ids: (await galleryItems(f.id)).reverse() })
            .then((r) => r),
      ],
      [
        'edit an item',
        async (f) =>
          request(server)
            .patch(`${PREFIX}/admin/campaigns/${f.id}/gallery/${(await galleryItems(f.id))[1]}`)
            .set(auth())
            .send({ displayOrder: 1 })
            .then((r) => r),
      ],
      [
        'remove',
        async (f) =>
          request(server)
            .delete(`${PREFIX}/admin/campaigns/${f.id}/gallery/${(await galleryItems(f.id))[1]}`)
            .set(auth())
            .then((r) => r),
      ],
    ];

    /**
     * What each route may hold while it waits for the campaign: nothing of
     * the gallery, ever. The add names a library image, so since 2026-11-28
     * it holds that image's share lock already (THE ORDER: image rows, then
     * the campaign, then gallery rows; campaign-media.spec proves the order).
     */
    const heldWhileWaiting: Record<string, string[]> = {
      add: ['media'],
      reorder: [],
      'edit an item': [],
      remove: [],
    };

    /*
      The holder takes FOR NO KEY UPDATE, so the route waits only if it locks
      the campaign row itself: the share lock an INSERT's foreign-key check
      takes on the campaign does not wait for it (with FOR UPDATE, an add
      that never locked the campaign would still queue). And while it waits,
      it holds no lock on the gallery table: the campaign lock comes before
      any gallery row, the one order every writer keeps, so it cannot
      deadlock with a save writing the gallery. (The add's lock on its image
      comes before the campaign in that same order.)
    */
    it.each(gallerySteps)(
      'waits to %s until a campaign save in progress commits, locking the campaign before the gallery',
      async (label, step) => {
        const f = await fixture();
        const items = await galleryItems(f.id);
        const holder = holdCampaign(f.id, undefined, { mode: 'FOR NO KEY UPDATE' });
        let pending: Promise<request.Response>;
        try {
          const pid = await holder.locked;
          pending = step(f);
          const waiting = await waitUntilQueuedBehind(pid);
          // The gallery routes' own lock, FOR NO KEY UPDATE since 2026-11-28.
          expect(waiting.query).toMatch(
            /^select "id" from "campaigns" where .* for no key update$/,
          );
          expect(await galleryTablesLockedBy(waiting.pid)).toEqual(heldWhileWaiting[label]);
          // Nothing of the gallery has changed while the save holds the campaign.
          expect(await galleryItems(f.id)).toEqual(items);
        } finally {
          // Released even when the step did not queue, so cleanup is never blocked.
          holder.release();
          await holder.done;
        }

        const response = await pending;
        expect(response.status).toBeLessThan(300);
        expect(await galleryItems(f.id)).not.toEqual(items);
      },
    );

    it.each(gallerySteps)(
      'answers 404 to %s on a deleted campaign, changing nothing',
      async (_label, step) => {
        const f = await fixture();
        const items = await galleryItems(f.id);
        await db().execute(sql`UPDATE campaigns SET deleted_at = now() WHERE id = ${f.id}::uuid`);

        const response = await step(f);
        expect(response.status).toBe(404);
        expect(errorCode(response.body as Envelope)).toBe('NOT_FOUND');
        expect(await galleryItems(f.id)).toEqual(items);
      },
    );

    it('takes turns with a campaign save at the same moment, failing neither with a 500', async () => {
      const f = await fixture();
      const { editFingerprint } = await open(f.id);
      const items = await galleryItems(f.id);

      const [saved, reordered, added] = await Promise.all([
        save(
          f.id,
          fromForm(f, editFingerprint, { galleryMediaIds: [images[1]!.id, images[0]!.id] }),
        ).then((r) => r),
        request(server)
          .put(`${PREFIX}/admin/campaigns/${f.id}/gallery/order`)
          .set(auth())
          .send({ ids: [...items].reverse() })
          .then((r) => r),
        request(server)
          .post(`${PREFIX}/admin/campaigns/${f.id}/gallery`)
          .set(auth())
          .send({ mediaId: images[3]!.id })
          .then((r) => r),
      ]);

      // Whichever order they ran in: the save lands or is refused as stale,
      // the reorder lands or no longer names the whole gallery, the image is
      // added — and nothing fails on a lock.
      expect([200, 409]).toContain(saved.status);
      expect([200, 422]).toContain(reordered.status);
      expect(added.status).toBe(201);
      const final = await gallery(f.id);
      expect([...final].sort()).toEqual([images[0]!.id, images[1]!.id, images[3]!.id].sort());
    });
  });

  // =========================================================================
  describe('the homepage hero slides: chosen on each campaign (owner, 2026-12-03)', () => {
    const heroOf = async (id: string) =>
      (await one(sql`SELECT is_hero, hero_order FROM campaigns WHERE id = ${id}::uuid`)) as {
        is_hero: boolean;
        hero_order: number | null;
      };
    const heroesNow = async () =>
      (await db().execute(sql`SELECT id FROM campaigns WHERE is_hero ORDER BY id`)).rows.map(
        (row) => row.id as string,
      );
    async function setHero(f: Fixture, isHero: boolean, heroOrder: number | null = null) {
      const { editFingerprint } = await open(f.id);
      return save(f.id, { ...fromForm(f, editFingerprint), isHero, heroOrder });
    }
    const heroSlugsOnSite = async () =>
      (
        (await request(server).get(`${PREFIX}/campaigns?hero=true&status=all`).expect(200))
          .body as Envelope<{ items: { slug: string }[] }>
      ).data!.items.map((item) => item.slug);

    it('lets several campaigns be slides at once, and touches no other campaign', async () => {
      const before = await heroesNow();
      const a = await fixture({ featured: false });
      const b = await fixture({ featured: false });

      expect((await setHero(a, true, 2)).status).toBe(200);
      expect((await setHero(b, true, 1)).status).toBe(200);

      expect(await heroOf(a.id)).toEqual({ is_hero: true, hero_order: 2 });
      expect(await heroOf(b.id)).toEqual({ is_hero: true, hero_order: 1 });
      // Every campaign that was a slide before still is.
      expect(await heroesNow()).toEqual([...before, a.id, b.id].sort());
    });

    it('takes a campaign off when unticked, with its slide order', async () => {
      const a = await fixture({ featured: false });
      expect((await setHero(a, true, 3)).status).toBe(200);
      expect((await setHero(a, false, null)).status).toBe(200);
      expect(await heroOf(a.id)).toEqual({ is_hero: false, hero_order: null });
    });

    it('refuses a hero flag or slide order of the wrong kind, and saves nothing', async () => {
      const a = await fixture({ featured: false });
      const { editFingerprint } = await open(a.id);
      for (const wrong of [
        { isHero: 'yes' },
        { isHero: true, heroOrder: -1 },
        { isHero: true, heroOrder: 1.5 },
        { isHero: true, heroOrder: 10_000 },
      ]) {
        expect((await save(a.id, { ...fromForm(a, editFingerprint), ...wrong })).status).toBe(422);
      }
      expect(await heroOf(a.id)).toEqual({ is_hero: false, hero_order: null });
    });

    it('gives the public site the slides in their order: numbered first, then the newest', async () => {
      const a = await fixture({ featured: false });
      const b = await fixture({ featured: false });
      const c = await fixture({ featured: false });
      const mine = [a, b, c].map((f) => f.slug);
      expect((await setHero(a, true, 2)).status).toBe(200);
      expect((await setHero(b, true, 1)).status).toBe(200);
      expect((await setHero(c, true, null)).status).toBe(200);
      try {
        await db().execute(sql`
          UPDATE campaigns SET status = 'active', published_at = now()
           WHERE id IN (${a.id}::uuid, ${b.id}::uuid, ${c.id}::uuid)
        `);
        const order = (await heroSlugsOnSite()).filter((slug) => mine.includes(slug));
        expect(order).toEqual([b.slug, a.slug, c.slug]);
      } finally {
        await db().execute(sql`
          UPDATE campaigns SET status = 'archived'
           WHERE id IN (${a.id}::uuid, ${b.id}::uuid, ${c.id}::uuid)
        `);
      }
    });

    it('never gives the public site a slide that is not public', async () => {
      const draft = await fixture({ featured: false, status: 'draft' });
      const archived = await fixture({ featured: false });
      expect((await setHero(draft, true, 1)).status).toBe(200);
      expect((await setHero(archived, true, 1)).status).toBe(200);
      const shown = await heroSlugsOnSite();
      expect(shown).not.toContain(draft.slug);
      expect(shown).not.toContain(archived.slug);
    });

    it('refuses a value for hero other than true on the public list', async () => {
      expect((await request(server).get(`${PREFIX}/campaigns?hero=false`)).status).toBe(422);
    });
  });
});
