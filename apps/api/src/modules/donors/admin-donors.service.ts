import crypto from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, gt, ilike, or, sql, type SQL } from 'drizzle-orm';

import { campaigns, donations, donors, type DatabaseClient } from '@sailent/database';

import { normaliseEmail } from '@sailent/validation';

import { DATABASE } from '../database/database.module.js';
import { AuditService } from '../audit/audit.service.js';
import {
  ConflictException,
  NotFoundException,
  StaleEditException,
} from '../../common/exceptions.js';
import { EditFingerprintService } from '../../common/security/edit-fingerprint.service.js';
import {
  FieldEncryptionService,
  TAX_ID_CONTEXT,
} from '../../common/security/field-encryption.service.js';
import { BOUNDED_LOCK_WAIT, isLockTimeout } from '../../common/utils/lock-timeout.js';
import { offsetFor, paginate, resolveSort } from '../../common/dto/pagination.dto.js';
import type { AdminDonorListQuery, UpdateDonorInput } from './dto/donors.dto.js';

interface ActorContext {
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
}

/** The database, or one of its transactions: the fingerprint is read in both. */
type Tx = Parameters<Parameters<DatabaseClient['db']['transaction']>[0]>[0];
type Executor = DatabaseClient['db'] | Tx;

const SORTABLE = {
  createdAt: donors.createdAt,
  totalDonated: donors.totalDonated,
  donationCount: donors.donationCount,
  lastDonatedAt: donors.lastDonatedAt,
} as const;

/**
 * The correctable record fields, as stored: what a correction reads under its
 * lock, and the "before" of its audit row. Exactly the fields
 * `updateDonorSchema` accepts.
 */
const CORRECTABLE = {
  firstName: donors.firstName,
  lastName: donors.lastName,
  email: donors.email,
  addressLine1: donors.addressLine1,
  addressLine2: donors.addressLine2,
  city: donors.city,
  state: donors.state,
  postalCode: donors.postalCode,
  taxIdType: donors.taxIdType,
  taxIdNumber: donors.taxIdNumber,
  internalNotes: donors.internalNotes,
};

/**
 * WHAT THE CORRECTION FORM POSTS: the fields its edit fingerprint seals
 * (2026-11-28).
 *
 * Only what the admin form shows and sends (donor-correction-form.tsx), so
 * only a change to one of them can refuse it. Not address line 2 or the
 * internal notes, which the API accepts but the form has no field for: a
 * colleague adding a note must not refuse an open correction. Not the lifetime
 * totals or `updated_at`, which a donation moves; not the email preferences or
 * the photo, which the donor changes on their own pages; not the phone, which
 * no form edits. The tax id is the stored CIPHERTEXT, never decrypted for this.
 */
const FORM_FIELDS = [
  'firstName',
  'lastName',
  'email',
  'addressLine1',
  'city',
  'state',
  'postalCode',
  'taxIdType',
  'taxIdNumber',
] as const satisfies readonly (keyof typeof CORRECTABLE)[];

const STALE_DONOR =
  "This donor's record has changed since you opened it, by a colleague, in another tab or by the donor.";

const BEING_SAVED = 'This is being saved by someone else right now. Try again in a moment.';

/**
 * Donor records, for staff.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THREE LEVELS OF DETAIL, SPLIT ON PERMISSION, ENFORCED IN THE QUERY.
 *
 *   donor.read            who they are, and what they have given in total
 *   donor.read_sensitive  PAN, address and internal notes
 *   donor.update          correcting a record, with a mandatory reason
 *
 * `includeSensitive` decides what the SELECT asks for, not what a serialiser
 * drops afterwards. A PAN fetched and then filtered out has still been read
 * into a process, put in a heap dump and possibly logged by an interceptor that
 * did not know what it was holding. A column the query never names cannot leak.
 *
 * ONE READ NAMES THEM AT EVERY LEVEL: the edit fingerprint's (`correctable`,
 * 2026-11-28), and it is a deliberate exception to the rule above. The save
 * recomputes the fingerprint over every field the form posts, so the page's
 * copy must be built from the same fields whoever opened it, or it could
 * never match. For a caller without `donor.read_sensitive` the address,
 * internal notes and tax id CIPHERTEXT are therefore read into this process,
 * sealed with a keyed hash and dropped: `getById` keeps only the seal, and
 * never returns, logs or decrypts them. The seal still changes when one of
 * them changes, so such a caller can tell THAT the record changed, never
 * what. Keeping the values inside Postgres (hashing them in the SELECT)
 * would close that gap, at the cost of the shared helper's one way of use.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * NOTHING HERE WRITES MONEY. There is no path in this service to
 * `total_donated`, `donation_count` or any donation — those are written only by
 * the payment-capture transaction (decision A6). Staff correcting a misspelled
 * name must not be able to correct a total.
 */
@Injectable()
export class AdminDonorsService {
  constructor(
    @Inject(DATABASE) private readonly database: DatabaseClient,
    private readonly audit: AuditService,
    private readonly encryption: FieldEncryptionService,
    private readonly fingerprints: EditFingerprintService,
  ) {}

  async list(query: AdminDonorListQuery, options: { includeSensitive: boolean }) {
    const filters: SQL[] = [];

    if (query.hasDonated === 'true') filters.push(gt(donors.donationCount, 0));
    if (query.hasDonated === 'false') filters.push(eq(donors.donationCount, 0));

    /**
     * Search covers name, email, phone and donor code.
     *
     * Unlike the donations list, there is no reduced search here for a caller
     * without `donor.read_sensitive` — because `donor.read` already grants the
     * name, email and phone. What that permission does NOT grant is the PAN and
     * the address, and neither is searchable at all: a search that matched on
     * PAN would let somebody confirm a number they already suspected by reading
     * the result count, which is a disclosure however the row is then filtered.
     */
    if (query.q) {
      const term = `%${query.q}%`;
      const search = or(
        ilike(donors.firstName, term),
        ilike(donors.lastName, term),
        ilike(donors.email, term),
        ilike(donors.phone, term),
        ilike(donors.donorCode, term),
      );
      if (search) filters.push(search);
    }

    const where = filters.length > 0 ? and(...filters) : undefined;
    const sort = resolveSort(query.sort ?? '-createdAt', SORTABLE, 'createdAt');

    const [rows, totals] = await Promise.all([
      this.database.db
        .select({
          id: donors.id,
          donorCode: donors.donorCode,
          firstName: donors.firstName,
          lastName: donors.lastName,
          email: donors.email,
          phone: donors.phone,
          donorType: donors.donorType,
          totalDonated: donors.totalDonated,
          donationCount: donors.donationCount,
          firstDonatedAt: donors.firstDonatedAt,
          lastDonatedAt: donors.lastDonatedAt,
          isAnonymous: donors.isAnonymous,
          createdAt: donors.createdAt,
          // A flag, never the number. Whether a Form 10BD filing can include
          // this donor is an operational question; the PAN itself is not.
          hasTaxId: sql<boolean>`${donors.taxIdNumber} IS NOT NULL`,
        })
        .from(donors)
        .where(where)
        /*
          A DETERMINISTIC TIEBREAKER.

          Rows seeded or written in one statement share a `created_at` to the
          microsecond, and Postgres gives no defined order among ties — so two
          identical queries can return them in different orders. On a paginated
          list that is not cosmetic: a row can appear on page one AND page two,
          or on neither. It surfaced as a cross-suite test failure that passed
          in isolation, which is what an unstable sort looks like from outside.
        */
        .orderBy(sort.direction === 'desc' ? desc(sort.column) : sort.column, donors.id)
        .limit(query.limit)
        .offset(offsetFor(query.page, query.limit)),
      this.database.db
        .select({ value: sql<number>`count(*)::int` })
        .from(donors)
        .where(where),
    ]);

    // `includeSensitive` changes nothing on the LIST: no sensitive column is
    // selected here at any permission level. It is named so the caller's intent
    // is explicit and so the detail route below reads consistently.
    void options;

    return paginate(rows, query.page, query.limit, totals[0]?.value ?? 0);
  }

  async getById(id: string, options: { includeSensitive: boolean }) {
    /*
      The edit fingerprint is read FIRST, before what the page shows
      (2026-11-28). They are two reads, so a save can land between them. In
      this order the page then shows the newer values under the older
      fingerprint, and its save is refused once (a reload fixes it). In the
      other order the page would show the older values under the newer
      fingerprint, and a save from it would pass the check and put them back.
    */
    const { fingerprint } = await this.correctable(this.database.db, id, { lock: false });

    const [row] = await this.database.db
      .select({
        id: donors.id,
        donorCode: donors.donorCode,
        firstName: donors.firstName,
        lastName: donors.lastName,
        email: donors.email,
        phone: donors.phone,
        donorType: donors.donorType,
        totalDonated: donors.totalDonated,
        donationCount: donors.donationCount,
        firstDonatedAt: donors.firstDonatedAt,
        lastDonatedAt: donors.lastDonatedAt,
        isAnonymous: donors.isAnonymous,
        communicationConsent: donors.communicationConsent,
        emailOptIn: donors.emailOptIn,
        smsOptIn: donors.smsOptIn,
        whatsappOptIn: donors.whatsappOptIn,
        notifyCampaignUpdates: donors.notifyCampaignUpdates,
        notifyImpactUpdates: donors.notifyImpactUpdates,
        notifyNewsletter: donors.notifyNewsletter,
        source: donors.source,
        createdAt: donors.createdAt,

        // Selected ONLY when the caller holds `donor.read_sensitive`. See the
        // class comment: a column the query never names cannot leak.
        ...(options.includeSensitive
          ? {
              taxIdType: donors.taxIdType,
              taxIdNumber: donors.taxIdNumber,
              addressLine1: donors.addressLine1,
              addressLine2: donors.addressLine2,
              city: donors.city,
              state: donors.state,
              postalCode: donors.postalCode,
              country: donors.country,
              internalNotes: donors.internalNotes,
            }
          : {}),
        hasTaxId: sql<boolean>`${donors.taxIdNumber} IS NOT NULL`,
      })
      .from(donors)
      .where(eq(donors.id, id))
      .limit(1);

    if (!row) throw new NotFoundException('Donor not found');

    /**
     * The giving history, from the DONATIONS table rather than the cached
     * totals on the donor row.
     *
     * The cached columns are what the public and the dashboard read, and they
     * are maintained inside the capture transaction — but this screen is where
     * somebody comes when they suspect the cache is wrong. Reading the source
     * here is what makes a discrepancy visible instead of confirming itself.
     */
    const history = await this.database.db
      .select({
        id: donations.id,
        reference: donations.reference,
        amount: donations.amount,
        status: donations.status,
        donationDate: donations.donationDate,
        campaignTitle: campaigns.title,
      })
      .from(donations)
      .leftJoin(campaigns, eq(campaigns.id, donations.campaignId))
      .where(eq(donations.donorId, id))
      .orderBy(desc(donations.donationDate))
      .limit(50);

    const [confirmed] = await this.database.db
      .select({
        total: sql<number>`coalesce(sum(${donations.amount}), 0)::bigint`,
        count: sql<number>`count(*)::int`,
      })
      .from(donations)
      .where(and(eq(donations.donorId, id), eq(donations.status, 'successful')));

    /*
      The tax id is stored ENCRYPTED (Phase 12) and decrypted here only for a
      caller holding `donor.read_sensitive` — the only path that selected it.
    */
    const taxIdNumber =
      'taxIdNumber' in row && typeof row.taxIdNumber === 'string'
        ? this.encryption.decrypt(row.taxIdNumber, TAX_ID_CONTEXT)
        : undefined;

    return {
      ...row,
      ...(taxIdNumber !== undefined ? { taxIdNumber } : {}),
      donations: history,
      // Named `recomputed` rather than merged into the row, so a mismatch with
      // the cached totals is visible instead of hidden.
      recomputed: {
        totalDonated: Number(confirmed?.total ?? 0),
        donationCount: confirmed?.count ?? 0,
      },
      // A seal of what the correction form shows, not the values. The form
      // sends it back as `expectedFingerprint`.
      editFingerprint: fingerprint,
    };
  }

  /**
   * Correct a donor record.
   *
   * The reason is mandatory and goes into the audit row. The tax id is recorded
   * as CHANGED rather than as a value — an audit log is a second copy of the
   * database with a longer retention period, and "the PAN was corrected on this
   * date by this person for this reason" answers every question anyone will
   * actually ask of it without making another copy of a national identifier.
   *
   * A FORM OPENED BEFORE SOMEBODY ELSE SAVED IS REFUSED (2026-11-28). The form
   * sends every field, so a correction saved from a page opened before a
   * colleague's correction, the donor's own profile edit or a verified email
   * change used to put the older values back. The page now carries the
   * fingerprint of what it showed; the save recomputes it from the row, locked,
   * inside the transaction that writes, and refuses on any difference: nothing
   * is written and nothing is audited. A request without one (a script, an
   * older page) saves unchecked, as before.
   */
  async update(id: string, input: UpdateDonorInput, actorId: string, context: ActorContext) {
    const { reason, expectedFingerprint, ...fields } = input;
    const patch: Record<string, string> = {};
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) patch[key] = value as string;
    }

    const saved = await this.saveCorrection(id, patch, expectedFingerprint);

    if (saved.changed) {
      await this.audit.record({
        action: 'donor.updated',
        entityType: 'donor',
        entityId: id,
        userId: actorId,
        reason,
        oldValues: this.auditable(saved.before),
        newValues: this.auditable({ ...saved.before, ...patch }),
        severity: 'warning',
        ...context,
      });
    }

    /*
      The record is re-read after the commit, as before, but the fingerprint
      it answers with is the one of what THIS save wrote, read inside its own
      transaction. A colleague saving in the instant after this commit would
      otherwise hand this form their fingerprint while it still shows this
      user's values, and its next save would pass the check over theirs.
    */
    return {
      ...(await this.getById(id, { includeSensitive: true })),
      editFingerprint: saved.fingerprint,
    };
  }

  /**
   * The save, in ONE transaction: lock the row, compare the fingerprint, write,
   * then fingerprint what was written (2026-11-28).
   *
   * The comparison comes first, before the "nothing to change" answer and the
   * PAN check: a stale form is told it is stale whatever it sent, and is never
   * answered with a 200 and the current fingerprint, which it would adopt
   * while still showing older values. Comparing before the lock would not do:
   * a save that read the row just before a colleague's commit would still
   * write over it. The wait for the lock is bounded (`BOUNDED_LOCK_WAIT`);
   * past it the save is refused with a 409 that can simply be tried again.
   */
  private async saveCorrection(
    id: string,
    patch: Record<string, string>,
    expectedFingerprint: string | undefined,
  ) {
    try {
      return await this.database.db.transaction(async (tx) => {
        await tx.execute(BOUNDED_LOCK_WAIT);
        const opened = await this.correctable(tx, id, { lock: true });
        if (
          expectedFingerprint !== undefined &&
          !this.fingerprints.matches(expectedFingerprint, opened.fingerprint)
        ) {
          throw new StaleEditException(STALE_DONOR);
        }

        if (Object.keys(patch).length === 0) {
          return { before: opened.stored, fingerprint: opened.fingerprint, changed: false };
        }

        // One spelling of an address, and an encrypted tax id (Phase 12).
        const write: Record<string, string> = { ...patch };
        if (write.email !== undefined) write.email = normaliseEmail(write.email);
        if (write.taxIdNumber !== undefined) {
          if (write.taxIdNumber) {
            const hash = crypto
              .createHash('sha256')
              .update(write.taxIdNumber.trim().toUpperCase())
              .digest('hex');
            const [existing] = await tx
              .select({ id: donors.id })
              .from(donors)
              .where(and(eq(donors.taxIdHash, hash), sql`${donors.id} != ${id}`))
              .limit(1);
            if (existing) {
              throw new ConflictException(
                'That PAN / Tax ID number already belongs to another donor.',
                [
                  {
                    field: 'taxIdNumber',
                    code: 'CONFLICT',
                    message: 'That PAN / Tax ID number already belongs to another donor.',
                  },
                ],
              );
            }
            write.taxIdHash = hash;
            write.taxIdNumber = this.encryption.encrypt(write.taxIdNumber, TAX_ID_CONTEXT);
          } else {
            write.taxIdHash = null as unknown as string;
            write.taxIdNumber = null as unknown as string;
          }
        }

        // Only the write is wrapped: a unique index catching a race (23505) is
        // a PAN or an email held by another donor. A refusal thrown above
        // passes through untouched.
        try {
          await tx
            .update(donors)
            .set({ ...write, updatedAt: new Date() })
            .where(eq(donors.id, id));
        } catch (error) {
          const err = error as { code?: string; constraint?: string };
          if (err.code === '23505') {
            if (err.constraint === 'donors_tax_id_hash_unique') {
              throw new ConflictException(
                'That PAN / Tax ID number already belongs to another donor.',
                [
                  {
                    field: 'taxIdNumber',
                    code: 'CONFLICT',
                    message: 'That PAN / Tax ID number already belongs to another donor.',
                  },
                ],
              );
            }
            throw new ConflictException('That email address already belongs to another donor.', [
              {
                field: 'email',
                code: 'CONFLICT',
                message: 'That email address already belongs to another donor.',
              },
            ]);
          }
          throw error;
        }

        const written = await this.correctable(tx, id, { lock: false });
        return { before: opened.stored, fingerprint: written.fingerprint, changed: true };
      });
    } catch (error) {
      if (isLockTimeout(error)) throw new ConflictException(BEING_SAVED);
      throw error;
    }
  }

  /**
   * A donor's correctable fields as stored, and their edit fingerprint
   * (2026-11-28): the ONE builder the page and the save both use, so the two
   * can never disagree on a type or a spelling.
   *
   * With `lock` the row is held until the save commits, so nothing can change
   * it between the comparison and the write. FOR NO KEY UPDATE, not FOR
   * UPDATE: it still conflicts with every writer of this row (the other admin
   * save, the donor's own profile and email change, the capture's totals, a
   * plain UPDATE), but not with the FOR KEY SHARE that inserting a donation,
   * a receipt or a saved campaign takes on the donor it references. Those
   * change nothing here, and FOR UPDATE would make a correction wait for, or
   * be refused behind, a checkout in progress. The save never changes the id
   * or the donor code, the only key columns (the PAN's unique index is
   * partial, and the email's is on an expression), so its UPDATE needs
   * nothing stronger either.
   */
  private async correctable(executor: Executor, id: string, options: { lock: boolean }) {
    const read = executor.select(CORRECTABLE).from(donors).where(eq(donors.id, id)).limit(1);
    const [stored] = options.lock ? await read.for('no key update') : await read;
    if (!stored) throw new NotFoundException('Donor not found');
    const sealed = Object.fromEntries(FORM_FIELDS.map((field) => [field, stored[field]]));
    return { stored, fingerprint: this.fingerprints.of(`donor:${id}`, sealed) };
  }

  /** The diffable subset, with the tax id reduced to a flag. */
  private auditable(row: Record<string, unknown>) {
    return {
      firstName: row.firstName,
      lastName: row.lastName,
      email: row.email,
      addressLine1: row.addressLine1,
      addressLine2: row.addressLine2,
      city: row.city,
      state: row.state,
      postalCode: row.postalCode,
      taxIdType: row.taxIdType,
      taxIdOnFile: Boolean(row.taxIdNumber),
      internalNotes: row.internalNotes,
    };
  }
}
