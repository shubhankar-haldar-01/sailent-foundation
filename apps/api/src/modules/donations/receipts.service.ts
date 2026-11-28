import { Inject, Injectable, Logger } from '@nestjs/common';
import { and, eq, inArray, isNull, sql } from 'drizzle-orm';

import {
  campaigns,
  donationItems,
  donations,
  donors,
  programs,
  receipts,
  type DatabaseClient,
  settings,
} from '@sailent/database';

import {
  ORGANISATION_SETTING_KEYS,
  donorAddressLine,
  maskPan,
  maskPhone,
  organisationFromSettings,
  receiptPdfInput,
  renderReceiptPdf,
} from '@sailent/documents';
import { registrationDetailsSchema } from '@sailent/validation';

import { AppConfig } from '../../config/app.config.js';
import { DATABASE } from '../database/database.module.js';
import { NotFoundException } from '../../common/exceptions.js';
import {
  DONATION_TAX_ID_CONTEXT,
  ENCRYPTED_PREFIX,
  FieldEncryptionService,
  TAX_ID_CONTEXT,
} from '../../common/security/field-encryption.service.js';
import {
  RECEIPT_DOCUMENT_COLUMNS,
  loadLiveOrganisation,
  receiptFilename,
} from './receipt-document.js';

type Tx = Parameters<Parameters<DatabaseClient['db']['transaction']>[0]>[0];

/**
 * The Indian financial year a date falls in.
 *
 * April to March, so a donation on 3 March 2027 belongs to FY 2026-27 and is
 * numbered in that year's book. Using the calendar year would split a financial
 * year across two receipt sequences, and the Form 10BD filing that these
 * eventually feed is filed per financial year.
 */
export function financialYearOf(date: Date): number {
  /*
    IN INDIA TIME, not the server's. The year turns at midnight on 1 April in
    India; a server running in UTC would otherwise number a donation made at
    00:30 on 1 April (18:30 UTC on 31 March) in the year that has just ended.
    India has no daylight saving, so a fixed +05:30 is exact.
  */
  const india = new Date(date.getTime() + IST_OFFSET_MS);
  // getUTCMonth() is zero-based: 3 is April.
  return india.getUTCMonth() >= 3 ? india.getUTCFullYear() : india.getUTCFullYear() - 1;
}

const IST_OFFSET_MS = 330 * 60_000;

/** SFL-2026-000001 */
export function formatReceiptNumber(financialYear: number, sequence: number): string {
  return `SFL-${financialYear}-${String(sequence).padStart(6, '0')}`;
}

/**
 * Receipts.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * A RECEIPT IS NOT AN 80G CERTIFICATE (decision A7).
 *
 * This is the acknowledgement that money arrived, issued immediately. The 80G
 * tax certificate is Form 10BE, issued by the Income Tax Department to the
 * donor after the organisation files its annual Form 10BD — months later, by a
 * different party. No copy produced here says otherwise, and
 * `eightyGEligible` records only what was TRUE on the issue date, which is a
 * fact about the donation rather than a promise about anyone's tax return.
 *
 * NUMBERING IS GAPLESS, and that is why `issue` takes a transaction rather than
 * opening its own. The counter is a row taken FOR UPDATE inside the caller's
 * transaction, so if the capture rolls back the number is released with it. A
 * Postgres sequence would not roll back and would leave a hole that somebody
 * has to explain to an auditor.
 *
 * EVERYTHING DISPLAYED IS SNAPSHOTTED onto the row. The donor's name, the
 * campaign title, the line items — all copied, none joined at render time. A
 * receipt reprinted in five years must read what the donor was sent, whatever
 * the catalogue has been renamed to since.
 * ══════════════════════════════════════════════════════════════════════════
 */
@Injectable()
export class ReceiptsService {
  private readonly logger = new Logger(ReceiptsService.name);

  constructor(
    @Inject(DATABASE) private readonly database: DatabaseClient,
    private readonly config: AppConfig,
    private readonly encryption: FieldEncryptionService,
  ) {}

  /**
   * Issue the receipt for a captured donation.
   *
   * MUST be called inside the capture transaction. Called on its own it would
   * still work, but a failure later in the capture would leave a receipt for a
   * donation that is not marked paid.
   */
  async issue(
    tx: Tx,
    input: {
      donationId: string;
      paymentReference?: string;
      /** "UPI", "Card", "Net banking", "Wallet" (`paymentModeLabel`); "Online" if absent. */
      paymentMode?: string;
    },
  ): Promise<{ id: string; receiptNumber: string }> {
    const [donation] = await tx
      .select({
        id: donations.id,
        amount: donations.amount,
        currency: donations.currency,
        donorId: donations.donorId,
        anonymous: donations.anonymous,
        donorFirst: donors.firstName,
        donorLast: donors.lastName,
        donorEmail: donors.email,
        donorPhone: donors.phone,
        addressLine1: donors.addressLine1,
        addressLine2: donors.addressLine2,
        city: donors.city,
        state: donors.state,
        postalCode: donors.postalCode,
        taxIdType: donors.taxIdType,
        taxIdNumber: donors.taxIdNumber,
        // The 80G claim made with THIS donation (0039), which wins over the
        // profile: it is what the donor gave for this gift.
        claimPan: donations.taxIdNumber,
        claimLine1: donations.taxAddressLine1,
        claimLine2: donations.taxAddressLine2,
        claimCity: donations.taxCity,
        claimState: donations.taxState,
        claimPostalCode: donations.taxPostalCode,
        campaignTitle: campaigns.title,
        programTitle: programs.title,
      })
      .from(donations)
      .leftJoin(donors, eq(donors.id, donations.donorId))
      .leftJoin(campaigns, eq(campaigns.id, donations.campaignId))
      .leftJoin(programs, eq(programs.id, donations.programId))
      .where(eq(donations.id, input.donationId))
      .limit(1);

    if (!donation) throw new NotFoundException('Donation');

    const lines = await tx
      .select({
        itemType: donationItems.itemType,
        itemName: donationItems.itemName,
        quantity: donationItems.quantity,
        unitPrice: donationItems.unitPrice,
        totalPrice: donationItems.totalPrice,
      })
      .from(donationItems)
      .where(eq(donationItems.donationId, input.donationId));

    const issuedAt = new Date();
    const financialYear = financialYearOf(issuedAt);
    const sequence = await this.nextSequence(tx, financialYear);

    /**
     * The donor's name on the receipt.
     *
     * `anonymous` governs PUBLIC display — a donor wall, a campaign page. It is
     * not a reason to send someone a receipt addressed to "Anonymous": the
     * receipt is theirs, it is how they claim a deduction, and it has to carry
     * their name.
     */
    const donorName =
      [donation.donorFirst, donation.donorLast].filter(Boolean).join(' ') || 'Donor';

    /*
      THE ORGANISATION AS IT STANDS NOW, frozen onto the receipt (0038). Read in
      the capture's own transaction, once, for both the snapshot and the
      registration number.
    */
    const organisationRows = await tx
      .select({ key: settings.key, value: settings.value })
      .from(settings)
      .where(inArray(settings.key, [...ORGANISATION_SETTING_KEYS]));

    const [created] = await tx
      .insert(receipts)
      .values({
        receiptNumber: formatReceiptNumber(financialYear, sequence),
        financialYear,
        sequence,
        donationId: donation.id,
        donorId: donation.donorId,
        donorName,
        donorEmail: donation.donorEmail,
        campaignTitle: donation.campaignTitle,
        programTitle: donation.programTitle,
        amount: donation.amount,
        currency: donation.currency,
        lineItems: lines,
        paymentReference: input.paymentReference ?? null,
        /**
         * Left NULL until the organisation's real 80G registration is
         * configured. A hard-coded `true` here would print a tax claim this
         * platform has no basis for, on a document a donor may hand to an
         * accountant.
         */
        eightyGEligible: null,
        /**
         * The organisation's registration number as it stands in Admin →
         * Settings when the receipt is issued (Phase 13). Snapshotted like
         * everything else here; null until it has been supplied.
         */
        registrationNumber: registrationNumberFrom(organisationRows),
        /*
          What the receipt prints, frozen (0038; owner, 2026-11-23). The donor's
          address, phone and PAN are printed on the donor's own copies only;
          the PAN is stored MASKED and never in full — the database refuses a
          value with a digit.
        */
        organisationSnapshot: organisationFromSettings(organisationRows),
        /*
          A donation that carries its own 80G claim (0039; owner, 2026-11-27)
          prints THAT PAN and address — never the profile's in their place,
          even if the claim's PAN cannot be read: a receipt showing a different
          PAN from the one the donor gave would be worse than one showing none.
        */
        donorAddress: donation.claimPan
          ? donorAddressLine({
              line1: donation.claimLine1,
              line2: donation.claimLine2,
              city: donation.claimCity,
              state: donation.claimState,
              postalCode: donation.claimPostalCode,
            })
          : donorAddressLine({
              line1: donation.addressLine1,
              line2: donation.addressLine2,
              city: donation.city,
              state: donation.state,
              postalCode: donation.postalCode,
            }),
        donorPhoneMasked: donation.donorPhone ? maskPhone(donation.donorPhone) : null,
        donorPanMasked: donation.claimPan
          ? this.maskedPan('pan', donation.claimPan, DONATION_TAX_ID_CONTEXT, input.donationId)
          : this.maskedPan(
              donation.taxIdType,
              donation.taxIdNumber,
              TAX_ID_CONTEXT,
              input.donationId,
            ),
        paymentMode: input.paymentMode ?? 'Online',
        issuedAt,
      })
      .returning({ id: receipts.id, receiptNumber: receipts.receiptNumber });

    if (!created) throw new Error('Receipt insert returned no row');
    return created;
  }

  /**
   * The donor's PAN, MASKED, for the receipt — or null.
   *
   * ══════════════════════════════════════════════════════════════════════════
   * THIS MUST NEVER FAIL A CAPTURE. It runs inside the payment-capture
   * transaction, and any throw here would roll back a donation that has been
   * paid. Decryption is synchronous and in memory (no SQL statement that could
   * abort the transaction), every failure is caught, and a missing key or an
   * unreadable value simply means the receipt is issued without a PAN.
   *
   * The plaintext exists only inside this expression: it is never logged,
   * returned, audited or stored. Only the masked form leaves, and only after
   * matching the same shape the database's check enforces.
   * ══════════════════════════════════════════════════════════════════════════
   */
  private maskedPan(
    type: string | null,
    stored: string | null,
    context: string,
    donationId: string,
  ): string | null {
    if (type !== 'pan' || !stored) return null;
    if (stored.startsWith(ENCRYPTED_PREFIX) && !this.encryption.isConfigured) {
      this.logger.warn(
        `Receipt for donation ${donationId}: no FIELD_ENCRYPTION_KEY, so it is issued without the donor PAN`,
      );
      return null;
    }
    try {
      const masked = maskPan(this.encryption.decrypt(stored, context));
      return masked && MASKED_PAN.test(masked) ? masked : null;
    } catch (error) {
      this.logger.warn(
        `Receipt for donation ${donationId}: the donor PAN could not be read (${
          error instanceof Error ? error.name : 'unknown'
        }), so it is issued without it`,
      );
      return null;
    }
  }

  /**
   * The next number in this financial year's book.
   *
   * `INSERT … ON CONFLICT DO UPDATE … RETURNING` is a single atomic statement
   * that both creates the year's counter on its first use and increments it,
   * taking the row lock as it goes. Two captures arriving together serialise
   * here; the second waits and gets the next number.
   *
   * The returned value is the one THIS caller took, computed as the new
   * `next_value` minus one, so no number is ever handed out twice.
   */
  private async nextSequence(tx: Tx, financialYear: number): Promise<number> {
    const result = await tx.execute<{ next_value: number }>(sql`
      INSERT INTO receipt_sequences (financial_year, next_value)
           VALUES (${financialYear}, 2)
      ON CONFLICT (financial_year)
        DO UPDATE SET next_value = receipt_sequences.next_value + 1,
                      updated_at = now()
        RETURNING next_value
    `);

    const next = result.rows?.[0]?.next_value;
    if (typeof next !== 'number') throw new Error('Receipt sequence did not return a value');
    return next - 1;
  }

  // -------------------------------------------------------------------------
  // Reads
  // -------------------------------------------------------------------------

  /** A receipt by its printed number. */
  async getByNumber(receiptNumber: string) {
    const [row] = await this.database.db
      .select()
      .from(receipts)
      .where(eq(receipts.receiptNumber, receiptNumber))
      .limit(1);

    if (!row) throw new NotFoundException('Receipt');
    return row;
  }

  /**
   * The receipt for a donation, addressed by the donation's public reference.
   *
   * This is how a guest donor reaches their own receipt without an account: the
   * reference is in their confirmation email and nowhere else. It is a
   * capability, so it is generated with enough entropy to be unguessable, and
   * the response carries no payment identifiers.
   */
  async getByDonationReference(reference: string) {
    const [row] = await this.database.db
      .select({
        receiptNumber: receipts.receiptNumber,
        issuedAt: receipts.issuedAt,
        donorName: receipts.donorName,
        campaignTitle: receipts.campaignTitle,
        programTitle: receipts.programTitle,
        amount: receipts.amount,
        currency: receipts.currency,
        lineItems: receipts.lineItems,
        // The mode of payment, and nothing else of the 0038 snapshot: the
        // donor's address, phone and PAN never travel on the public link.
        paymentMode: receipts.paymentMode,
      })
      .from(receipts)
      .innerJoin(donations, eq(donations.id, receipts.donationId))
      .where(eq(donations.reference, reference))
      .limit(1);

    if (!row) throw new NotFoundException('Receipt');
    return row;
  }

  /**
   * The receipt as a PDF, for "Download receipt" on the donation's page.
   *
   * The same document the email attaches, drawn from the receipt row's frozen
   * snapshot, with ONE difference: no payment id. This is reached through the
   * same public link as `getByDonationReference`, which carries no payment
   * identifier (owner, 2026-11-19). The emailed copy keeps it.
   *
   * A corrected receipt replaces the one it supersedes, so only the current
   * one is served.
   */
  async pdfByDonationReference(reference: string): Promise<{ filename: string; pdf: Buffer }> {
    const [row] = await this.database.db
      .select(RECEIPT_DOCUMENT_COLUMNS)
      .from(receipts)
      .innerJoin(donations, eq(donations.id, receipts.donationId))
      .where(and(eq(donations.reference, reference), isNull(receipts.supersededById)))
      .limit(1);

    if (!row) throw new NotFoundException('Receipt');

    const pdf = await renderReceiptPdf(
      // The PUBLIC copy: the drawing itself keeps it to the donor's name, with
      // no payment id, whatever the row holds (owner, 2026-11-19 / 11-23).
      receiptPdfInput('public', row, {
        verifyUrl: `${this.config.appPublicUrl}/donation/${row.donationReference}`,
        // Read only for a receipt from before 0038, which has no snapshot.
        liveOrganisation: row.organisationSnapshot
          ? null
          : await loadLiveOrganisation(this.database),
      }),
    );

    return { filename: receiptFilename(row.receiptNumber), pdf };
  }
}

/** The masked PAN the receipt may store: five letters, four dots, one letter. */
const MASKED_PAN = /^[A-Z]{5}•{4}[A-Z]$/;

/** `registration_details.registrationNumber` from the setting rows, or null if unset or unreadable. */
function registrationNumberFrom(rows: { key: string; value: unknown }[]): string | null {
  const row = rows.find((candidate) => candidate.key === 'registration_details');
  const parsed = registrationDetailsSchema.safeParse(row?.value);
  return parsed.success ? parsed.data.registrationNumber : null;
}
