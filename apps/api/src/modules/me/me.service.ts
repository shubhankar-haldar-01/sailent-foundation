import { createHash, randomInt, timingSafeEqual } from 'node:crypto';

import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  and,
  asc,
  desc,
  eq,
  gt,
  gte,
  ilike,
  inArray,
  isNull,
  lte,
  ne,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';

import {
  campaigns,
  donationItems,
  donations,
  donors,
  impactUpdates,
  otpCodes,
  payments,
  receipts,
  savedCampaigns,
  type DatabaseClient,
} from '@sailent/database';

import { normaliseEmail } from '@sailent/validation';
import { organisationFromSnapshot, receiptPdfInput, renderReceiptPdf } from '@sailent/documents';

import { AppConfig } from '../../config/app.config.js';
import { DATABASE } from '../database/database.module.js';
import { CAMPAIGN_STORY_START, withStorySummary } from '../../common/utils/campaign-summary.js';
import { AuditService } from '../audit/audit.service.js';
import { QUEUE_NAMES, QueueService } from '../queue/queue.service.js';
import {
  ConflictException,
  NotFoundException,
  RateLimitException,
  ServiceUnavailableException,
  UnauthenticatedException,
  ValidationException,
} from '../../common/exceptions.js';
import {
  FieldEncryptionService,
  TAX_ID_CONTEXT,
  maskTaxId,
} from '../../common/security/field-encryption.service.js';
import { claimOtpAttempt } from '../../common/security/otp-attempts.js';
import {
  offsetFor,
  paginate,
  type PaginatedResult,
  type PaginationQuery,
} from '../../common/dto/pagination.dto.js';
import { StorageService } from '../storage/storage.service.js';
import { inspectImage, UnsupportedImageError } from '../storage/image-inspection.js';
import { stripImageMetadata } from '../storage/strip-metadata.js';
import { MAX_INLINE_AVATAR_BYTES, inlineAvatarUrl, servableAvatarUrl } from './avatar.js';
import type { MyDonationsQuery, UpdateProfileInput, UpdateSettingsInput } from './dto/me.dto.js';
import {
  RECEIPT_DOCUMENT_COLUMNS,
  loadLiveOrganisation,
  receiptFilename,
} from '../donations/receipt-document.js';

interface ActorContext {
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
}

/**
 * Everything a signed-in donor can see and change about themselves.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * OWNERSHIP IS A WHERE CLAUSE, NOT A CHECK.
 *
 * Every method here takes `donorId` as its FIRST argument and puts it in the
 * SQL. There is no method that loads a row and then compares its owner, because
 * that shape has a failure mode this one does not: the row has already been
 * read, and the next person to add a log line, an error message or a debug
 * response leaks it. Here a donation belonging to somebody else is not a
 * forbidden row — it is not a row at all.
 *
 * `donorId` ALWAYS comes from `actor.id` on a `donor`-audience token, which the
 * guard resolved from a session row. It is never read from a path, a query
 * string or a body, anywhere in this module.
 *
 * FOR THE SAME REASON, A DONATION THAT IS NOT YOURS IS 404, NOT 403.
 * 403 says "this exists and it is not yours", which turns the endpoint into an
 * oracle for whether a given donation id exists. 404 says nothing.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * NOTHING HERE WRITES MONEY. No method in this file updates a donation's
 * amount or status, a payment, a receipt number, `amount_raised`,
 * `provided_quantity`, or any of the donor's derived totals. Those are written
 * in exactly one place — the payment-capture transaction (decision A6) — and a
 * donor-facing service is the last place that should be able to reach them.
 */
@Injectable()
export class MeService {
  private readonly logger = new Logger(MeService.name);

  constructor(
    @Inject(DATABASE) private readonly database: DatabaseClient,
    private readonly audit: AuditService,
    private readonly encryption: FieldEncryptionService,
    private readonly queue: QueueService,
    private readonly config: AppConfig,
    private readonly storage: StorageService,
  ) {}

  // -------------------------------------------------------------------------
  // Profile
  // -------------------------------------------------------------------------

  /**
   * The signed-in donor's profile.
   *
   * THE TAX ID IS MASKED (Phase 12). The donor sees `XXXXXX234F` and whether a
   * number is on file — enough to recognise it and to know to update it — but
   * the full PAN is not sent back to a browser it does not need to reach. The
   * number is stored encrypted (`FieldEncryptionService`); only staff holding
   * `donor.read_sensitive` see it in full.
   */
  async profile(donorId: string) {
    const { taxIdNumber, ...row } = await this.profileRow(donorId);
    return {
      ...row,
      avatarUrl: servableAvatarUrl(row.avatarUrl),
      hasTaxId: Boolean(taxIdNumber),
      taxIdNumberMasked: taxIdNumber
        ? maskTaxId(this.encryption.decrypt(taxIdNumber, TAX_ID_CONTEXT))
        : null,
    };
  }

  private async profileRow(donorId: string) {
    const [row] = await this.database.db
      .select({
        id: donors.id,
        donorCode: donors.donorCode,
        firstName: donors.firstName,
        lastName: donors.lastName,
        email: donors.email,
        avatarUrl: donors.avatarUrl,
        phone: donors.phone,
        donorType: donors.donorType,
        taxIdType: donors.taxIdType,
        taxIdNumber: donors.taxIdNumber,
        addressLine1: donors.addressLine1,
        addressLine2: donors.addressLine2,
        city: donors.city,
        state: donors.state,
        postalCode: donors.postalCode,
        country: donors.country,
        totalDonated: donors.totalDonated,
        donationCount: donors.donationCount,
        firstDonatedAt: donors.firstDonatedAt,
        lastDonatedAt: donors.lastDonatedAt,
        createdAt: donors.createdAt,
      })
      .from(donors)
      .where(eq(donors.id, donorId))
      .limit(1);

    if (!row) throw new NotFoundException('Donor not found');
    return row;
  }

  /**
   * Update the parts of a donor record that belong to the donor.
   *
   * The allow-list is the Zod schema, which is `.strict()` — an unknown key is
   * rejected before this method is reached. What is left is still filtered
   * here to the columns named below, so that widening the schema can never
   * silently widen what is written.
   */
  async updateProfile(donorId: string, input: UpdateProfileInput, context: ActorContext) {
    const before = await this.profileRow(donorId);

    /*
      The email address is NOT changed here (Phase 12): a new address becomes
      the account's only after a code sent to it is entered —
      `requestEmailChange` / `verifyEmailChange`. The schema no longer accepts
      `email` on this route at all.

      The tax id is ENCRYPTED before it is written; the plaintext never
      reaches the database.
    */
    let taxIdHash: string | null | undefined;
    if (input.taxIdNumber !== undefined) {
      if (input.taxIdNumber) {
        taxIdHash = createHash('sha256')
          .update(input.taxIdNumber.trim().toUpperCase())
          .digest('hex');
        const [existing] = await this.database.db
          .select({ id: donors.id })
          .from(donors)
          .where(and(eq(donors.taxIdHash, taxIdHash), ne(donors.id, donorId)))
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
      } else {
        taxIdHash = null;
      }
    }

    const patch = {
      ...(input.firstName !== undefined ? { firstName: input.firstName } : {}),
      ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
      ...(input.addressLine1 !== undefined ? { addressLine1: input.addressLine1 } : {}),
      ...(input.addressLine2 !== undefined ? { addressLine2: input.addressLine2 } : {}),
      ...(input.city !== undefined ? { city: input.city } : {}),
      ...(input.state !== undefined ? { state: input.state } : {}),
      ...(input.postalCode !== undefined ? { postalCode: input.postalCode } : {}),
      ...(input.taxIdType !== undefined ? { taxIdType: input.taxIdType } : {}),
      ...(input.taxIdNumber !== undefined
        ? {
            taxIdNumber: input.taxIdNumber
              ? this.encryption.encrypt(input.taxIdNumber, TAX_ID_CONTEXT)
              : null,
            taxIdHash,
          }
        : {}),
    };

    if (Object.keys(patch).length === 0) return this.profile(donorId);

    try {
      await this.database.db
        .update(donors)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(donors.id, donorId));
    } catch (error) {
      const err = error as { code?: string; constraint?: string };
      if (err.code === '23505' && err.constraint === 'donors_tax_id_hash_unique') {
        throw new ConflictException('That PAN / Tax ID number already belongs to another donor.', [
          {
            field: 'taxIdNumber',
            code: 'CONFLICT',
            message: 'That PAN / Tax ID number already belongs to another donor.',
          },
        ]);
      }
      throw error;
    }

    /**
     * Audited with `actorType: 'donor'`.
     *
     * The tax id is recorded as CHANGED rather than as a value. It is the one
     * field here that is a national identifier, and an audit log is a second
     * copy of the database with a longer retention period — "PAN was edited on
     * this date from this IP" answers every question anyone will actually ask
     * of it, without making another copy of the number.
     */
    await this.audit.record({
      action: 'donor.profile_updated',
      entityType: 'donor',
      entityId: donorId,
      actorType: 'donor',
      userId: donorId,
      oldValues: this.auditable(before),
      newValues: this.auditable({ ...before, ...patch }),
      ...context,
    });

    return this.profile(donorId);
  }

  /**
   * Upload a donor profile picture.
   *
   * Validates file size (max 5 MB) and sniffs magic bytes (JPEG, PNG, WebP).
   * Strips EXIF metadata before storage.
   */
  async uploadAvatar(
    donorId: string,
    file: { buffer: Buffer; mimetype?: string },
    context: ActorContext,
  ) {
    if (!file || !file.buffer || file.buffer.byteLength === 0) {
      throw new ValidationException([
        { code: 'required', field: 'file', message: 'Choose an image to upload.' },
      ]);
    }

    const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
    if (file.buffer.byteLength > MAX_AVATAR_BYTES) {
      throw new ValidationException([
        {
          code: 'file_too_large',
          field: 'file',
          message: 'That file is larger than 5MB.',
        },
      ]);
    }

    let inspected;
    try {
      inspected = inspectImage(file.buffer, file.mimetype);
    } catch (error) {
      if (error instanceof UnsupportedImageError) {
        throw new ValidationException(
          [{ code: 'unsupported_type', field: 'file', message: error.message }],
          'That file cannot be uploaded.',
        );
      }
      throw error;
    }

    const stripped = stripImageMetadata(file.buffer, inspected.mimeType).bytes;
    let url: string;

    if (this.storage.isConfigured) {
      const key = this.storage.buildKey({ prefix: 'donor-avatars', mimeType: inspected.mimeType });
      await this.storage.put('public', key, stripped, inspected.mimeType);
      const publicUrl = this.storage.publicUrl(key);
      if (!publicUrl) throw new ConflictException('Could not generate public URL for avatar');
      url = publicUrl;
    } else if (this.config.isProduction) {
      // Production keeps photos in the object store; the database is not a
      // stand-in for it. Refused before anything is written.
      throw new ServiceUnavailableException(
        'Photo storage is not configured on this server, so the photo was not saved. Nothing was changed.',
      );
    } else {
      // No object store (a development machine): the photo is kept inline,
      // and every `GET /me` carries it — so it has to be small.
      if (stripped.byteLength > MAX_INLINE_AVATAR_BYTES) {
        throw new ValidationException(
          [
            {
              code: 'file_too_large',
              field: 'file',
              message: `Without photo storage on this server, a profile photo can be at most ${MAX_INLINE_AVATAR_BYTES / 1024} KB.`,
            },
          ],
          'That file is too large to store here.',
        );
      }
      url = inlineAvatarUrl(inspected.mimeType, stripped);
    }

    await this.database.db
      .update(donors)
      .set({ avatarUrl: url, updatedAt: new Date() })
      .where(eq(donors.id, donorId));

    await this.audit.record({
      action: 'donor.avatar_updated',
      entityType: 'donor',
      entityId: donorId,
      actorType: 'donor',
      userId: donorId,
      ...context,
    });

    return { avatarUrl: url };
  }

  /**
   * Remove the donor profile picture, reverting to default initials.
   */
  async removeAvatar(donorId: string, context: ActorContext) {
    await this.database.db
      .update(donors)
      .set({ avatarUrl: null, updatedAt: new Date() })
      .where(eq(donors.id, donorId));

    await this.audit.record({
      action: 'donor.avatar_removed',
      entityType: 'donor',
      entityId: donorId,
      actorType: 'donor',
      userId: donorId,
      ...context,
    });

    return { avatarUrl: null };
  }

  // -------------------------------------------------------------------------
  // Email change, verified (Phase 12)
  // -------------------------------------------------------------------------

  /**
   * Start changing the account's email address.
   *
   * ══════════════════════════════════════════════════════════════════════════
   * THE NEW ADDRESS MUST BE PROVEN BEFORE IT COUNTS.
   *
   * The email is the account: sign-in codes go to it, guest donations attach
   * to it. It used to change on a plain PATCH, so a donor could claim any
   * address — and with it the future donations and receipts of whoever owns
   * it.
   *
   * Now a six-digit code is sent to the NEW address and the change happens
   * only when that code comes back (`verifyEmailChange`). Nothing is said here
   * about whether the address already has an account — that is only checked
   * once the requester has proven they own it.
   * ══════════════════════════════════════════════════════════════════════════
   */
  async requestEmailChange(donorId: string, newEmail: string, context: ActorContext) {
    const email = normaliseEmail(newEmail);
    const current = await this.profileRow(donorId);

    if (current.email && normaliseEmail(current.email) === email) {
      throw new ValidationException(
        [{ field: 'email', code: 'unchanged', message: 'That is already your email address.' }],
        'That is already your email address.',
      );
    }

    const identifier = emailChangeIdentifier(donorId, email);
    const [recent] = await this.database.db
      .select({ count: sql<number>`count(*)::int` })
      .from(otpCodes)
      .where(
        and(
          eq(otpCodes.identifier, identifier),
          gt(otpCodes.createdAt, new Date(Date.now() - 15 * 60_000)),
        ),
      );
    if ((recent?.count ?? 0) >= 3) {
      throw new RateLimitException('Too many codes requested. Try again in a few minutes.');
    }

    const code = String(randomInt(100_000, 1_000_000));
    await this.database.db.insert(otpCodes).values({
      identifier,
      purpose: EMAIL_CHANGE_PURPOSE,
      codeHash: hashCode(code),
      expiresAt: new Date(Date.now() + EMAIL_CHANGE_TTL_MINUTES * 60_000),
      ipAddress: context.ipAddress ?? null,
    });

    try {
      await this.queue.enqueue(
        QUEUE_NAMES.EMAIL,
        'donor.login_code',
        {
          email,
          name: [current.firstName, current.lastName].filter(Boolean).join(' ').trim() || null,
          code,
          ttlMinutes: EMAIL_CHANGE_TTL_MINUTES,
          purpose: 'email_change',
        },
        { removeOnComplete: true, removeOnFail: { age: EMAIL_CHANGE_TTL_MINUTES * 60 } },
      );
    } catch (error) {
      this.logger.error(
        `Could not enqueue an email-change code: ${error instanceof Error ? error.message : 'unknown error'}`,
      );
    }

    // Development only, exactly as the sign-in code (never in production).
    if (this.config.mockDataEnabled) {
      this.logger.warn(`[dev] Email-change code for ${email}: ${code}`);
    }

    await this.audit.record({
      action: 'donor.email_change_requested',
      entityType: 'donor',
      entityId: donorId,
      actorType: 'donor',
      userId: donorId,
      newValues: { newEmailHandle: emailHandle(email) },
      ...context,
    });

    return { sent: true as const };
  }

  /** Finish an email change: the code sent to the new address, entered. */
  async verifyEmailChange(donorId: string, newEmail: string, code: string, context: ActorContext) {
    const email = normaliseEmail(newEmail);
    const identifier = emailChangeIdentifier(donorId, email);

    const [record] = await this.database.db
      .select()
      .from(otpCodes)
      .where(
        and(
          eq(otpCodes.identifier, identifier),
          eq(otpCodes.purpose, EMAIL_CHANGE_PURPOSE),
          isNull(otpCodes.consumedAt),
          gt(otpCodes.expiresAt, new Date()),
        ),
      )
      .orderBy(desc(otpCodes.createdAt))
      .limit(1);

    const failed = async (reason: string) =>
      this.audit.record({
        action: 'donor.email_change_failed',
        entityType: 'donor',
        entityId: donorId,
        actorType: 'donor',
        userId: donorId,
        newValues: { reason, newEmailHandle: emailHandle(email) },
        severity: 'warning',
        ...context,
      });

    if (!record) {
      await failed('no_live_code');
      throw new UnauthenticatedException('That code has expired. Request a new one.');
    }
    // The guess is claimed atomically BEFORE it is compared, so parallel
    // guesses cannot exceed the limit (`claimOtpAttempt`, 2026-11-27).
    if (
      record.attempts >= EMAIL_CHANGE_MAX_ATTEMPTS ||
      !(await claimOtpAttempt(this.database.db, record.id, EMAIL_CHANGE_MAX_ATTEMPTS))
    ) {
      await failed('too_many_attempts');
      throw new RateLimitException('Too many attempts on this code. Request a new one.');
    }

    const presented = Buffer.from(hashCode(code));
    const matches =
      presented.length === record.codeHash.length &&
      timingSafeEqual(presented, Buffer.from(record.codeHash));
    if (!matches) {
      // Already counted by the claim above.
      await failed('wrong_code');
      throw new UnauthenticatedException('That code is not correct.');
    }

    await this.database.db
      .update(otpCodes)
      .set({ consumedAt: new Date() })
      .where(eq(otpCodes.id, record.id));

    // Only now — the requester owns the mailbox — is a clash worth reporting.
    const [taken] = await this.database.db
      .select({ id: donors.id })
      .from(donors)
      .where(and(sql`lower(btrim(${donors.email})) = ${email}`, ne(donors.id, donorId)))
      .limit(1);
    if (taken) {
      await failed('address_in_use');
      throw new ConflictException(
        'That address already belongs to another account. Sign in with it, or contact us to merge the two.',
      );
    }

    const before = await this.profileRow(donorId);
    try {
      await this.database.db
        .update(donors)
        .set({ email, updatedAt: new Date() })
        .where(eq(donors.id, donorId));
    } catch (error) {
      // The unique index (`donors_email_lower_unique`) caught a race.
      if ((error as { code?: string }).code === '23505') {
        throw new ConflictException('That address already belongs to another account.');
      }
      throw error;
    }

    await this.audit.record({
      action: 'donor.email_change_verified',
      entityType: 'donor',
      entityId: donorId,
      actorType: 'donor',
      userId: donorId,
      oldValues: { email: before.email },
      newValues: { email },
      severity: 'warning',
      ...context,
    });

    return this.profile(donorId);
  }

  /** The subset of a donor row worth diffing, with the tax id reduced to a flag. */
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
    };
  }

  // -------------------------------------------------------------------------
  // Settings
  // -------------------------------------------------------------------------

  async settings(donorId: string) {
    const [row] = await this.database.db
      .select({
        communicationConsent: donors.communicationConsent,
        emailOptIn: donors.emailOptIn,
        smsOptIn: donors.smsOptIn,
        whatsappOptIn: donors.whatsappOptIn,
        notifyCampaignUpdates: donors.notifyCampaignUpdates,
        notifyImpactUpdates: donors.notifyImpactUpdates,
        notifyNewsletter: donors.notifyNewsletter,
        isAnonymous: donors.isAnonymous,
      })
      .from(donors)
      .where(eq(donors.id, donorId))
      .limit(1);

    if (!row) throw new NotFoundException('Donor not found');
    return row;
  }

  async updateSettings(donorId: string, input: UpdateSettingsInput, context: ActorContext) {
    const before = await this.settings(donorId);

    const patch: Record<string, boolean> = {};
    for (const key of [
      'communicationConsent',
      'emailOptIn',
      'smsOptIn',
      'whatsappOptIn',
      'notifyCampaignUpdates',
      'notifyImpactUpdates',
      'notifyNewsletter',
      'isAnonymous',
    ] as const) {
      if (input[key] !== undefined) patch[key] = input[key];
    }

    if (Object.keys(patch).length === 0) return before;

    await this.database.db
      .update(donors)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(donors.id, donorId));

    /**
     * Consent changes are audited because they are the answer to "why did you
     * email me?" — and to its more serious cousin, "prove I agreed".
     */
    await this.audit.record({
      action: 'donor.settings_updated',
      entityType: 'donor',
      entityId: donorId,
      actorType: 'donor',
      userId: donorId,
      oldValues: before,
      newValues: { ...before, ...patch },
      ...context,
    });

    return this.settings(donorId);
  }

  // -------------------------------------------------------------------------
  // Donations
  // -------------------------------------------------------------------------

  async donations(donorId: string, query: MyDonationsQuery): Promise<PaginatedResult<unknown>> {
    const filters: SQL[] = [eq(donations.donorId, donorId)];

    if (query.status && query.status !== 'all') {
      filters.push(eq(donations.status, query.status));
    }
    if (query.campaignId) filters.push(eq(donations.campaignId, query.campaignId));
    if (query.from) filters.push(gte(donations.donationDate, query.from));
    if (query.to) filters.push(lte(donations.donationDate, query.to));
    if (query.q) {
      filters.push(
        or(
          ilike(donations.reference, `%${query.q.trim()}%`),
          ilike(campaigns.title, `%${query.q.trim()}%`),
        )!,
      );
    }

    const where = and(...filters);

    const totalRows = await this.database.db
      .select({ total: sql<number>`count(*)::int` })
      .from(donations)
      .leftJoin(campaigns, eq(campaigns.id, donations.campaignId))
      .where(where);

    let orderByClause: SQL = desc(donations.donationDate);
    if (query.sort) {
      switch (query.sort) {
        case 'donationDate':
        case 'date':
        case 'createdAt':
          orderByClause = asc(donations.donationDate);
          break;
        case '-donationDate':
        case '-date':
        case '-createdAt':
          orderByClause = desc(donations.donationDate);
          break;
        case 'amount':
          orderByClause = asc(donations.amount);
          break;
        case '-amount':
          orderByClause = desc(donations.amount);
          break;
        default:
          orderByClause = desc(donations.donationDate);
      }
    }

    const rows = await this.database.db
      .select({
        id: donations.id,
        reference: donations.reference,
        amount: donations.amount,
        status: donations.status,
        donationType: donations.donationType,
        donationDate: donations.donationDate,
        completedAt: donations.completedAt,
        anonymous: donations.anonymous,
        campaignId: donations.campaignId,
        campaignTitle: campaigns.title,
        campaignSlug: campaigns.slug,
        campaignCategory: campaigns.category,
        campaignCoverImage: campaigns.coverImage,
        receiptId: donations.receiptId,
        receiptNumber: receipts.receiptNumber,
      })
      .from(donations)
      .leftJoin(campaigns, eq(campaigns.id, donations.campaignId))
      .leftJoin(receipts, eq(receipts.id, donations.receiptId))
      .where(where)
      .orderBy(orderByClause)
      .limit(query.limit)
      .offset(offsetFor(query.page, query.limit));

    return paginate(rows, query.page, query.limit, totalRows[0]?.total ?? 0);
  }

  /**
   * One donation, with its lines.
   *
   * The donation is fetched WITH the donor filter, so an id belonging to
   * somebody else never loads. The payment is joined on afterwards and exposes
   * only what a donor needs to recognise their own payment — method, last four
   * digits, when it settled. No provider order id, no provider payment id, no
   * fee, no international flag: those are reconciliation details and they
   * belong to Finance.
   */
  async donation(donorId: string, id: string) {
    const [row] = await this.database.db
      .select({
        id: donations.id,
        reference: donations.reference,
        amount: donations.amount,
        status: donations.status,
        donationType: donations.donationType,
        donationDate: donations.donationDate,
        completedAt: donations.completedAt,
        anonymous: donations.anonymous,
        donorMessage: donations.donorMessage,
        dedication: donations.dedication,
        campaignId: donations.campaignId,
        campaignTitle: campaigns.title,
        campaignSlug: campaigns.slug,
        campaignCategory: campaigns.category,
        receiptId: donations.receiptId,
        receiptNumber: receipts.receiptNumber,
      })
      .from(donations)
      .leftJoin(campaigns, eq(campaigns.id, donations.campaignId))
      .leftJoin(receipts, eq(receipts.id, donations.receiptId))
      .where(and(eq(donations.id, id), eq(donations.donorId, donorId)))
      .limit(1);

    if (!row) throw new NotFoundException('Donation not found');

    const items = await this.database.db
      .select({
        id: donationItems.id,
        itemType: donationItems.itemType,
        itemName: donationItems.itemName,
        quantity: donationItems.quantity,
        unitPrice: donationItems.unitPrice,
        totalPrice: donationItems.totalPrice,
        fulfilledQuantity: donationItems.fulfilledQuantity,
      })
      .from(donationItems)
      .where(eq(donationItems.donationId, id));

    const [payment] = await this.database.db
      .select({
        status: payments.status,
        method: payments.method,
        cardLast4: payments.cardLast4,
        paidAt: payments.paidAt,
      })
      .from(payments)
      .where(eq(payments.donationId, id))
      .limit(1);

    return { ...row, items, payment: payment ?? null };
  }

  /**
   * The receipt for one donation.
   *
   * Reached THROUGH the donation rather than by receipt id, so the same
   * ownership filter applies. A receipt also carries `donorId` of its own and
   * that is checked as well — belt and braces on the one document in the system
   * a donor might forward to their accountant.
   */
  async receipt(donorId: string, donationId: string) {
    const [row] = await this.database.db
      .select({
        receiptNumber: receipts.receiptNumber,
        financialYear: receipts.financialYear,
        donorName: receipts.donorName,
        donorEmail: receipts.donorEmail,
        campaignTitle: receipts.campaignTitle,
        programTitle: receipts.programTitle,
        amount: receipts.amount,
        lineItems: receipts.lineItems,
        paymentReference: receipts.paymentReference,
        eightyGEligible: receipts.eightyGEligible,
        registrationNumber: receipts.registrationNumber,
        issuedAt: receipts.issuedAt,
        donationReference: donations.reference,
        organisationSnapshot: receipts.organisationSnapshot,
        donorAddress: receipts.donorAddress,
        donorPanMasked: receipts.donorPanMasked,
        paymentMode: receipts.paymentMode,
      })
      .from(receipts)
      .innerJoin(donations, eq(donations.id, receipts.donationId))
      .where(
        and(
          eq(receipts.donationId, donationId),
          eq(receipts.donorId, donorId),
          eq(donations.donorId, donorId),
        ),
      )
      .limit(1);

    if (!row) {
      throw new NotFoundException(
        'No receipt for that donation. A receipt is issued once a payment is confirmed.',
      );
    }

    /*
      The organisation as the receipt printed it: its own snapshot (0038), or —
      for a receipt issued before snapshots — the live settings, as its PDF is
      drawn. Never demo values: the settings rows hold only what was entered.
    */
    const { organisationSnapshot, ...receipt } = row;
    return {
      ...receipt,
      organisation:
        organisationFromSnapshot(organisationSnapshot) ??
        (await loadLiveOrganisation(this.database)),
    };
  }

  /**
   * The donor's OWN copy of a receipt, as a PDF — the same document the
   * confirmation email attaches: the payment id, and the donor's address,
   * masked PAN, email and phone (owner, 2026-11-23). Behind the donor's
   * session and the same ownership filter as `receipt()`; the copy anyone can
   * download through the donation's public link stays name-only.
   */
  async receiptPdf(
    donorId: string,
    donationId: string,
  ): Promise<{ filename: string; pdf: Buffer }> {
    const [row] = await this.database.db
      .select({
        ...RECEIPT_DOCUMENT_COLUMNS,
        // The donor's live contact, for a receipt from before 0038 only —
        // what that receipt's emailed copy has always printed.
        liveEmail: donors.email,
        livePhone: donors.phone,
        liveCity: donors.city,
        liveState: donors.state,
      })
      .from(receipts)
      .innerJoin(donations, eq(donations.id, receipts.donationId))
      .leftJoin(donors, eq(donors.id, receipts.donorId))
      .where(
        and(
          eq(receipts.donationId, donationId),
          eq(receipts.donorId, donorId),
          eq(donations.donorId, donorId),
          isNull(receipts.supersededById),
        ),
      )
      .limit(1);

    if (!row) {
      throw new NotFoundException(
        'No receipt for that donation. A receipt is issued once a payment is confirmed.',
      );
    }

    const pdf = await renderReceiptPdf(
      receiptPdfInput('donor', row, {
        verifyUrl: `${this.config.appPublicUrl}/donation/${row.donationReference}`,
        liveOrganisation: row.organisationSnapshot
          ? null
          : await loadLiveOrganisation(this.database),
        legacyDonor: {
          email: row.liveEmail,
          phone: row.livePhone,
          place: [row.liveCity, row.liveState].filter(Boolean).join(', ') || null,
        },
      }),
    );

    return { filename: receiptFilename(row.receiptNumber), pdf };
  }

  // -------------------------------------------------------------------------
  // Campaigns
  // -------------------------------------------------------------------------

  /**
   * Campaigns this donor has actually funded.
   *
   * SUCCESSFUL donations only. A pending or failed attempt is not support, and
   * listing it here would tell a donor they had funded something they had not.
   *
   * `contributed` is summed from the donor's OWN donations, never from the
   * campaign's total.
   */
  async supportedCampaigns(donorId: string, query: PaginationQuery) {
    const where = and(eq(donations.donorId, donorId), eq(donations.status, 'successful'));

    const totalRows = await this.database.db
      .select({ total: sql<number>`count(DISTINCT ${donations.campaignId})::int` })
      .from(donations)
      .where(where);

    const rows = await this.database.db
      .select({
        campaignId: campaigns.id,
        title: campaigns.title,
        slug: campaigns.slug,
        coverImage: campaigns.coverImage,
        category: campaigns.category,
        status: campaigns.status,
        fundraisingGoal: campaigns.fundraisingGoal,
        amountRaised: campaigns.amountRaised,
        contributed: sql<number>`sum(${donations.amount})::bigint`,
        donationCount: sql<number>`count(*)::int`,
        lastDonatedAt: sql<Date>`max(${donations.donationDate})`,
      })
      .from(donations)
      .innerJoin(campaigns, eq(campaigns.id, donations.campaignId))
      .where(where)
      .groupBy(
        campaigns.id,
        campaigns.title,
        campaigns.slug,
        campaigns.coverImage,
        campaigns.category,
        campaigns.status,
        campaigns.fundraisingGoal,
        campaigns.amountRaised,
      )
      .orderBy(desc(sql`max(${donations.donationDate})`))
      .limit(query.limit)
      .offset(offsetFor(query.page, query.limit));

    return paginate(rows, query.page, query.limit, totalRows[0]?.total ?? 0);
  }

  async savedCampaigns(donorId: string, query: PaginationQuery) {
    const where = eq(savedCampaigns.donorId, donorId);

    const totalRows = await this.database.db
      .select({ total: sql<number>`count(*)::int` })
      .from(savedCampaigns)
      .where(where);

    const rows = await this.database.db
      .select({
        campaignId: campaigns.id,
        title: campaigns.title,
        slug: campaigns.slug,
        coverImage: campaigns.coverImage,
        category: campaigns.category,
        status: campaigns.status,
        // Its `shortDescription` is its story's first lines (2026-11-29).
        storyStart: CAMPAIGN_STORY_START,
        fundraisingGoal: campaigns.fundraisingGoal,
        amountRaised: campaigns.amountRaised,
        savedAt: savedCampaigns.createdAt,
      })
      .from(savedCampaigns)
      .innerJoin(campaigns, eq(campaigns.id, savedCampaigns.campaignId))
      .where(where)
      .orderBy(desc(savedCampaigns.createdAt))
      .limit(query.limit)
      .offset(offsetFor(query.page, query.limit));

    return paginate(rows.map(withStorySummary), query.page, query.limit, totalRows[0]?.total ?? 0);
  }

  /**
   * Save a campaign.
   *
   * IDEMPOTENT. Saving something already saved is a success, not a 409 — the
   * donor asked for it to be saved and it is saved. `onConflictDoNothing` on the
   * unique index handles the double-tap, where a check-then-insert would race
   * two requests that both read "not saved".
   *
   * A campaign must EXIST to be saved, and the check is deliberately not
   * `status = 'published'`: a donor who saved a campaign that has since been
   * paused should keep their bookmark.
   */
  async saveCampaign(donorId: string, campaignId: string) {
    const [campaign] = await this.database.db
      .select({ id: campaigns.id })
      .from(campaigns)
      .where(eq(campaigns.id, campaignId))
      .limit(1);

    if (!campaign) throw new NotFoundException('Campaign not found');

    await this.database.db
      .insert(savedCampaigns)
      .values({ donorId, campaignId })
      .onConflictDoNothing();

    return { saved: true as const, campaignId };
  }

  /** Also idempotent: removing a bookmark that is not there is a success. */
  async unsaveCampaign(donorId: string, campaignId: string) {
    await this.database.db
      .delete(savedCampaigns)
      .where(and(eq(savedCampaigns.donorId, donorId), eq(savedCampaigns.campaignId, campaignId)));

    return { saved: false as const, campaignId };
  }

  // -------------------------------------------------------------------------
  // Impact and updates
  // -------------------------------------------------------------------------

  /**
   * What this donor's giving actually bought.
   *
   * ══════════════════════════════════════════════════════════════════════════
   * EVERY NUMBER HERE IS SUMMED FROM THIS DONOR'S OWN CONFIRMED DONATION LINES.
   *
   * Decision A14: no fabricated statistics. There is no multiplier, no
   * "your ₹5,000 fed 20 families", no share of a campaign's headline figure
   * apportioned by contribution. A donor who bought three school kits is told
   * they bought three school kits, because that is a fact the database holds.
   *
   * `itemsProvided` counts PRODUCT lines only. A custom amount does not buy a
   * countable thing, so counting it as one would be inventing the very number
   * this rule exists to prevent.
   * ══════════════════════════════════════════════════════════════════════════
   */
  async impact(donorId: string) {
    const [totals] = await this.database.db
      .select({
        totalGiven: sql<number>`coalesce(sum(${donations.amount}), 0)::bigint`,
        donationCount: sql<number>`count(*)::int`,
        campaignsSupported: sql<number>`count(DISTINCT ${donations.campaignId})::int`,
        firstDonatedAt: sql<Date | null>`min(${donations.donationDate})`,
        lastDonatedAt: sql<Date | null>`max(${donations.donationDate})`,
      })
      .from(donations)
      .where(and(eq(donations.donorId, donorId), eq(donations.status, 'successful')));

    const items = await this.database.db
      .select({
        itemName: donationItems.itemName,
        quantity: sql<number>`sum(${donationItems.quantity})::int`,
        amount: sql<number>`sum(${donationItems.totalPrice})::bigint`,
      })
      .from(donationItems)
      .innerJoin(donations, eq(donations.id, donationItems.donationId))
      .where(
        and(
          eq(donations.donorId, donorId),
          eq(donations.status, 'successful'),
          eq(donationItems.itemType, 'product'),
        ),
      )
      .groupBy(donationItems.itemName)
      .orderBy(desc(sql`sum(${donationItems.quantity})`));

    return {
      totalGiven: Number(totals?.totalGiven ?? 0),
      donationCount: totals?.donationCount ?? 0,
      campaignsSupported: totals?.campaignsSupported ?? 0,
      firstDonatedAt: totals?.firstDonatedAt ?? null,
      lastDonatedAt: totals?.lastDonatedAt ?? null,
      itemsProvided: items,
    };
  }

  /**
   * Published impact updates from campaigns this donor funded.
   *
   * NOT a notification system with read/unread state — there is no
   * notifications table for donors, and inventing one to hold a boolean would
   * be a bigger commitment than this screen earns. It is the honest thing the
   * data supports: news from the work you paid for, newest first.
   *
   * `isPublic` is respected. An unpublished update is unpublished for everybody,
   * including the people who funded it.
   */
  async updates(donorId: string, query: PaginationQuery) {
    const funded = await this.database.db
      .selectDistinct({ campaignId: donations.campaignId })
      .from(donations)
      .where(and(eq(donations.donorId, donorId), eq(donations.status, 'successful')));

    const campaignIds = funded
      .map((row) => row.campaignId)
      .filter((id): id is string => id !== null);

    if (campaignIds.length === 0) {
      return paginate([], query.page, query.limit, 0);
    }

    const where = and(
      inArray(impactUpdates.campaignId, campaignIds),
      eq(impactUpdates.isPublic, true),
      sql`${impactUpdates.publishedAt} IS NOT NULL`,
    );

    const totalRows = await this.database.db
      .select({ total: sql<number>`count(*)::int` })
      .from(impactUpdates)
      .where(where);

    const rows = await this.database.db
      .select({
        id: impactUpdates.id,
        title: impactUpdates.title,
        description: impactUpdates.description,
        images: impactUpdates.images,
        location: impactUpdates.location,
        state: impactUpdates.state,
        impactDate: impactUpdates.impactDate,
        metricType: impactUpdates.metricType,
        metricValue: impactUpdates.metricValue,
        metricUnit: impactUpdates.metricUnit,
        publishedAt: impactUpdates.publishedAt,
        campaignId: impactUpdates.campaignId,
        campaignTitle: campaigns.title,
        campaignSlug: campaigns.slug,
      })
      .from(impactUpdates)
      .leftJoin(campaigns, eq(campaigns.id, impactUpdates.campaignId))
      .where(where)
      .orderBy(desc(impactUpdates.publishedAt))
      .limit(query.limit)
      .offset(offsetFor(query.page, query.limit));

    return paginate(rows, query.page, query.limit, totalRows[0]?.total ?? 0);
  }

  // -------------------------------------------------------------------------
  // Overview
  // -------------------------------------------------------------------------

  /** Everything the dashboard landing page needs, in one round trip. */
  async overview(donorId: string) {
    const [profile, impact, recent, saved] = await Promise.all([
      this.profile(donorId),
      this.impact(donorId),
      this.donations(donorId, { page: 1, limit: 5, status: 'all' } as MyDonationsQuery),
      this.savedCampaigns(donorId, { page: 1, limit: 4 } as PaginationQuery),
    ]);

    return {
      profile,
      impact,
      recentDonations: recent.items,
      savedCampaigns: saved.items,
    };
  }
}

const EMAIL_CHANGE_PURPOSE = 'email_change';
const EMAIL_CHANGE_TTL_MINUTES = 10;
const EMAIL_CHANGE_MAX_ATTEMPTS = 5;

/**
 * An email-change code is bound to BOTH the account and the new address, so a
 * code issued for one account cannot be used on another, nor for a different
 * address than the one it was sent to.
 */
function emailChangeIdentifier(donorId: string, email: string): string {
  return `email_change:${donorId}:${email}`;
}

function hashCode(code: string): string {
  return createHash('sha256').update(code).digest('hex');
}

/** A pseudonymous handle for an address in an audit entry. */
function emailHandle(email: string): string {
  return createHash('sha256').update(email).digest('hex').slice(0, 16);
}
