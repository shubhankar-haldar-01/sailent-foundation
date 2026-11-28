import type { SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ProductsService } from './products.service.js';
import { ConflictException, ValidationException } from '../../common/exceptions.js';

/**
 * The product catalogue's guards.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * These tests are about ONE CLAIM, made repeatedly through the codebase and
 * asserted here: editing the catalogue does not rewrite what campaigns charge
 * or what donors have paid.
 *
 * The claim is easy to make in a comment and easy to break in a refactor — a
 * well-meaning "keep prices in sync" loop would do it — so the audit row
 * carries the fact as DATA and this file checks the data.
 * ══════════════════════════════════════════════════════════════════════════
 */

const actor = { id: 'user-1' } as never;
const context = { ipAddress: '10.0.0.1', userAgent: 'test', requestId: 'req-1' };

/** A statement as Postgres receives it, to tell the fake's raw queries apart. */
const dialect = new PgDialect();
const statementOf = (query: SQL) => dialect.sqlToQuery(query).sql.replace(/\s+/g, ' ').trim();

function makeService() {
  const audit = { record: vi.fn().mockResolvedValue(undefined) };
  const update = vi.fn(() => ({ set: () => ({ where: () => Promise.resolve() }) }));
  const insert = vi.fn();
  const select = vi.fn();
  /*
    Raw statements inside the save's transaction (2026-11-28): the bounded lock
    wait, the image's media row FOR SHARE (no image found unless a test says
    so), and the product's own row, locked, as the catalogue holds it.
  */
  const lockedProduct = { image: null as string | null, status: 'active' };
  const lockedMedia: Record<string, unknown>[] = [];
  const executed: string[] = [];
  const execute = vi.fn(async (query: SQL) => {
    const statement = statementOf(query);
    executed.push(statement);
    if (/FROM media/.test(statement)) return { rows: lockedMedia };
    if (/FROM products/.test(statement)) return { rows: [lockedProduct] };
    return { rows: [] };
  });
  const db = { update, insert, select, execute } as Record<string, unknown>;
  // The save runs its statements on the transaction; here that is the same fake.
  db.transaction = vi.fn(async (run: (tx: unknown) => Promise<unknown>) => run(db));
  const database = { db } as never;
  const service = new ProductsService(database, audit as never);
  return { service, audit, update, insert, select, execute, executed, lockedProduct, lockedMedia };
}

/** The audit entry for a given action, or undefined. */
function entry(audit: { record: ReturnType<typeof vi.fn> }, action: string) {
  return audit.record.mock.calls.map((call) => call[0]).find((e) => e.action === action);
}

const baseProduct = {
  id: 'prod-1',
  name: 'School Kit',
  slug: 'school-kit',
  description: 'A kit.',
  defaultPrice: 90_000,
  unit: 'kit',
  status: 'active' as 'active' | 'inactive' | 'archived',
  campaigns: [] as {
    campaignTitle: string;
    campaignStatus: string;
    isActive: boolean;
  }[],
  campaignCount: 0,
};

describe('ProductsService.setStatus', () => {
  let harness: ReturnType<typeof makeService>;

  beforeEach(() => {
    harness = makeService();
  });

  function withProduct(overrides: Partial<typeof baseProduct> = {}) {
    const product = { ...baseProduct, ...overrides };
    vi.spyOn(harness.service, 'getById').mockResolvedValue(product as never);
    return product;
  }

  it('refuses a transition the lifecycle table does not permit', async () => {
    withProduct({ status: 'archived' });

    // An archived product returns as inactive and is turned on deliberately.
    // Straight back on sale is not a move the table allows.
    await expect(
      harness.service.setStatus('prod-1', 'active', 'back please', actor, context),
    ).rejects.toThrow(ConflictException);
  });

  it('refuses a no-op rather than writing a misleading audit row', async () => {
    withProduct({ status: 'active' });
    await expect(
      harness.service.setStatus('prod-1', 'active', undefined, actor, context),
    ).rejects.toThrow(/already active/i);
    expect(harness.audit.record).not.toHaveBeenCalled();
  });

  /**
   * Withdrawing a product from under appeals that are actively asking for it is
   * a decision to make campaign by campaign, not a side effect of one click on
   * a catalogue page. The refusal NAMES the campaigns, because "you cannot do
   * this" without saying why is an error an operator cannot act on.
   */
  it('refuses to archive while live campaigns still offer it, naming them', async () => {
    withProduct({
      campaigns: [
        { campaignTitle: 'Educate Rural Children', campaignStatus: 'active', isActive: true },
        { campaignTitle: 'Flood Relief', campaignStatus: 'published', isActive: true },
      ],
    });

    await expect(
      harness.service.setStatus('prod-1', 'archived', 'retired', actor, context),
    ).rejects.toThrow(/Educate Rural Children, Flood Relief/);
  });

  it('allows archiving when the only campaigns offering it are finished', async () => {
    withProduct({
      campaigns: [
        { campaignTitle: 'Old appeal', campaignStatus: 'completed', isActive: true },
        { campaignTitle: 'Shelved appeal', campaignStatus: 'active', isActive: false },
      ],
    });

    await harness.service.setStatus('prod-1', 'archived', 'No longer distributed', actor, context);

    expect(entry(harness.audit, 'product.archive')).toMatchObject({
      severity: 'critical',
      reason: 'No longer distributed',
      oldValues: { status: 'active' },
      newValues: { status: 'archived' },
    });
  });

  // Owner, 2026-11-23: "Delete" on the product page needs no reason.
  it('archives without a reason, still as a critical audit entry', async () => {
    withProduct();
    await harness.service.setStatus('prod-1', 'archived', undefined, actor, context);
    expect(entry(harness.audit, 'product.archive')).toMatchObject({
      severity: 'critical',
      oldValues: { status: 'active' },
      newValues: { status: 'archived' },
    });
  });

  it('does not require a reason to deactivate', async () => {
    withProduct();
    await harness.service.setStatus('prod-1', 'inactive', undefined, actor, context);
    expect(entry(harness.audit, 'product.deactivate')).toMatchObject({ severity: 'warning' });
  });
});

describe('ProductsService.update', () => {
  let harness: ReturnType<typeof makeService>;

  beforeEach(() => {
    harness = makeService();
  });

  /**
   * THE CENTRAL CLAIM OF PHASE 5, asserted as data rather than prose.
   *
   * "I changed the price and the campaigns did not update" is the question this
   * design will be asked most often. The audit row answers it at the moment the
   * change is made, so nobody has to take a comment's word for it a year later.
   */
  it('records that a default-price change affects neither campaigns nor history', async () => {
    vi.spyOn(harness.service, 'getById').mockResolvedValue({
      ...baseProduct,
      campaignCount: 4,
    } as never);

    await harness.service.update('prod-1', { defaultPrice: 120_000 }, actor, context);

    expect(entry(harness.audit, 'product.default_price_changed')).toMatchObject({
      severity: 'warning',
      oldValues: { defaultPrice: 90_000 },
      newValues: {
        defaultPrice: 120_000,
        affectsExistingCampaignPrices: false,
        affectsHistoricalDonations: false,
        campaignsOffering: 4,
      },
    });
  });

  it('does not raise a price-change entry when the price is unchanged', async () => {
    vi.spyOn(harness.service, 'getById').mockResolvedValue(baseProduct as never);

    await harness.service.update('prod-1', { defaultPrice: 90_000, name: 'Kit' }, actor, context);

    expect(entry(harness.audit, 'product.default_price_changed')).toBeUndefined();
    expect(entry(harness.audit, 'product.update')).toBeDefined();
  });

  it('refuses to edit an archived product until it is restored', async () => {
    vi.spyOn(harness.service, 'getById').mockResolvedValue({
      ...baseProduct,
      status: 'archived',
    } as never);

    await expect(harness.service.update('prod-1', { name: 'X' }, actor, context)).rejects.toThrow(
      /archived/i,
    );
  });

  /*
    2026-11-28: an image is checked on its LOCKED media row inside the write,
    in THE ORDER of media-locks.ts — bounded wait, image FOR SHARE, the
    product's row, the check, the write. The real race runs against Postgres
    in test/media-assignments.spec.ts; this pins the order and the judgement.
  */
  it('checks a changed image on its locked row, in order, before writing anything', async () => {
    vi.spyOn(harness.service, 'getById').mockResolvedValue(baseProduct as never);

    const error = await harness.service
      .update('prod-1', { image: 'https://elsewhere.example/kit.jpg' }, actor, context)
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ValidationException);
    expect((error as ValidationException).details?.[0]).toMatchObject({
      field: 'image',
      code: 'not_in_library',
    });

    expect(harness.update).not.toHaveBeenCalled();
    expect(harness.executed).toHaveLength(3);
    expect(harness.executed[0]).toMatch(/^SET LOCAL lock_timeout/);
    expect(harness.executed[1]).toMatch(/FROM media .* FOR SHARE$/);
    expect(harness.executed[2]).toMatch(/FROM products .* FOR NO KEY UPDATE$/);
  });

  it('accepts a public library image found under the lock', async () => {
    vi.spyOn(harness.service, 'getById').mockResolvedValue(baseProduct as never);
    harness.lockedMedia.push({
      id: 'media-1',
      url: 'https://media.example.test/media/2026/11/kit.webp',
      storage_key: 'media/2026/11/kit.webp',
      visibility: 'public',
    });

    await harness.service.update(
      'prod-1',
      { image: 'https://media.example.test/media/2026/11/kit.webp' },
      actor,
      context,
    );
    expect(harness.update).toHaveBeenCalledTimes(1);
  });

  it('judges "unchanged" from the locked row, never from the read before the transaction', async () => {
    // The read before the transaction saw the legacy value; by the time the
    // row is locked another save has replaced it, so sending it is a CHANGE.
    vi.spyOn(harness.service, 'getById').mockResolvedValue({
      ...baseProduct,
      image: '/images/product-legacy.webp',
    } as never);
    harness.lockedProduct.image = 'https://media.example.test/media/2026/11/other.webp';

    await expect(
      harness.service.update('prod-1', { image: '/images/product-legacy.webp' }, actor, context),
    ).rejects.toThrow(ValidationException);
    expect(harness.update).not.toHaveBeenCalled();

    // And the value the locked row holds is untouched, so it is not checked.
    harness.lockedProduct.image = '/images/product-legacy.webp';
    await harness.service.update(
      'prod-1',
      { name: 'Kit', image: '/images/product-legacy.webp' },
      actor,
      context,
    );
    expect(harness.update).toHaveBeenCalledTimes(1);
  });

  it('refuses an archive that landed between the read and the lock', async () => {
    vi.spyOn(harness.service, 'getById').mockResolvedValue(baseProduct as never);
    harness.lockedProduct.status = 'archived';

    await expect(harness.service.update('prod-1', { name: 'X' }, actor, context)).rejects.toThrow(
      /archived/i,
    );
    expect(harness.update).not.toHaveBeenCalled();
  });

  it('answers "being changed" when the image stays locked past the bound', async () => {
    vi.spyOn(harness.service, 'getById').mockResolvedValue(baseProduct as never);
    harness.execute.mockImplementation(async (query: SQL) => {
      if (/FROM media/.test(statementOf(query))) {
        throw Object.assign(new Error('canceling statement due to lock timeout'), {
          code: '55P03',
        });
      }
      return { rows: [] };
    });

    const error = await harness.service
      .update(
        'prod-1',
        { image: 'https://media.example.test/media/2026/11/kit.webp' },
        actor,
        context,
      )
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ConflictException);
    expect((error as ConflictException).message).toMatch(/being changed/);
    expect(harness.update).not.toHaveBeenCalled();
  });
});

describe('ProductsService.remove', () => {
  /**
   * There is no delete, and the refusal is the feature.
   *
   * A product cited by a donation from two years ago must still resolve, or
   * that donation's receipt has a hole in it. An operator who reaches for
   * delete is told what the product is holding up and what to do instead —
   * better than a route that is simply missing, which reads as broken.
   */
  it('always refuses, naming the campaigns, the donation lines and the alternative', async () => {
    const harness = makeService();
    vi.spyOn(harness.service, 'getById').mockResolvedValue({
      ...baseProduct,
      campaignCount: 3,
    } as never);
    harness.select.mockReturnValue({
      from: () => ({ where: () => Promise.resolve([{ value: 12 }]) }),
    });

    await expect(harness.service.remove('prod-1')).rejects.toThrow(
      /3 campaigns and cited by 12 donation lines/,
    );
    await expect(harness.service.remove('prod-1')).rejects.toThrow(/Archive it instead/);
  });

  it('refuses even when nothing references the product', async () => {
    const harness = makeService();
    vi.spyOn(harness.service, 'getById').mockResolvedValue(baseProduct as never);
    harness.select.mockReturnValue({
      from: () => ({ where: () => Promise.resolve([{ value: 0 }]) }),
    });

    // Not "delete when unused". The rule is that the catalogue is append-only
    // in shape, so that a reference added tomorrow is safe today.
    await expect(harness.service.remove('prod-1')).rejects.toThrow(ConflictException);
  });
});
