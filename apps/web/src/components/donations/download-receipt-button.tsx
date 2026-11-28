'use client';

import { Download } from 'lucide-react';

import { Button } from '@sailent/ui';

import { useAsyncAction } from '@/lib/feedback/use-async-action';

/**
 * Downloads the receipt PDF — the owner's receipt design (AGENTS.md §11 item
 * 16), the same drawing as the emailed copy without the payment id — with a
 * loading state and a toast either way (Phase 3 of the UI feedback system),
 * instead of a plain link that gives no sign of progress or failure.
 *
 * Shared by the donation's success page and the donor's receipt page
 * (2026-11-23), where it replaced "Print or save as PDF": printing a web page
 * gave a partial copy of a receipt that already exists, whole, as a PDF.
 *
 * TWO COPIES (owner, 2026-11-23). By `reference`: the public copy behind the
 * donation's link — the donor's name only, no payment id. By `donationId`,
 * for a signed-in donor: their OWN copy, as emailed — the payment id, their
 * address and masked PAN — through their session (`GET /me/donations/:id/
 * receipt/pdf`, which checks the donation is theirs).
 */
export function DownloadReceiptButton({
  receiptNumber,
  className,
  ...copy
}: { receiptNumber: string; className?: string } & (
  { reference: string; donationId?: never } | { donationId: string; reference?: never }
)) {
  const pdfUrl = copy.donationId
    ? `/api/bff/me/donations/${encodeURIComponent(copy.donationId)}/receipt/pdf`
    : `/api/bff/donations/${encodeURIComponent(copy.reference!)}/receipt/pdf`;
  const download = useAsyncAction(
    async () => {
      const response = await fetch(pdfUrl, { cache: 'no-store' });
      if (!response.ok) {
        throw Object.assign(new Error('receipt download failed'), {
          code: response.status === 404 ? 'NOT_FOUND' : 'SERVICE_UNAVAILABLE',
          status: response.status,
        });
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Donation-receipt-${receiptNumber}.pdf`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    },
    { success: 'Receipt downloaded', errorTitle: 'Couldn’t download the receipt' },
  );

  return (
    <Button
      type="button"
      className={className}
      isLoading={download.pending}
      loadingText="Preparing receipt…"
      onClick={() => void download.run()}
    >
      <Download aria-hidden="true" />
      Download receipt (PDF)
    </Button>
  );
}
