import { randomUUID } from 'node:crypto';

import type { INestApplication } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { campaignStorySummary } from '@sailent/validation';

import { DATABASE } from '../src/modules/database/database.module.js';
import {
  PREFIX,
  TEST_PASSWORD,
  TEST_USERS,
  createTestApp,
  devTotpCode,
  type Envelope,
} from './harness.js';

/** Every fixture's slug starts with this, so cleanup touches nothing else. */
const RUN = `csum-${randomUUID().slice(0, 8)}`;

/** A word only the story holds, and one only the old short description holds. */
const STORY_WORD = `kestrel${RUN.slice(5)}`;
const CHAPTER_WORD = `osprey${RUN.slice(5)}`;
const OLD_WORD = `heron${RUN.slice(5)}`;
/** Words only in an image of the story: its description, and its address. */
const ALT_WORD = `plover${RUN.slice(5)}`;
const ADDRESS_WORD = `curlew${RUN.slice(5)}`;

const STORY = [
  `Every evening Meena walks to the community centre, where ${STORY_WORD} classes run for three hours.`,
  '',
  'She is the first in her family to finish school, and **the course** changes what she can earn.',
  '',
  '## What the course gives her',
  '',
  `Twelve weeks of evening classes and a mentor (${CHAPTER_WORD}).`,
  '',
  `![Meena at the centre, ${ALT_WORD}](https://media.test.invalid/${ADDRESS_WORD}.webp)`,
].join('\r\n');

const OLD_SHORT_DESCRIPTION = `Typed before the field went: ${OLD_WORD}.`;

/**
 * A campaign's `shortDescription`, in every public answer, is the first lines
 * of its story (owner, 2026-11-29: the "Short description" field left the
 * admin form, "remove this from admin side i dont want this", and the owner
 * chose "Story's first lines" wherever it showed). What was typed before stays
 * stored, and is neither shown nor searched. Publishing no longer needs it.
 */
describe('A campaign’s summary is its story’s first lines (integration)', () => {
  let app: INestApplication;
  let server: Parameters<typeof request>[0];
  let admin: string;
  let programId: string;
  const programSlug = `${RUN}-programme`;
  const slug = `${RUN}-story`;
  const summary = campaignStorySummary(STORY)!;
  /** Campaigns whose URL does not start with RUN (made from non-Latin titles). */
  const unprefixed: string[] = [];

  type Rows = { rows: Record<string, unknown>[] };
  const db = () => app.get<{ db: { execute(query: unknown): Promise<Rows> } }>(DATABASE).db;
  const one = async (query: unknown) => (await db().execute(query)).rows[0]!;
  const auth = () => ({ Authorization: `Bearer ${admin}` });

  beforeAll(async () => {
    app = await createTestApp();
    server = app.getHttpServer();

    const login = await request(server)
      .post(`${PREFIX}/auth/staff/login`)
      .send({ email: TEST_USERS.superAdmin, password: TEST_PASSWORD, totpCode: devTotpCode() });
    admin = (login.body as Envelope<{ accessToken: string }>).data!.accessToken;

    // A published programme of the suite's own, so its page lists only this suite's campaign.
    programId = (
      await one(sql`
        INSERT INTO programs (title, slug, short_description, status)
        VALUES (${`Summary ${RUN}`}, ${programSlug}, 'A programme of the summary suite.', 'published')
        RETURNING id
      `)
    ).id as string;

    await db().execute(sql`
      INSERT INTO campaigns (
        title, slug, program_id, short_description, description, fundraising_goal, status
      ) VALUES (
        ${`Summary ${RUN}`}, ${slug}, ${programId}::uuid, ${OLD_SHORT_DESCRIPTION}, ${STORY},
        5000000, 'active'
      )
    `);
  }, 60_000);

  afterAll(async () => {
    for (const id of unprefixed) {
      await db().execute(sql`DELETE FROM campaigns WHERE id = ${id}::uuid`);
    }
    const mine = sql`(SELECT id FROM campaigns WHERE slug LIKE ${`${RUN}%`})`;
    await db().execute(
      sql`DELETE FROM slug_history WHERE entity_type = 'campaign' AND entity_id IN ${mine}`,
    );
    await db().execute(sql`DELETE FROM campaigns WHERE slug LIKE ${`${RUN}%`}`);
    await db().execute(sql`DELETE FROM programs WHERE slug LIKE ${`${RUN}%`}`);
    await app?.close();
  });

  it('is what the rule makes of this story: its opening, in plain words', () => {
    expect(summary).toMatch(/^Every evening Meena walks to the community centre/);
    expect(summary).not.toContain('**');
    expect(summary).not.toContain(CHAPTER_WORD);
  });

  it('is the campaign page’s `shortDescription`, never the text typed before', async () => {
    const response = await request(server).get(`${PREFIX}/campaigns/${slug}`).expect(200);
    const data = (response.body as Envelope<{ shortDescription: string | null }>).data!;
    expect(data.shortDescription).toBe(summary);
    expect(JSON.stringify(response.body)).not.toContain(OLD_WORD);
  });

  it('is each listed campaign’s, found by its story or its old text, never showing the old text', async () => {
    const found = await request(server).get(`${PREFIX}/campaigns?q=${STORY_WORD}`).expect(200);
    const items = (found.body as Envelope<{ items: Record<string, unknown>[] }>).data!.items;
    expect(items.map((item) => item.slug)).toEqual([slug]);
    expect(items[0]!.shortDescription).toBe(summary);
    // The story itself does not travel with a list: only its first lines.
    expect(items[0]).not.toHaveProperty('storyStart');
    expect(items[0]).not.toHaveProperty('description');

    // A word further into the story finds it too.
    const deeper = await request(server).get(`${PREFIX}/campaigns?q=${CHAPTER_WORD}`).expect(200);
    expect(
      (deeper.body as Envelope<{ items: { slug: string }[] }>).data!.items.map((i) => i.slug),
    ).toEqual([slug]);

    // The short description typed before the field went still FINDS the
    // campaign — as it always did ("school" finds the school kits) — but is
    // never what the list shows.
    const old = await request(server).get(`${PREFIX}/campaigns?q=${OLD_WORD}`).expect(200);
    const oldItems = (old.body as Envelope<{ items: { slug: string; shortDescription: string }[] }>)
      .data!.items;
    expect(oldItems.map((item) => item.slug)).toEqual([slug]);
    expect(oldItems[0]!.shortDescription).toBe(summary);
    expect(JSON.stringify(old.body)).not.toContain(OLD_WORD);
  });

  it('is what the programme page lists for it', async () => {
    const response = await request(server).get(`${PREFIX}/programs/${programSlug}`).expect(200);
    const listed = (response.body as Envelope<{ campaigns: Record<string, unknown>[] }>).data!
      .campaigns;
    expect(listed.map((campaign) => campaign.slug)).toEqual([slug]);
    expect(listed[0]!.shortDescription).toBe(summary);
    expect(listed[0]).not.toHaveProperty('storyStart');
  });

  it('is the site search’s excerpt, found by its story or its old text, never showing the old text', async () => {
    const response = await request(server).get(`${PREFIX}/search?q=${STORY_WORD}`).expect(200);
    const results = (
      response.body as Envelope<{ results: { type: string; title: string; excerpt: string }[] }>
    ).data!.results.filter((result) => result.type === 'campaign');
    expect(results).toEqual([
      expect.objectContaining({ title: `Summary ${RUN}`, excerpt: summary }),
    ]);

    const old = await request(server).get(`${PREFIX}/search?q=${OLD_WORD}`).expect(200);
    expect(
      (old.body as Envelope<{ results: { title: string; excerpt: string }[] }>).data!.results,
    ).toEqual([expect.objectContaining({ title: `Summary ${RUN}`, excerpt: summary })]);
    // The response echoes the query itself; the results never hold the old text.
    expect(
      JSON.stringify((old.body as Envelope<{ results: unknown[] }>).data!.results),
    ).not.toContain(OLD_WORD);
  });

  it('lets the admin list find a campaign by a word of its story or its old text', async () => {
    const slugsFor = async (query: string) =>
      (
        (await request(server).get(`${PREFIX}/admin/campaigns?${query}`).set(auth()).expect(200))
          .body as Envelope<{ items: { slug: string }[] }>
      ).data!.items.map((item) => item.slug);

    expect(await slugsFor(`q=${CHAPTER_WORD}`)).toEqual([slug]);
    expect(await slugsFor(`q=${OLD_WORD}`)).toEqual([slug]);
    // The admin preview's exact look-up by URL.
    expect(await slugsFor(`slug=${slug}&status=all`)).toEqual([slug]);
    expect(await slugsFor(`slug=${RUN}&status=all`)).toEqual([]);
  });

  it('searches an image’s description, never its address', async () => {
    for (const path of [`campaigns?q=${ADDRESS_WORD}`, `search?q=${ADDRESS_WORD}`]) {
      const body = JSON.stringify(
        (await request(server).get(`${PREFIX}/${path}`).expect(200)).body,
      );
      expect(body).not.toContain(slug);
    }
    const admin = await request(server)
      .get(`${PREFIX}/admin/campaigns?q=${ADDRESS_WORD}`)
      .set(auth())
      .expect(200);
    expect((admin.body as Envelope<{ items: unknown[] }>).data!.items).toEqual([]);

    const described = await request(server).get(`${PREFIX}/campaigns?q=${ALT_WORD}`).expect(200);
    expect(
      (described.body as Envelope<{ items: { slug: string }[] }>).data!.items.map((i) => i.slug),
    ).toEqual([slug]);
  });

  it('is the same in a list and on the page for a story longer than what is read', async () => {
    const longSlug = `${RUN}-long`;
    const images = `![x](https://media.test.invalid/${RUN}.webp)\n\n`.repeat(120);
    await db().execute(sql`
      INSERT INTO campaigns (title, slug, program_id, description, fundraising_goal, status)
      VALUES (${`Long ${RUN}`}, ${longSlug}, ${programId}::uuid, ${`${images}Words past the head.`},
              5000000, 'active')
    `);

    const page = await request(server).get(`${PREFIX}/campaigns/${longSlug}`).expect(200);
    const listed = await request(server)
      .get(`${PREFIX}/campaigns?q=${encodeURIComponent(`Long ${RUN}`)}`)
      .expect(200);
    const onPage = (page.body as Envelope<{ shortDescription: string | null }>).data!
      .shortDescription;
    const inList = (
      listed.body as Envelope<{ items: { slug: string; shortDescription: string | null }[] }>
    ).data!.items.find((item) => item.slug === longSlug)!.shortDescription;
    expect(inList).toBe(onPage);
    expect(onPage).toBe(campaignStorySummary(`${images}Words past the head.`));
  });

  it('makes a URL for a title with no Latin letters, as the form has no URL field', async () => {
    const create = async (title: string) => {
      const response = await request(server)
        .post(`${PREFIX}/admin/campaigns`)
        .set(auth())
        .send({ title, programId, fundraisingGoal: 100_000 });
      expect(response.status).toBe(201);
      const created = (response.body as Envelope<{ id: string; slug: string }>).data!;
      unprefixed.push(created.id);
      return created.slug;
    };

    // Before, both were refused: "A URL could not be derived from that title. Enter one explicitly."
    expect(await create('बच्चों के लिए किताबें')).toMatch(/^campaign-[0-9a-f]{6}$/);
    const year = String(Date.now()).slice(-7);
    expect(await create(`शिक्षा ${year}`)).toBe(`campaign-${year}`);
    // A Latin title is made into its URL as before.
    expect(await create(`${RUN} school kits`)).toBe(`${RUN}-school-kits`);
  });

  it('publishes a campaign with no short description, and with no story it has none', async () => {
    const createdResponse = await request(server)
      .post(`${PREFIX}/admin/campaigns`)
      .set(auth())
      .send({ title: `${RUN} no story`, programId, fundraisingGoal: 100_000 });
    expect(createdResponse.status).toBe(201);
    const created = (createdResponse.body as Envelope<{ id: string; slug: string }>).data!;
    // Its URL is made from its title, as the form no longer has one.
    expect(created.slug).toBe(`${RUN}-no-story`);

    // Before 2026-11-29 this was 422, "A short description is required".
    await request(server)
      .post(`${PREFIX}/admin/campaigns/${created.id}/publish`)
      .set(auth())
      .send({})
      .expect(200);
    await request(server)
      .post(`${PREFIX}/admin/campaigns/${created.id}/activate`)
      .set(auth())
      .send({})
      .expect(200);

    const stored = await one(
      sql`SELECT status::text AS status, short_description FROM campaigns WHERE id = ${created.id}::uuid`,
    );
    expect(stored).toEqual({ status: 'active', short_description: null });

    const page = await request(server).get(`${PREFIX}/campaigns/${created.slug}`).expect(200);
    expect(
      (page.body as Envelope<{ shortDescription: string | null }>).data!.shortDescription,
    ).toBeNull();
  });
});
