import { createHash, timingSafeEqual } from 'node:crypto';

import { Inject, Injectable, Logger } from '@nestjs/common';
import { and, eq, isNull, sql } from 'drizzle-orm';

import { donations, donors, receipts, settings, type DatabaseClient } from '@sailent/database';
import {
  form10BDDeadline,
  indianFinancialYearOf,
  normaliseEmail,
  offers80GFrom,
  registrationDetailsSchema,
  taxDetailsOpen,
  type TaxClaim,
} from '@sailent/validation';

import { AuditService } from '../audit/audit.service.js';
import { DATABASE } from '../database/database.module.js';
import { RedisService } from '../redis/redis.service.js';
import {
  ConflictException,
  NotFoundException,
  RateLimitException,
  ServiceUnavailableException,
  ValidationException,
} from '../../common/exceptions.js';
import {
  DONATION_TAX_ID_CONTEXT,
  FieldEncryptionService,
} from '../../common/security/field-encryption.service.js';

/** What the public donation status carries about an 80G claim. Facts about THIS donation only. */
export interface TaxDetailsStatus {
  /** The donation carries its own PAN (given at checkout or after paying). */
  recorded: boolean;
  /** A PAN can be added now, from the donation's page. */
  canAdd: boolean;
  /** ISO time: the last moment one can be added (31 May after the year, IST). */
  deadline: string;
}

/** Failed email matches allowed per donation per day before adding is refused. */
const MAX_FAILURES_PER_DAY = 5;

type TaxColumns = Pick<
  typeof donations.$inferInsert,
  | 'taxIdType'
  | 'taxIdNumber'
  | 'taxName'
  | 'taxAddressLine1'
  | 'taxAddressLine2'
  | 'taxCity'
  | 'taxState'
  | 'taxPostalCode'
  | 'taxDetailsSource'
  | 'taxDetailsAt'
  | 'taxIdCaptured'
>;

/**
 * 80G claims on donations (owner, 2026-11-27).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE CLAIM BELONGS TO THE DONATION, NEVER TO THE DONOR'S ACCOUNT.
 *
 * Checkout is unauthenticated and attaches to an existing account without
 * changing it (Phase 12). Writing a PAN onto `donors` from here would let
 * anybody who knows an address set that person's PAN, and the donor column's
 * unique hash would answer "is this PAN on file?" to whoever asked. A
 * donation is also exactly what Form 10BD reports, so the claim lives on it;
 * the donor profile's PAN remains the fallback.
 *
 * THE PAN IS ENCRYPTED BEFORE ANY WRITE, under the donation column's own
 * associated data. No key, no claim: the request is refused with nothing
 * written, never accepted with the PAN quietly dropped.
 *
 * ADDING ONE AFTER PAYMENT needs the donation's link AND the email it was made
 * with (owner, 2026-11-27): the link travels in forwarded emails and in the
 * QR code on every receipt, and somebody holding it must not be able to put
 * their own PAN on another person's donation. It is write-once, refused once
 * the receipt already printed a PAN, and closes at the Form 10BD deadline.
 * ══════════════════════════════════════════════════════════════════════════
 */
@Injectable()
export class DonationTaxClaimsService {
  private readonly logger = new Logger(DonationTaxClaimsService.name);

  constructor(
    @Inject(DATABASE) private readonly database: DatabaseClient,
    private readonly encryption: FieldEncryptionService,
    private readonly redis: RedisService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Whether the foundation can accept an 80G claim on a donation of financial
   * year `financialYear`, from Admin → Settings as it stands now.
   */
  async offers80G(financialYear: number): Promise<boolean> {
    const [row] = await this.database.db
      .select({ value: settings.value })
      .from(settings)
      .where(eq(settings.key, 'registration_details'))
      .limit(1);
    const parsed = registrationDetailsSchema.safeParse(row?.value);
    return offers80GFrom(parsed.success ? parsed.data : null, financialYear);
  }

  /**
   * The donation columns for a claim — the PAN encrypted FIRST, so a missing
   * key refuses the request before anything is written.
   */
  columnsFor(
    claim: TaxClaim,
    source: 'checkout' | 'after_payment',
    name: string,
    at: Date = new Date(),
  ): TaxColumns {
    if (!this.encryption.isConfigured) {
      throw new ServiceUnavailableException(
        source === 'checkout'
          ? 'We can’t record a PAN on this server right now, so nothing was charged. Turn off “I want to claim 80G tax relief” to give now.'
          : 'We can’t record a PAN on this server right now. Please try again later.',
      );
    }
    return {
      taxIdType: 'pan',
      taxIdNumber: this.encryption.encrypt(claim.pan, DONATION_TAX_ID_CONTEXT),
      taxName: name.trim().slice(0, 200),
      taxAddressLine1: claim.addressLine1,
      taxAddressLine2: claim.addressLine2 ?? null,
      taxCity: claim.city,
      taxState: claim.state,
      taxPostalCode: claim.postalCode,
      taxDetailsSource: source,
      taxDetailsAt: at,
      taxIdCaptured: true,
    };
  }

  /**
   * The claim's state for a donation's public page.
   *
   * From this donation's own facts only — never the donor profile, which the
   * holder of a donation link has no business learning about. `receiptHasPan`
   * is the receipt's frozen masked PAN: a receipt that printed one already
   * reports a PAN, so there is nothing to add.
   */
  async statusFor(row: {
    status: string;
    taxIdCaptured: boolean;
    receiptHasPan: boolean | null;
    financialYear: number;
  }): Promise<TaxDetailsStatus> {
    const deadline = form10BDDeadline(row.financialYear).toISOString();
    const recorded = row.taxIdCaptured;
    if (row.status !== 'successful' || recorded || row.receiptHasPan) {
      return { recorded, canAdd: false, deadline };
    }
    const canAdd = taxDetailsOpen(row.financialYear) && (await this.offers80G(row.financialYear));
    return { recorded, canAdd, deadline };
  }

  /** The financial year a donation is reported in: its receipt's, else when it completed. */
  static financialYearOf(row: {
    receiptFinancialYear: number | null;
    completedAt: Date | null;
    donationDate: Date;
  }): number {
    return row.receiptFinancialYear ?? indianFinancialYearOf(row.completedAt ?? row.donationDate);
  }

  /**
   * Add a PAN and address to a paid donation, from its page.
   *
   * Refusals, in order: unknown reference (404); too many wrong emails today
   * (429); the wrong email (422 on `email`); then the donation's state — not
   * paid, already recorded, already on the receipt, 80G not available for its
   * year, past the deadline (409, each with its own detail code).
   */
  async addAfterPayment(
    reference: string,
    body: { email: string; claim: TaxClaim },
    context: { ipAddress?: string; userAgent?: string },
  ): Promise<{ recorded: true }> {
    const [row] = await this.database.db
      .select({
        id: donations.id,
        status: donations.status,
        taxIdCaptured: donations.taxIdCaptured,
        completedAt: donations.completedAt,
        donationDate: donations.donationDate,
        donorEmail: donors.email,
        donorFirst: donors.firstName,
        donorLast: donors.lastName,
        receiptName: receipts.donorName,
        receiptFinancialYear: receipts.financialYear,
        receiptHasPan: sql<boolean>`${receipts.donorPanMasked} IS NOT NULL`,
      })
      .from(donations)
      .leftJoin(donors, eq(donors.id, donations.donorId))
      .leftJoin(receipts, eq(receipts.id, donations.receiptId))
      .where(eq(donations.reference, reference))
      .limit(1);

    if (!row) throw new NotFoundException('Donation');

    const failuresKey = `taxclaim:fail:${sha256(reference).toString('hex')}`;
    if ((await this.failures(failuresKey)) >= MAX_FAILURES_PER_DAY) {
      throw new RateLimitException(
        'Too many attempts for this donation today. Please try again tomorrow, or contact us.',
      );
    }

    if (!row.donorEmail || !sameEmail(body.email, row.donorEmail)) {
      await this.recordFailure(failuresKey);
      await this.audit.record({
        action: 'donation.tax_details_refused',
        entityType: 'donation',
        entityId: row.id,
        actorType: 'donor',
        reason: 'email_mismatch',
        severity: 'warning',
        ...context,
      });
      throw new ValidationException(
        [
          {
            field: 'email',
            code: 'mismatch',
            message: 'That isn’t the email address this donation was made with.',
          },
        ],
        'Enter the email address you gave when you donated.',
      );
    }

    const financialYear = DonationTaxClaimsService.financialYearOf(row);

    if (row.status !== 'successful') {
      throw refusal('not_paid', 'A PAN can be added once this donation has been paid.');
    }
    if (row.taxIdCaptured) {
      throw refusal('already_recorded', 'A PAN is already recorded for this donation.');
    }
    if (row.receiptHasPan) {
      throw refusal(
        'on_receipt',
        'Your receipt already carries the PAN from your profile, and that is what we report.',
      );
    }
    if (!(await this.offers80G(financialYear))) {
      throw refusal(
        'not_offered',
        'We can’t accept an 80G claim for this donation. Please contact us if you think this is wrong.',
      );
    }
    if (!taxDetailsOpen(financialYear)) {
      throw refusal(
        'closed',
        'The deadline for adding a PAN to this donation has passed. Please contact us.',
      );
    }

    const name =
      row.receiptName ?? ([row.donorFirst, row.donorLast].filter(Boolean).join(' ') || 'Donor');
    const columns = this.columnsFor(body.claim, 'after_payment', name);

    // Write-once, atomically: two submissions racing get one success.
    const updated = await this.database.db
      .update(donations)
      .set({ ...columns, updatedAt: new Date() })
      .where(
        and(
          eq(donations.id, row.id),
          eq(donations.status, 'successful'),
          isNull(donations.taxIdNumber),
        ),
      )
      .returning({ id: donations.id });

    if (updated.length === 0) {
      throw refusal('already_recorded', 'A PAN is already recorded for this donation.');
    }

    await this.audit.record({
      action: 'donation.tax_details_added',
      entityType: 'donation',
      entityId: row.id,
      actorType: 'donor',
      // Flags only: never the PAN, and never the address.
      newValues: { taxDetails: true, source: 'after_payment' },
      severity: 'info',
      ...context,
    });

    return { recorded: true };
  }

  private async failures(key: string): Promise<number> {
    try {
      return Number((await this.redis.getClient().get(key)) ?? 0);
    } catch (error) {
      this.logger.warn(
        `Tax-details attempt counter unavailable: ${error instanceof Error ? error.message : 'unknown'}`,
      );
      return 0;
    }
  }

  private async recordFailure(key: string): Promise<void> {
    try {
      const client = this.redis.getClient();
      const count = await client.incr(key);
      if (count === 1) await client.expire(key, 24 * 60 * 60);
    } catch {
      // The per-client throttle still applies; a cache outage must not lock a donor out.
    }
  }
}

function refusal(code: string, message: string): ConflictException {
  return new ConflictException(message, [{ field: 'taxDetails', code, message }]);
}

function sha256(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

/** Compares two email addresses, normalised, without leaking where they differ. */
function sameEmail(given: string, stored: string): boolean {
  return timingSafeEqual(sha256(normaliseEmail(given)), sha256(normaliseEmail(stored)));
}
