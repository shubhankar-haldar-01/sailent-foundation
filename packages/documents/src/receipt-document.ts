import {
  organisationFromSettings,
  organisationFromSnapshot,
  type ReceiptPdfOrganisation,
} from './organisation.js';
import { receiptLinesFrom, type ReceiptPdfInput, type ReceiptPdfLine } from './receipt-pdf.js';

/**
 * A receipt row as stored, with the columns a PDF is drawn from.
 *
 * The snapshot columns (`organisationSnapshot`, `donorAddress`,
 * `donorPhoneMasked`, `donorPanMasked`, `paymentMode`) arrived in migration
 * 0038 and are null on every receipt issued before it.
 */
export interface StoredReceipt {
  receiptNumber: string;
  issuedAt: Date;
  donorName: string;
  donorEmail: string | null;
  campaignTitle: string | null;
  programTitle: string | null;
  /** Paise. */
  amount: number;
  lineItems: unknown;
  paymentReference: string | null;
  registrationNumber: string | null;
  organisationSnapshot: unknown;
  donorAddress: string | null;
  donorPhoneMasked: string | null;
  donorPanMasked: string | null;
  paymentMode: string | null;
  donationReference: string;
}

export interface ReceiptDocumentContext {
  /** The donation's page, for the "Scan to verify" QR code. */
  verifyUrl: string | null;
  /**
   * The live organisation, for a receipt from before 0038 (no snapshot). Not
   * consulted when the receipt carries its own snapshot.
   */
  liveOrganisation?: ReceiptPdfOrganisation | null;
  /**
   * The donor's live contact, for the donor copy of a receipt from before
   * 0038 only — what that copy has always printed.
   */
  legacyDonor?: { email?: string | null; phone?: string | null; place?: string | null };
  /** Lines to draw when the stored snapshot has none (the worker's fallback). */
  fallbackLines?: ReceiptPdfLine[];
}

/**
 * The one mapping from a stored receipt to the PDF's input, shared by the
 * emailed copy (worker), the public download and the donor's signed-in
 * download (API), so the three cannot drift.
 *
 * A RECEIPT DOES NOT CHANGE AFTER IT IS ISSUED. With an organisation snapshot
 * the receipt is drawn from its own columns only — editing Admin → Settings
 * later changes nothing on it. Without one (issued before 0038) it is drawn
 * as it always was: the live organisation and, on the donor copy, the
 * donor's live email, phone and place.
 *
 * The public copy's stripping (name only, no payment id) happens in
 * `renderReceiptPdf` itself, whatever this passes.
 */
export function receiptPdfInput(
  copy: ReceiptPdfInput['copy'],
  stored: StoredReceipt,
  context: ReceiptDocumentContext,
): ReceiptPdfInput {
  const snapshot = organisationFromSnapshot(stored.organisationSnapshot);
  const organisation = snapshot ?? context.liveOrganisation ?? organisationFromSettings([]);

  const donor: ReceiptPdfInput['donor'] = snapshot
    ? {
        name: stored.donorName,
        email: stored.donorEmail,
        phone: stored.donorPhoneMasked,
        address: stored.donorAddress,
        pan: stored.donorPanMasked,
      }
    : {
        name: stored.donorName,
        email: context.legacyDonor?.email ?? null,
        phone: context.legacyDonor?.phone ?? null,
        place: context.legacyDonor?.place ?? null,
      };

  const stagedLines = receiptLinesFrom(stored.lineItems);

  return {
    copy,
    receiptNumber: stored.receiptNumber,
    issuedAt: stored.issuedAt,
    donor,
    organisation,
    campaignTitle: stored.campaignTitle,
    programTitle: stored.programTitle,
    amount: stored.amount,
    lines: stagedLines.length > 0 ? stagedLines : (context.fallbackLines ?? []),
    donationReference: stored.donationReference,
    paymentReference: stored.paymentReference,
    registrationNumber: stored.registrationNumber,
    paymentMode: stored.paymentMode,
    verifyUrl: context.verifyUrl,
  };
}
