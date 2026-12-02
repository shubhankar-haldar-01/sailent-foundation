import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

import { Card, formatCurrency } from '@sailent/ui';
import { rupeesInWords } from '@sailent/validation';

import { DownloadReceiptButton } from '@/components/donations/download-receipt-button';
import { DonorApiError, donorFetch, type DonorReceipt } from '@/lib/donor/api';
import { buildMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildMetadata({
  title: 'Receipt',
  path: '/dashboard/donations',
  noIndex: true,
});

export const dynamic = 'force-dynamic';

/**
 * A receipt.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * A RECEIPT IS NOT AN 80G CERTIFICATE, AND THIS PAGE SAYS SO IN WORDS.
 *
 * Decision A7. Relief under Section 80G is granted through Form 10BE, which the
 * Income Tax Department issues to the donor AFTER this organisation files its
 * annual Form 10BD — months later, by a different party. A receipt that lets
 * somebody believe it is the tax document is a claim this platform cannot
 * honour, made to someone who may act on it at filing time.
 *
 * So the distinction is stated on the receipt itself, not buried in an FAQ.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * THE EXPORT IS THE RECEIPT PDF (2026-11-23). This page once said there was no
 * PDF generator and offered "Print or save as PDF" instead; there is one now
 * — the owner's receipt design (AGENTS.md §11 item 16), the same document
 * the donation's page and the emailed receipt give — and printing this page
 * produced only part of it (no address, no amount in words, no QR to verify).
 * So the button downloads that PDF — the donor's OWN copy, as emailed, with
 * their address and masked PAN (owner, 2026-11-23). The page still prints
 * cleanly with the browser's own print, for anyone who wants this view on
 * paper.
 *
 * THE PAGE SHOWS WHAT THE PDF SHOWS (owner, 2026-11-23: the Indian receipt
 * standard): the organisation with its PAN, 80G (and its validity, in
 * assessment years), 12A and registration number, each only when entered; the
 * amount in figures and words; the mode of payment; the donor's address and
 * masked PAN; the gift; and the computer-generated note. All of it from the
 * receipt as issued — an older receipt shows what it has.
 */
export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let receipt: DonorReceipt;
  try {
    receipt = await donorFetch<DonorReceipt>(`me/donations/${id}/receipt`);
  } catch (error) {
    if (error instanceof DonorApiError && error.status === 404) notFound();
    throw error;
  }

  const lineItems = Array.isArray(receipt.lineItems) ? receipt.lineItems : [];
  const org = receipt.organisation;
  const validity = eightyGValidity(org);
  const registrations = [
    ['Organisation PAN', org.pan],
    ['80G registration', org.section80G],
    ['12A registration', org.section12A],
    ['Registration no.', receipt.registrationNumber],
  ].filter((cell): cell is [string, string] => Boolean(cell[1]));
  const contact = [org.email, org.phone].filter(Boolean).join(' · ');

  return (
    <div className="space-y-6 print:m-0 print:space-y-0 print:p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/dashboard/donations/${id}`}
          className="text-body-sm text-muted-foreground hover:text-foreground focus-visible:outline-ring inline-flex items-center gap-1.5 rounded-sm focus-visible:outline-2"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to donation
        </Link>
        <DownloadReceiptButton donationId={id} receiptNumber={receipt.receiptNumber} />
      </div>

      <Card className="print:border-border-strong print:bg-surface p-6 md:p-8 print:mx-auto print:max-w-3xl print:rounded-2xl print:border print:p-8 print:shadow-none">
        <header className="border-border flex flex-wrap items-start justify-between gap-4 border-b pb-6">
          <div>
            <p className="text-overline tracking-(--text-overline--letter-spacing) text-muted-foreground uppercase">
              Receipt
            </p>
            <p data-numeric="" className="text-h2 mt-1 font-semibold">
              {receipt.receiptNumber}
            </p>
            <p className="text-caption text-muted-foreground mt-1">
              Issued on {paidOn(receipt.issuedAt)}
            </p>
          </div>
          <div className="max-w-xs text-right">
            <p className="text-body-sm font-semibold">{org.name}</p>
            {org.addressLine ? (
              <p className="text-caption text-muted-foreground">{org.addressLine}</p>
            ) : null}
            {contact ? <p className="text-caption text-muted-foreground">{contact}</p> : null}
          </div>
        </header>

        {registrations.length > 0 ? (
          <dl className="border-border bg-surface-sunken mt-6 grid gap-x-6 gap-y-3 rounded-lg border p-4 sm:grid-cols-2 lg:grid-cols-4">
            {registrations.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-overline tracking-(--text-overline--letter-spacing) text-muted-foreground uppercase">
                  {label}
                </dt>
                <dd
                  data-numeric=""
                  className="text-body-sm mt-0.5 break-words font-mono font-semibold"
                >
                  {value}
                </dd>
                {label === '80G registration' && validity ? (
                  <dd className="text-caption text-muted-foreground mt-0.5">{validity}</dd>
                ) : null}
              </div>
            ))}
          </dl>
        ) : null}

        <div className="border-border mt-6 rounded-lg border p-4">
          <p className="text-overline tracking-(--text-overline--letter-spacing) text-muted-foreground uppercase">
            Amount received
          </p>
          <p data-numeric="" className="text-h2 mt-1 font-semibold tabular-nums">
            {formatCurrency(receipt.amount)}
          </p>
          <p className="text-body-sm text-muted-foreground">{rupeesInWords(receipt.amount)}</p>
        </div>

        <dl className="divide-border mt-6 divide-y">
          <Row label="Received from" value={receipt.donorName ?? '—'} />
          {receipt.donorAddress ? <Row label="Address" value={receipt.donorAddress} /> : null}
          {receipt.donorPanMasked ? <Row label="PAN" value={receipt.donorPanMasked} mono /> : null}
          <Row label="Paid on" value={paidOn(receipt.issuedAt)} />
          <Row label="Payment method" value={receipt.paymentMode ?? 'Online · Razorpay'} />
          {receipt.paymentReference ? (
            <Row label="Payment reference" value={receipt.paymentReference} mono />
          ) : null}
          <Row label="Donation reference" value={receipt.donationReference} mono />
          {receipt.campaignTitle ? <Row label="Towards" value={receipt.campaignTitle} /> : null}
          {receipt.programTitle ? <Row label="Programme" value={receipt.programTitle} /> : null}
        </dl>

        {lineItems.length > 0 ? (
          <div className="mt-6">
            <h2 className="text-body-sm font-sans font-semibold">Items</h2>
            <ul className="border-border divide-border mt-2 divide-y rounded-md border">
              {lineItems.map((item, index) => (
                <li
                  key={`${item.itemName}-${index}`}
                  className="flex items-baseline justify-between gap-4 px-4 py-2.5"
                >
                  <span className="text-body-sm min-w-0">
                    {item.itemName}
                    {item.quantity > 1 ? (
                      <span data-numeric="" className="text-muted-foreground">
                        {' '}
                        × {item.quantity}
                      </span>
                    ) : null}
                  </span>
                  <span data-numeric="" className="text-body-sm shrink-0 tabular-nums">
                    {formatCurrency(item.totalPrice)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="border-border mt-6 flex items-baseline justify-between border-t pt-4">
          <span className="text-body font-semibold">Total received</span>
          <span data-numeric="" className="text-h3 font-semibold tabular-nums">
            {formatCurrency(receipt.amount)}
          </span>
        </div>

        <p className="text-caption text-muted-foreground border-border mt-6 border-t pt-4 leading-relaxed">
          <strong className="text-foreground">This is a receipt, not a tax certificate.</strong> It
          acknowledges that we received your payment. Relief under Section 80G is granted through
          Form 10BE, which the Income Tax Department issues after we file our annual statement of
          donations (Form 10BD) by 31 May following the end of the financial year. We report the PAN
          on your profile;{' '}
          <Link
            href="/dashboard/profile"
            className="text-primary font-medium underline-offset-4 hover:underline print:no-underline"
          >
            you can add or correct it there
          </Link>
          .
        </p>
        <p className="text-caption text-muted-foreground mt-2">
          Computer-generated receipt; no physical signature required.
        </p>
      </Card>
    </div>
  );
}

/** The 80G validity, worded as the approval order words it; null when none was entered. */
function eightyGValidity(org: DonorReceipt['organisation']): string | null {
  const from = org.section80GValidFromAY;
  const until = org.section80GValidUntilAY;
  if (from && until) return `Valid AY ${from} to AY ${until}`;
  if (until) return `Valid until AY ${until}`;
  if (from) return `Valid from AY ${from}`;
  return null;
}

/** "19 Nov 2026, 7:49 pm IST" — the receipt's moment, in India's time zone. */
function paidOn(iso: string): string {
  const at = new Date(iso);
  const date = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(at);
  const time = new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(at);
  return `${date}, ${time} IST`;
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="text-caption text-muted-foreground shrink-0">{label}</dt>
      <dd
        {...(mono ? { 'data-numeric': '' } : {})}
        className="text-body-sm min-w-0 break-words text-right"
      >
        {value}
      </dd>
    </div>
  );
}
