import { createHash, randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { BANNER_PAGES } from '@sailent/database';

import { PasswordService } from '../src/modules/auth/password.service.js';
import { DATABASE } from '../src/modules/database/database.module.js';
import { MEDIA_IN_USE } from '../src/modules/media/media-usage.js';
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
 * THE INTERIOR PAGES' PHOTO BANNERS (migration 0046, owner 2026-12-05).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * The banner rows are shared state: one list per page, and the development
 * database is also where the owner tries the admin. So this suite works on
 * ONE page (`contact`), saves what every page had before it starts and puts
 * it back afterwards, exactly. Its images are its own uploads.
 *
 * What is under test is the refusals as much as the save: who may read and
 * write, which pages exist, the cap of four, repeats, missing and private
 * images, and that an image a banner shows cannot be deleted from the
 * library.
 * ══════════════════════════════════════════════════════════════════════════
 */

/** A real 1×1 PNG. */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

const TAG = randomUUID().slice(0, 8);
const PAGE = 'contact';

interface Photo {
  mediaId: string;
  url: string;
  width: number | null;
  height: number | null;
  altText: string;
}

describe('Page banners (integration)', () => {
  let app: INestApplication;
  let server: Parameters<typeof request>[0];
  let staff: string;

  /** Every page's rows before the suite, to put back afterwards. */
  let original: { page: string; media_id: string; display_order: number }[] = [];
  const uploaded: string[] = [];
  /** A staff member with `page.read` only, and one with neither permission. */
  const reader = { userId: '', roleId: '', token: '' };
  const outsider = { userId: '', roleId: '', token: '' };
  const donor = { id: '', token: '' };

  const db = () =>
    app.get<{ db: { execute(q: unknown): Promise<{ rows?: Record<string, unknown>[] }> } }>(
      DATABASE,
    ).db;
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  async function upload(visibility: 'public' | 'private' = 'public'): Promise<string> {
    const response = await request(server)
      .post(`${PREFIX}/admin/media`)
      .set(auth(staff))
      .field('altText', `A page banner test image ${TAG}`)
      .field('visibility', visibility)
      .attach('file', PNG, { filename: 'banner.png', contentType: 'image/png' })
      .expect(201);
    const id = (response.body as Envelope<{ id: string }>).data!.id;
    uploaded.push(id);
    return id;
  }

  const put = (page: string, body: unknown, token = staff) =>
    request(server).put(`${PREFIX}/admin/page-banners/${page}`).set(auth(token)).send(body);

  async function stored(page = PAGE): Promise<string[]> {
    const result = await db().execute(sql`
      SELECT media_id::text AS id FROM page_banner_images
       WHERE page = ${page} ORDER BY display_order`);
    return (result.rows ?? []).map((row) => String(row.id));
  }

  async function staffWith(permissions: string[], who: typeof reader, label: string) {
    const stamp = `${label}_${TAG}`;
    const role = (
      await db().execute(sql`
        INSERT INTO roles (key, name, is_system, priority)
        VALUES (${'TEST_BANNERS_' + stamp.toUpperCase()}, ${'Banners ' + label + ' (test)'}, false, 1)
        RETURNING id`)
    ).rows![0]!;
    who.roleId = role.id as string;
    for (const permission of permissions) {
      await db().execute(sql`
        INSERT INTO role_permissions (role_id, permission_id)
        SELECT ${who.roleId}::uuid, id FROM permissions WHERE key = ${permission}`);
    }
    const hash = await app.get(PasswordService).hash(TEST_PASSWORD);
    const user = (
      await db().execute(sql`
        INSERT INTO users (email, first_name, status, password_hash)
        VALUES (${`banners-${label}-${TAG}@sailent.test`}, 'Banner', 'active', ${hash})
        RETURNING id, email`)
    ).rows![0]!;
    who.userId = user.id as string;
    await db().execute(
      sql`INSERT INTO user_roles (user_id, role_id) VALUES (${who.userId}::uuid, ${who.roleId}::uuid)`,
    );
    const login = await request(server)
      .post(`${PREFIX}/auth/staff/login`)
      .send({ email: user.email, password: TEST_PASSWORD })
      .expect(200);
    who.token = (login.body as Envelope<{ accessToken: string }>).data!.accessToken;
  }

  beforeAll(async () => {
    app = await createTestApp({ storage: fakeStorage() });
    server = app.getHttpServer();

    const login = await request(server)
      .post(`${PREFIX}/auth/staff/login`)
      .send({ email: TEST_USERS.superAdmin, password: TEST_PASSWORD });
    staff = (login.body as Envelope<{ accessToken: string }>).data!.accessToken;

    original = (
      await db().execute(sql`
        SELECT page, media_id::text AS media_id, display_order FROM page_banner_images`)
    ).rows as typeof original;

    await staffWith(['page.read'], reader, 'reader');
    await staffWith([], outsider, 'outsider');

    // A donor, signed in the way a donor signs in.
    const email = `banners-donor-${TAG}@sailent.test`;
    const row = (
      await db().execute(sql`
        INSERT INTO donors (donor_code, email, first_name, phone)
        VALUES (${'DNR-BNR-' + TAG}, ${email}, 'Banner', '9811199999')
        RETURNING id`)
    ).rows![0]!;
    donor.id = row.id as string;
    await db().execute(sql`
      INSERT INTO otp_codes (identifier, purpose, code_hash, expires_at)
      VALUES (${email}, 'donor_login', ${createHash('sha256').update('424242').digest('hex')},
              now() + interval '10 minutes')`);
    const signedIn = await request(server)
      .post(`${PREFIX}/auth/donor/otp/verify`)
      .send({ email, code: '424242' })
      .expect(200);
    donor.token = (signedIn.body as Envelope<{ accessToken: string }>).data!.accessToken;
  }, 60_000);

  afterAll(async () => {
    // Put every page back exactly as it was, then remove this suite's images.
    await db().execute(sql`DELETE FROM page_banner_images`);
    for (const row of original) {
      await db().execute(sql`
        INSERT INTO page_banner_images (page, media_id, display_order)
        VALUES (${row.page}, ${row.media_id}::uuid, ${row.display_order})`);
    }
    for (const id of uploaded) {
      await db().execute(sql`DELETE FROM media WHERE id = ${id}::uuid`);
    }
    for (const who of [reader, outsider]) {
      if (who.userId) {
        await db().execute(sql`DELETE FROM sessions WHERE user_id = ${who.userId}::uuid`);
        await db().execute(sql`DELETE FROM user_roles WHERE user_id = ${who.userId}::uuid`);
        await db().execute(sql`DELETE FROM users WHERE id = ${who.userId}::uuid`);
      }
      if (who.roleId) await db().execute(sql`DELETE FROM roles WHERE id = ${who.roleId}::uuid`);
    }
    if (donor.id) {
      await db().execute(sql`DELETE FROM sessions WHERE donor_id = ${donor.id}::uuid`);
      await db().execute(sql`DELETE FROM donors WHERE id = ${donor.id}::uuid`);
    }
    await app?.close();
  });

  // =========================================================================
  describe('who may read and change them', () => {
    it('lets anyone read the public list: every page, url and size only', async () => {
      const response = await request(server).get(`${PREFIX}/page-banners`).expect(200);
      expect(response.headers['cache-control']).toBe('public, max-age=60');
      const data = (response.body as Envelope<Record<string, unknown[]>>).data!;
      expect(Object.keys(data).sort()).toEqual([...BANNER_PAGES].sort());
    });

    it('refuses the admin list without a staff session, or without page.read', async () => {
      expect((await request(server).get(`${PREFIX}/admin/page-banners`)).status).toBe(401);
      const outside = await request(server)
        .get(`${PREFIX}/admin/page-banners`)
        .set(auth(outsider.token));
      expect(outside.status).toBe(403);
      const asDonor = await request(server)
        .get(`${PREFIX}/admin/page-banners`)
        .set(auth(donor.token));
      expect(asDonor.status).toBeGreaterThanOrEqual(401);
      expect(asDonor.status).toBeLessThanOrEqual(403);
      await request(server).get(`${PREFIX}/admin/page-banners`).set(auth(reader.token)).expect(200);
    });

    it('refuses a save without page.update, from a donor, or signed out, and writes nothing', async () => {
      const image = await upload();
      const before = await stored();

      expect((await put(PAGE, { mediaIds: [image] }, reader.token)).status).toBe(403);
      expect((await put(PAGE, { mediaIds: [image] }, outsider.token)).status).toBe(403);
      const asDonor = await put(PAGE, { mediaIds: [image] }, donor.token);
      expect([401, 403]).toContain(asDonor.status);
      const signedOut = await request(server)
        .put(`${PREFIX}/admin/page-banners/${PAGE}`)
        .send({ mediaIds: [image] });
      expect(signedOut.status).toBe(401);

      expect(await stored()).toEqual(before);
    });
  });

  // =========================================================================
  describe('a save', () => {
    it('replaces the page’s photo, and audits it', async () => {
      const [a, b] = [await upload(), await upload()];

      const first = await put(PAGE, { mediaIds: [a] }).expect(200);
      const saved = (first.body as Envelope<{ page: string; photos: Photo[] }>).data!;
      expect(saved.page).toBe(PAGE);
      expect(saved.photos.map((photo) => photo.mediaId)).toEqual([a]);
      expect(await stored()).toEqual([a]);

      // Another photo in its place.
      await put(PAGE, { mediaIds: [b] }).expect(200);
      expect(await stored()).toEqual([b]);

      const publicList = await request(server).get(`${PREFIX}/page-banners`).expect(200);
      const photos = (publicList.body as Envelope<Record<string, Record<string, unknown>[]>>).data![
        PAGE
      ]!;
      expect(photos).toHaveLength(1);
      // Url and size only: no library id, no alt text.
      expect(Object.keys(photos[0]!).sort()).toEqual(['height', 'url', 'width']);

      const audit = await db().execute(sql`
        SELECT old_values, new_values FROM audit_logs
         WHERE action = 'page_banner.update' AND entity_type = 'page_banner'
         ORDER BY created_at DESC LIMIT 1`);
      const row = audit.rows![0]!;
      expect(row.old_values).toEqual({ page: PAGE, mediaIds: [a] });
      expect(row.new_values).toEqual({ page: PAGE, mediaIds: [b] });
    });

    it('clears the page with an empty list', async () => {
      await put(PAGE, { mediaIds: [await upload()] }).expect(200);
      await put(PAGE, { mediaIds: [] }).expect(200);
      expect(await stored()).toEqual([]);
    });

    it('accepts an upper-case id as the same image', async () => {
      const image = await upload();
      await put(PAGE, { mediaIds: [image.toUpperCase()] }).expect(200);
      expect(await stored()).toEqual([image]);
    });
  });

  // =========================================================================
  describe('refusals, each writing nothing', () => {
    let kept: string[] = [];

    beforeAll(async () => {
      kept = [await upload()];
      await put(PAGE, { mediaIds: kept }).expect(200);
    });

    it.each([
      ['the homepage', 'home'],
      ['an unknown page', 'pricing'],
      ['a page in capitals', 'CONTACT'],
    ])('refuses %s', async (_label, page) => {
      const response = await put(page, { mediaIds: [] });
      expect(response.status).toBe(422);
      expect(errorCode(response.body as Envelope)).toBe('VALIDATION_FAILED');
      expect(await stored()).toEqual(kept);
    });

    it('refuses more than one photo (a hero shows one)', async () => {
      const ids = await Promise.all([1, 2].map(() => upload()));
      expect((await put(PAGE, { mediaIds: ids })).status).toBe(422);
      expect(await stored()).toEqual(kept);
    });

    it('refuses the same photo twice', async () => {
      const image = await upload();
      expect((await put(PAGE, { mediaIds: [image, image] })).status).toBe(422);
      expect(await stored()).toEqual(kept);
    });

    it('refuses a body that is not a list of ids, or carries anything else', async () => {
      for (const body of [
        {},
        { mediaIds: 'one' },
        { mediaIds: ['not-a-uuid'] },
        { mediaIds: [], page: 'about' },
      ]) {
        expect((await put(PAGE, body)).status).toBe(422);
      }
      expect(await stored()).toEqual(kept);
    });

    it('refuses an image that is not in the library', async () => {
      const response = await put(PAGE, { mediaIds: [randomUUID()] });
      expect(response.status).toBe(422);
      const details = (response.body as Envelope).error?.details as { code: string }[];
      expect(details[0]?.code).toBe('media_missing');
      expect(await stored()).toEqual(kept);
    });

    it('refuses a private image: a banner is on the public site', async () => {
      const response = await put(PAGE, { mediaIds: [await upload('private')] });
      expect(response.status).toBe(422);
      const details = (response.body as Envelope).error?.details as { code: string }[];
      expect(details[0]?.code).toBe('media_private');
      expect(await stored()).toEqual(kept);
    });
  });

  // =========================================================================
  describe('the media library', () => {
    it('names the banner as a use, and will not delete or hide the image while it is shown', async () => {
      const image = await upload();
      await put('about', { mediaIds: [image] }).expect(200);

      const detail = await request(server)
        .get(`${PREFIX}/admin/media/${image}`)
        .set(auth(staff))
        .expect(200);
      const usages = (
        detail.body as Envelope<{
          usages: { kind: string; entityType: string; description: string }[];
        }>
      ).data!.usages;
      expect(usages).toEqual([
        expect.objectContaining({
          kind: 'page banner',
          entityType: 'page_banner',
          description: 'A photo in the banner of the “About” page',
        }),
      ]);

      await request(server)
        .post(`${PREFIX}/auth/reauth`)
        .set(auth(staff))
        .send({ password: TEST_PASSWORD, totpCode: devTotpCode() })
        .expect(200);
      const removed = await request(server)
        .delete(`${PREFIX}/admin/media/${image}`)
        .set(auth(staff));
      expect(removed.status).toBe(409);
      expect((removed.body as Envelope).error?.message).toBe(MEDIA_IN_USE);

      const hidden = await request(server)
        .patch(`${PREFIX}/admin/media/${image}`)
        .set(auth(staff))
        .send({ visibility: 'private' });
      expect(hidden.status).toBe(409);

      // Taken off the banner, it can go.
      await put('about', { mediaIds: [] }).expect(200);
      await request(server).delete(`${PREFIX}/admin/media/${image}`).set(auth(staff)).expect(200);
    });
  });
});
