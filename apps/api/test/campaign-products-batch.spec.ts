import { randomUUID } from 'node:crypto';

import type { INestApplication } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PasswordService } from '../src/modules/auth/password.service.js';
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

/** Every fixture's slug, name and email starts with this, so cleanup touches nothing else. */
const RUN = `cpbatch-${randomUUID().slice(0, 8)}`;

/**
 * Several catalogue products offered on a campaign in one call (owner,
 * 2026-11-28: "add the multiple select in add product in campaign").
 *
 * The admin's picker ticks several products and adds them with one button.
 * The route behind it is all or nothing: every rule of the single add applies
 * to every row, any refusal writes nothing (and audits nothing), and each
 * refusal names its row by index so the form can show it under that product.
 *
 * Every campaign and product here is this suite's own, made in `beforeAll` or
 * by `campaign()`, and removed in `afterAll`. No seeded row is written.
 */
describe('Campaign products added in a batch (integration)', () => {
  let app: INestApplication;
  let server: Parameters<typeof request>[0];
  let admin: string;
  let programId: string;
  let made = 0;

  /** The suite's catalogue: four active products and one inactive. */
  const product = { a: '', b: '', c: '', d: '', inactive: '' };
  const DEFAULT_PRICE = { a: 90_000, b: 120_000, c: 150_000, d: 40_000, inactive: 70_000 };

  /**
   * A staff member with no role, so no permission at all. Not a test role
   * holding `campaign_product.view`: `database.spec` counts the rows in
   * `roles` while the suites run in parallel, and a role made here would be
   * counted.
   */
  const bare = { userId: '', token: '' };

  type Rows = { rows: Record<string, unknown>[] };
  interface Tx {
    execute(query: unknown): Promise<Rows>;
  }
  interface Db extends Tx {
    transaction<T>(run: (tx: Tx) => Promise<T>): Promise<T>;
  }
  const db = () => app.get<{ db: Db }>(DATABASE).db;
  const one = async (query: unknown) => (await db().execute(query)).rows[0]!;
  const auth = (token = admin) => ({ Authorization: `Bearer ${token}` });
  const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  beforeAll(async () => {
    app = await createTestApp();
    server = app.getHttpServer();

    const login = await request(server)
      .post(`${PREFIX}/auth/staff/login`)
      .send({ email: TEST_USERS.superAdmin, password: TEST_PASSWORD, totpCode: devTotpCode() });
    admin = (login.body as Envelope<{ accessToken: string }>).data!.accessToken;

    // A programme of the suite's own, left a draft so nothing public lists it.
    programId = (
      await one(sql`
        INSERT INTO programs (title, slug, status)
        VALUES (${`Batch products ${RUN}`}, ${`${RUN}-programme`}, 'draft')
        RETURNING id
      `)
    ).id as string;

    for (const key of Object.keys(product) as (keyof typeof product)[]) {
      product[key] = (
        await one(sql`
          INSERT INTO products (name, slug, description, default_price, unit, status)
          VALUES (
            ${`Batch ${key} ${RUN}`}, ${`${RUN}-${key}`}, 'Made by the batch suite.',
            ${DEFAULT_PRICE[key]}, 'kit',
            ${key === 'inactive' ? 'inactive' : 'active'}::product_status
          )
          RETURNING id
        `)
      ).id as string;
    }

    const hash = await app.get(PasswordService).hash(TEST_PASSWORD);
    const user = await one(sql`
      INSERT INTO users (email, first_name, status, password_hash)
      VALUES (${`${RUN}-bare@sailent.test`}, 'Bare', 'active', ${hash})
      RETURNING id, email
    `);
    bare.userId = user.id as string;
    const bareLogin = await request(server)
      .post(`${PREFIX}/auth/staff/login`)
      .send({ email: user.email, password: TEST_PASSWORD });
    bare.token = (bareLogin.body as Envelope<{ accessToken: string }>).data!.accessToken;
  }, 60_000);

  afterAll(async () => {
    const mine = sql`(SELECT id FROM campaigns WHERE slug LIKE ${`${RUN}%`})`;
    await db().execute(sql`DELETE FROM campaign_products WHERE campaign_id IN ${mine}`);
    await db().execute(sql`DELETE FROM campaigns WHERE slug LIKE ${`${RUN}%`}`);
    await db().execute(sql`DELETE FROM products WHERE slug LIKE ${`${RUN}%`}`);
    await db().execute(sql`DELETE FROM programs WHERE slug LIKE ${`${RUN}%`}`);
    if (bare.userId) {
      await db().execute(sql`DELETE FROM sessions WHERE user_id = ${bare.userId}::uuid`);
      await db().execute(sql`DELETE FROM users WHERE id = ${bare.userId}::uuid`);
    }
    await app?.close();
  });

  // -------------------------------------------------------------------------
  // Fixtures and helpers
  // -------------------------------------------------------------------------

  /**
   * A fresh campaign with nothing on it. ARCHIVED, as in the campaign-edits
   * suite: adding products does not look at the status, and an archived
   * campaign stays out of the admin's default list, which other suites running
   * at the same time pick campaigns from.
   */
  async function campaign(): Promise<{ id: string; title: string }> {
    made += 1;
    const title = `Batch products ${RUN} #${made}`;
    const row = await one(sql`
      INSERT INTO campaigns (title, slug, program_id, fundraising_goal, status)
      VALUES (${title}, ${`${RUN}-${made}`}, ${programId}::uuid, 5000000, 'archived'::campaign_status)
      RETURNING id
    `);
    return { id: row.id as string, title };
  }

  const batch = (campaignId: string, items: Record<string, unknown>[], token = admin) =>
    request(server)
      .post(`${PREFIX}/admin/campaigns/${campaignId}/products/batch`)
      .set(auth(token))
      .send({ items });

  /** What the campaign offers, live or removed, by product. */
  async function offers(campaignId: string) {
    const { rows } = await db().execute(sql`
      SELECT product_id, price, target_quantity, is_most_needed, provided_quantity, deleted_at
        FROM campaign_products WHERE campaign_id = ${campaignId}::uuid
       ORDER BY created_at, product_id
    `);
    return rows;
  }

  /** The `campaign_product.add` audit entries written for this campaign. */
  async function addAudits(campaignId: string) {
    const { rows } = await db().execute(sql`
      SELECT entity_id, new_values FROM audit_logs
       WHERE action = 'campaign_product.add' AND new_values->>'campaignId' = ${campaignId}
       ORDER BY created_at
    `);
    return rows as { entity_id: string; new_values: Record<string, unknown> }[];
  }

  type Detail = { field?: string; code?: string; message?: string };
  const details = (body: unknown) => ((body as Envelope).error?.details ?? []) as Detail[];

  /**
   * Hold an uncommitted insert of `productId` on `campaignId` in the test's
   * own transaction, as a colleague's add in progress does, until
   * `release()`. `held` resolves with the holder's backend pid.
   */
  function holdInsert(campaignId: string, productId: string) {
    let release!: () => void;
    const released = new Promise<void>((resolve) => (release = resolve));
    let markHeld!: (pid: number) => void;
    const held = new Promise<number>((resolve) => (markHeld = resolve));
    const done = db().transaction(async (tx) => {
      await tx.execute(sql`
        INSERT INTO campaign_products (campaign_id, product_id, price)
        VALUES (${campaignId}::uuid, ${productId}::uuid, 99900)
      `);
      const { rows } = await tx.execute(sql`SELECT pg_backend_pid() AS pid`);
      markHeld(Number(rows[0]!.pid));
      await released;
    });
    return { held, release, done };
  }

  /** Resolves once another backend waits on a lock `pid` holds, with what it is running. */
  async function waitUntilQueuedBehind(pid: number): Promise<string> {
    const until = Date.now() + 10_000;
    for (;;) {
      const { rows } = await db().execute(sql`
        SELECT query FROM pg_stat_activity WHERE ${pid}::int = ANY(pg_blocking_pids(pid))
      `);
      if (rows.length > 0) return String(rows[0]!.query);
      if (Date.now() > until) throw new Error(`Nothing queued behind backend ${pid}.`);
      await pause(20);
    }
  }

  // =========================================================================

  it('adds several products in one call, each on the terms of a single add', async () => {
    const { id } = await campaign();

    const response = await batch(id, [
      { productId: product.a, price: 95_000, targetQuantity: 100, isMostNeeded: true },
      // No price: the catalogue default, copied, as the single add does.
      { productId: product.b, targetQuantity: 40 },
      // Not settable here, as on the single add.
      { productId: product.c, price: 150_000, targetQuantity: 5, providedQuantity: 3 },
    ]);

    expect(response.status).toBe(201);
    const items = (
      response.body as Envelope<{
        items: {
          id: string;
          productId: string;
          price: number;
          targetQuantity: number | null;
          isMostNeeded: boolean;
          providedQuantity: number;
          isActive: boolean;
        }[];
      }>
    ).data!.items;

    // In request order, each the offer as the single add returns it.
    expect(items.map((item) => item.productId)).toEqual([product.a, product.b, product.c]);
    expect(items[0]).toMatchObject({ price: 95_000, targetQuantity: 100, isMostNeeded: true });
    expect(items[1]).toMatchObject({
      price: DEFAULT_PRICE.b,
      targetQuantity: 40,
      isMostNeeded: false,
    });
    expect(items[2]).toMatchObject({ providedQuantity: 0, isActive: true });

    expect(await offers(id)).toHaveLength(3);

    // One audit entry per product, as the single add writes it.
    const audits = await addAudits(id);
    expect(audits.map((row) => row.entity_id).sort()).toEqual(items.map((item) => item.id).sort());
    const byProduct = new Map(audits.map((row) => [row.new_values.productId, row.new_values]));
    expect(byProduct.get(product.a)).toMatchObject({
      price: 95_000,
      priceSource: 'explicit',
      targetQuantity: 100,
      restored: false,
    });
    expect(byProduct.get(product.b)).toMatchObject({
      price: DEFAULT_PRICE.b,
      priceSource: 'catalogue_default',
    });
  });

  it('adds nothing when one row is invalid, and names that row and field', async () => {
    const { id } = await campaign();

    const response = await batch(id, [
      { productId: product.a, price: 90_000, targetQuantity: 10 },
      { productId: product.b, price: 120_000, targetQuantity: 10 },
      { productId: product.c, price: 150_000, targetQuantity: -1 },
    ]);

    expect(response.status).toBe(422);
    expect(errorCode(response.body as Envelope)).toBe('VALIDATION_FAILED');
    expect(details(response.body).map((detail) => detail.field)).toEqual([
      'items.2.targetQuantity',
    ]);

    expect(await offers(id)).toHaveLength(0);
    expect(await addAudits(id)).toHaveLength(0);
  });

  it('reports every invalid row at once', async () => {
    const { id } = await campaign();

    const response = await batch(id, [
      { productId: product.a, price: 0, targetQuantity: 10 },
      { productId: product.b, price: 120_000, targetQuantity: 10 },
      { productId: product.c, price: 99.5, targetQuantity: 2.5 },
    ]);

    expect(response.status).toBe(422);
    expect(details(response.body).map((detail) => detail.field)).toEqual(
      expect.arrayContaining(['items.0.price', 'items.2.price', 'items.2.targetQuantity']),
    );
    expect(await offers(id)).toHaveLength(0);
  });

  it('refuses a product named twice in one request, by the second row', async () => {
    const { id } = await campaign();

    const response = await batch(id, [
      { productId: product.a, targetQuantity: 10 },
      { productId: product.b, targetQuantity: 10 },
      { productId: product.a, targetQuantity: 20 },
    ]);

    expect(response.status).toBe(422);
    expect(details(response.body)).toEqual([
      expect.objectContaining({ field: 'items.2.productId' }),
    ]);
    expect(await offers(id)).toHaveLength(0);
  });

  it('refuses an empty list', async () => {
    const { id } = await campaign();

    const response = await batch(id, []);

    expect(response.status).toBe(422);
    expect(details(response.body)).toEqual([expect.objectContaining({ field: 'items' })]);
  });

  it('adds nothing when one product is already offered, and names that row (409)', async () => {
    const { id, title } = await campaign();
    await request(server)
      .post(`${PREFIX}/admin/campaigns/${id}/products`)
      .set(auth())
      .send({ productId: product.c, targetQuantity: 10 })
      .expect(201);
    const auditsBefore = await addAudits(id);

    const response = await batch(id, [
      { productId: product.a, targetQuantity: 10 },
      { productId: product.c, targetQuantity: 10 },
      { productId: product.d, targetQuantity: 10 },
    ]);

    expect(response.status).toBe(409);
    expect(errorCode(response.body as Envelope)).toBe('CONFLICT');
    expect((response.body as Envelope).error!.message).toBe(
      `“${title}” already offers “Batch c ${RUN}”. Nothing was added.`,
    );
    expect(details(response.body)).toEqual([
      expect.objectContaining({ field: 'items.1.productId', code: 'already_offered' }),
    ]);

    // Only the offer that was there before.
    expect((await offers(id)).map((row) => row.product_id)).toEqual([product.c]);
    expect(await addAudits(id)).toHaveLength(auditsBefore.length);
  });

  it('adds nothing when a product is inactive in the catalogue, and names that row', async () => {
    const { id } = await campaign();

    const response = await batch(id, [
      { productId: product.a, targetQuantity: 10 },
      { productId: product.inactive, targetQuantity: 10 },
      { productId: randomUUID(), targetQuantity: 10 },
    ]);

    expect(response.status).toBe(422);
    expect(details(response.body)).toEqual([
      expect.objectContaining({ field: 'items.1.productId', code: 'not_active' }),
      expect.objectContaining({ field: 'items.2.productId', code: 'not_found' }),
    ]);
    expect(await offers(id)).toHaveLength(0);
    expect(await addAudits(id)).toHaveLength(0);
  });

  it('restores a removed offer rather than duplicating it, as the single add does', async () => {
    const { id } = await campaign();
    const first = await batch(id, [{ productId: product.d, price: 40_000, targetQuantity: 10 }]);
    expect(first.status).toBe(201);
    const offerId = (first.body as Envelope<{ items: { id: string }[] }>).data!.items[0]!.id;
    await request(server)
      .delete(`${PREFIX}/admin/campaigns/${id}/products/${offerId}`)
      .set(auth())
      .send({})
      .expect(200);

    const again = await batch(id, [
      { productId: product.a, targetQuantity: 10 },
      { productId: product.d, price: 45_000, targetQuantity: 30 },
    ]);

    expect(again.status).toBe(201);
    const items = (again.body as Envelope<{ items: { id: string; price: number }[] }>).data!.items;
    expect(items[1]).toMatchObject({ id: offerId, price: 45_000 });
    const rows = await offers(id);
    expect(rows).toHaveLength(2);
    expect(rows.every((row) => row.deleted_at === null)).toBe(true);
    const restoredAudit = (await addAudits(id)).filter((row) => row.entity_id === offerId).at(-1);
    expect(restoredAudit?.new_values).toMatchObject({ restored: true, price: 45_000 });
  });

  it('answers 404 for a campaign that does not exist', async () => {
    const response = await batch(randomUUID(), [{ productId: product.a, targetQuantity: 1 }]);
    expect(response.status).toBe(404);
  });

  it('refuses a staff member without campaign_product.add, writing nothing', async () => {
    const { id } = await campaign();

    // Signed in as staff, so the refusal is the permission and not the session.
    await request(server).get(`${PREFIX}/auth/me`).set(auth(bare.token)).expect(200);

    const response = await batch(id, [{ productId: product.a, targetQuantity: 10 }], bare.token);

    expect(response.status).toBe(403);
    expect(errorCode(response.body as Envelope)).toBe('FORBIDDEN');
    expect(await offers(id)).toHaveLength(0);
    expect(await addAudits(id)).toHaveLength(0);
  });

  it('refuses without a session', async () => {
    const { id } = await campaign();
    const response = await request(server)
      .post(`${PREFIX}/admin/campaigns/${id}/products/batch`)
      .send({ items: [{ productId: product.a, targetQuantity: 10 }] });
    expect(response.status).toBe(401);
    expect(await offers(id)).toHaveLength(0);
  });

  /**
   * The race the check cannot see: a colleague adds one of the products after
   * the batch looked and before it inserted. The unique index refuses the
   * batch's insert, and the batch answers the same 409 for that row, with
   * the rows it had already inserted rolled back.
   *
   * Forced, not hoped for: the colleague's insert is held uncommitted until
   * the batch is seen waiting behind it, in its insert.
   */
  it('adds nothing when a product is added by someone else at the same moment (409)', async () => {
    const { id } = await campaign();
    const colleague = holdInsert(id, product.b);
    const pid = await colleague.held;

    const pending = batch(id, [
      { productId: product.a, targetQuantity: 10 },
      { productId: product.b, targetQuantity: 10 },
    ]).then((response) => response);

    const waiting = await waitUntilQueuedBehind(pid);
    expect(waiting).toMatch(/insert into "campaign_products"/i);
    colleague.release();
    await colleague.done;

    const response = await pending;
    expect(response.status).toBe(409);
    expect(details(response.body)).toEqual([
      expect.objectContaining({ field: 'items.1.productId', code: 'already_offered' }),
    ]);

    // Only the colleague's offer; the batch's first row went with its rollback.
    expect((await offers(id)).map((row) => row.product_id)).toEqual([product.b]);
    expect(await addAudits(id)).toHaveLength(0);
  });
});
