import { inArray } from 'drizzle-orm';

import { donations, receipts, settings, type DatabaseClient } from '@sailent/database';
import {
  ORGANISATION_SETTING_KEYS,
  organisationFromSettings,
  type ReceiptPdfOrganisation,
} from '@sailent/documents';

/**
 * The receipt columns a PDF is drawn from (`StoredReceipt` in
 * `@sailent/documents`), with the donation's reference. One select map, so
 * the public download and the donor's signed-in download read the same row
 * the same way. A plain module rather than a provider: `MeService` imports it
 * without the `me` module depending on the donations module.
 */
export const RECEIPT_DOCUMENT_COLUMNS = {
  receiptNumber: receipts.receiptNumber,
  issuedAt: receipts.issuedAt,
  donorName: receipts.donorName,
  donorEmail: receipts.donorEmail,
  campaignTitle: receipts.campaignTitle,
  programTitle: receipts.programTitle,
  amount: receipts.amount,
  lineItems: receipts.lineItems,
  paymentReference: receipts.paymentReference,
  registrationNumber: receipts.registrationNumber,
  organisationSnapshot: receipts.organisationSnapshot,
  donorAddress: receipts.donorAddress,
  donorPhoneMasked: receipts.donorPhoneMasked,
  donorPanMasked: receipts.donorPanMasked,
  paymentMode: receipts.paymentMode,
  donationReference: donations.reference,
} as const;

/**
 * The organisation from the live settings — consulted only for a receipt
 * issued before migration 0038, which carries no snapshot of its own.
 */
export async function loadLiveOrganisation(
  database: DatabaseClient,
): Promise<ReceiptPdfOrganisation> {
  const rows = await database.db
    .select({ key: settings.key, value: settings.value })
    .from(settings)
    .where(inArray(settings.key, [...ORGANISATION_SETTING_KEYS]));
  return organisationFromSettings(rows);
}

/**
 * The download's file name. Receipt numbers are `SFL-2026-000123`; anything
 * else is replaced, so the header can never be split or quoted out of.
 */
export function receiptFilename(receiptNumber: string): string {
  return `Donation-receipt-${receiptNumber.replace(/[^A-Za-z0-9-]/g, '-')}.pdf`;
}
