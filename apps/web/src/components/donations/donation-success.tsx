'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Info, Lock } from 'lucide-react';

import { Button, Card, cn, formatCurrency } from '@sailent/ui';
import { rupeesInWords } from '@sailent/validation';

import { DownloadReceiptButton } from '@/components/donations/download-receipt-button';

/**
 * A successful donation: the page a donor lands on after paying.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE OWNER'S LAYOUT (2026-11-19), IN THE BRAND'S COLOURS, IN ONE SCREEN.
 *
 * A receipt-style card (the thanks, the amount in figures and words, then the
 * payment, donation and organisation details side by side) beside a summary
 * with the download, the tax note and where to get help. From `lg` it is
 * sized to fit a laptop screen under the site header without scrolling
 * (owner, 2026-11-19: checked at 1280×720 and 1460×725). Below `lg` it stacks.
 *
 * ON A PHONE, ACROSS RATHER THAN DOWN (owner, 2026-12-07, with screenshots of
 * the page on a phone: "all the detail are in potrait i want it in landsacpe
 * mode or something like square type in mobile view"). Below `sm` only, so
 * the laptop fit above is untouched: the tick and "Payment successful" share
 * the top row and the thanks takes the card's whole width under them (the
 * pill used to squeeze it to a word or two a line); the date sits beside the
 * amount, with the amount in words under both; and each group's details are
 * in two columns, a long one (the campaign, the donation type) across both.
 * On the narrowest phones (a group under 17.5rem) the details keep one column,
 * so no reference or registration number is broken across lines.
 *
 * WHAT IT DOES NOT SHOW, ON PURPOSE. Anyone who holds this page's link can
 * open it, so it carries no payment identifier, no PAN of the donor and no
 * email address (owner, 2026-11-19); those are in the receipt email. The
 * organisation's PAN, 80G, 12A and registration numbers appear only when they
 * have been entered in Admin → Settings, and the summary has no fee lines or
 * security claims that are not records (AGENTS.md §10).
 * ══════════════════════════════════════════════════════════════════════════
 */

export interface SuccessDonation {
  reference: string;
  amount: number;
  donationType: string;
  campaignSlug: string | null;
  campaignTitle: string | null;
  donorName: string | null;
  completedAt: string | null;
  items: { itemType: string; itemName: string; quantity: number; totalPrice: number }[];
  /**
   * The 80G claim's state (owner, 2026-11-27): a PAN is recorded with this
   * donation, or one can still be added. Never the PAN itself.
   */
  taxDetails?: { recorded: boolean; canAdd: boolean; deadline: string } | null;
}

export interface SuccessReceipt {
  receiptNumber: string;
  issuedAt: string;
  donorName: string | null;
  programTitle: string | null;
  /** The mode of payment the receipt recorded (owner, 2026-11-23); absent before 0038. */
  paymentMode?: string | null;
}

/** The organisation's details as entered in Admin → Settings; null where none was. */
export interface ReceiptOrganisation {
  name: string;
  email: string | null;
  phoneDisplay: string | null;
  phoneHref: string | null;
  pan: string | null;
  section80G: string | null;
  section12A: string | null;
  registrationNumber: string | null;
}

const DONATION_TYPE: Record<string, string> = {
  custom: 'One-time · Amount of your choice',
  product: 'One-time · Items',
  hybrid: 'One-time · Items and an amount',
};

const IST_DATE = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
});
const IST_TIME = new Intl.DateTimeFormat('en-IN', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
  timeZone: 'Asia/Kolkata',
});

const DEADLINE_DATE = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
});

const EYEBROW =
  'text-overline tracking-(--text-overline--letter-spacing) uppercase text-muted-foreground';

/** Two columns of details on a phone wide enough for them (see the header). */
const PHONE_COLUMNS = 'max-sm:@min-[17.5rem]:grid-cols-2';

function Field({
  label,
  children,
  mono = false,
  wide = false,
}: {
  label: string;
  children: React.ReactNode;
  mono?: boolean;
  /** Takes both of a phone's columns: a value that would wrap in one. */
  wide?: boolean;
}) {
  return (
    <div className={cn('min-w-0', wide && 'max-sm:@min-[17.5rem]:col-span-2')}>
      <dt className="text-caption text-muted-foreground">{label}</dt>
      <dd
        data-numeric={mono ? '' : undefined}
        className={cn(
          'text-body-sm mt-0.5 break-words font-semibold',
          // Not spaced out on a phone, so a 16-character 80G number fits one
          // column of two at 360px instead of breaking across lines.
          mono && 'tracking-wide max-sm:tracking-normal',
        )}
      >
        {children}
      </dd>
    </div>
  );
}

/**
 * One of the three detail groups: a column from `sm`; below, the groups are
 * stacked and each one's details sit in two columns.
 */
function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="@container min-w-0">
      <h2 className={EYEBROW}>{title}</h2>
      <dl className={cn('mt-2 grid gap-y-2 max-sm:gap-x-3 max-sm:gap-y-3', PHONE_COLUMNS)}>
        {children}
      </dl>
    </section>
  );
}

export function DonationSuccess({
  donation,
  receipt,
  organisation,
}: {
  donation: SuccessDonation;
  receipt: SuccessReceipt | null;
  organisation: ReceiptOrganisation;
}) {
  const paidAt = donation.completedAt ?? receipt?.issuedAt ?? null;
  const when = paidAt ? new Date(paidAt) : null;
  const campaign = donation.campaignTitle ?? 'our work';
  const donorName = receipt?.donorName ?? donation.donorName;
  const firstName = donation.donorName;

  const registrations = [
    ['Organisation PAN', organisation.pan],
    ['80G registration no.', organisation.section80G],
    ['12A registration no.', organisation.section12A],
    ['Registration no.', organisation.registrationNumber],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]));

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      {/* ── The receipt ─────────────────────────────────────────────────── */}
      <Card className="overflow-hidden p-0">
        <div className="bg-surface bg-[radial-gradient(600px_200px_at_90%_-20%,var(--success-subtle),transparent_70%),radial-gradient(480px_180px_at_-5%_120%,var(--info-subtle),transparent_70%)] px-5 pb-4 pt-5 sm:px-8">
          {/*
            On a phone the thanks goes under the tick and the pill, across the
            card's width; from `sm` it sits between them, as before.
          */}
          <div className="flex flex-wrap items-start gap-x-4 gap-y-3 max-sm:gap-y-4">
            <div
              className="bg-success text-success-foreground grid size-11 shrink-0 place-items-center rounded-full shadow-[0_0_0_6px_color-mix(in_oklab,var(--success)_16%,transparent),0_0_0_12px_color-mix(in_oklab,var(--success)_7%,transparent)]"
              aria-hidden="true"
            >
              <Check className="size-6" strokeWidth={3} />
            </div>
            <div className="min-w-0 flex-1 max-sm:order-last max-sm:basis-full">
              <h1 className="text-h3 font-normal">Thank you{firstName ? `, ${firstName}` : ''}!</h1>
              <p className="text-body-sm text-muted-foreground mt-1">
                Your donation to <strong className="text-foreground">{campaign}</strong> was
                successful. A receipt is on its way to your email.
              </p>
            </div>
            <p className="bg-success-subtle text-success border-success/30 inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold max-sm:ml-auto max-sm:self-center lg:hidden xl:inline-flex">
              <span className="bg-success size-1.5 rounded-full" aria-hidden="true" />
              Payment successful
            </p>
          </div>

          {/*
            On a phone the date sits beside the amount and the amount in words
            runs under both (the figure and its words stay together for a
            screen reader); a large amount on a narrow phone puts the date on
            a line of its own rather than crowding it.
          */}
          <div className="border-border mt-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-t border-dashed pt-3 sm:flex-nowrap sm:items-end sm:gap-4">
            <div className="max-sm:contents">
              <div>
                <p className={EYEBROW}>Amount paid</p>
                <p
                  data-numeric=""
                  className="font-display mt-1.5 text-[2.5rem] font-semibold tabular-nums leading-none"
                >
                  {formatCurrency(donation.amount)}
                </p>
              </div>
              <p className="text-caption text-muted-foreground mt-1.5 max-sm:order-last max-sm:mt-0 max-sm:basis-full">
                {rupeesInWords(donation.amount)} · INR
              </p>
            </div>
            {when ? (
              // On its own line (a large amount on a narrow phone) it stays at the right.
              <div className="ml-auto text-right">
                <p className={EYEBROW}>Date &amp; time</p>
                <p className="text-body-sm mt-1">
                  <strong className="max-sm:block">{IST_DATE.format(when)}</strong>
                  <span className="text-muted-foreground">
                    <span className="max-sm:hidden"> · </span>
                    {IST_TIME.format(when)} IST
                  </span>
                </p>
              </div>
            ) : null}
          </div>
        </div>

        <div className="border-border grid gap-6 border-t px-5 py-4 sm:grid-cols-3 sm:px-8">
          <Group title="Payment details">
            <Field label="Status">
              <span className="text-success">Successful</span>
            </Field>
            <Field label="Payment method">
              {receipt?.paymentMode ? `${receipt.paymentMode} · Razorpay` : 'Online · Razorpay'}
            </Field>
            <Field label="Donation type" wide>
              {DONATION_TYPE[donation.donationType] ?? 'One-time'}
            </Field>
          </Group>

          <Group title="Donation details">
            <Field label="Campaign" wide>
              {campaign}
              {receipt?.programTitle ? (
                <span className="text-caption text-muted-foreground block font-normal">
                  {receipt.programTitle} programme
                </span>
              ) : null}
            </Field>
            <Field label="Donation reference" mono>
              {donation.reference}
            </Field>
            {receipt ? (
              <Field label="Receipt number" mono>
                {receipt.receiptNumber}
              </Field>
            ) : null}
          </Group>

          <Group title="Donor and organisation">
            {donorName ? <Field label="Donor name">{donorName}</Field> : null}
            <Field label="Received by">{organisation.name}</Field>
            {registrations.map(([label, value]) => (
              <Field key={label} label={label} mono>
                {value}
              </Field>
            ))}
          </Group>
        </div>

        <div className="border-border flex flex-col gap-3 border-t px-5 py-4 sm:flex-row sm:px-8">
          {donation.campaignSlug ? (
            <Button asChild variant="secondary" className="sm:flex-1">
              <Link href={`/campaigns/${donation.campaignSlug}`}>
                <ArrowLeft aria-hidden="true" />
                Back to the campaign
              </Link>
            </Button>
          ) : null}
          <Button
            asChild
            variant="subtle"
            className="bg-accent text-accent-foreground hover:bg-accent/70 sm:flex-1"
          >
            <Link href="/campaigns">See other campaigns</Link>
          </Button>
        </div>
      </Card>

      {/* ── Summary, tax note, help ───────────────────────────────────────── */}
      <aside className="space-y-3" aria-label="Payment summary and help">
        <Card className="px-5 py-4">
          <h2 className="text-body font-medium">Payment summary</h2>
          <ul className="mt-2.5">
            {donation.items.map((item, index) => (
              <li
                key={`${item.itemName}-${index}`}
                className="text-body-sm text-muted-foreground flex items-baseline justify-between gap-4 py-1"
              >
                <span>
                  {item.itemName}
                  {item.itemType === 'product' ? ` × ${item.quantity}` : ''}
                </span>
                <span data-numeric="" className="text-foreground shrink-0 tabular-nums">
                  {formatCurrency(item.totalPrice)}
                </span>
              </li>
            ))}
          </ul>
          <div className="border-border mt-2 flex items-center justify-between border-t pt-3">
            <span className="text-body-sm font-semibold">Total paid</span>
            <span data-numeric="" className="text-h4 font-semibold tabular-nums">
              {formatCurrency(donation.amount)}
            </span>
          </div>

          {/*
            No "Share this campaign" button (owner, 2026-12-07: "remove this
            button"). A campaign is shared from its own page's donation card.
          */}
          {receipt ? (
            <DownloadReceiptButton
              className="mt-3.5 w-full"
              reference={donation.reference}
              receiptNumber={receipt.receiptNumber}
            />
          ) : null}

          <p className="text-caption text-muted-foreground mt-3 flex items-center justify-center gap-1.5">
            <Lock className="text-success size-3.5" aria-hidden="true" />
            Payment processed securely by Razorpay
          </p>
        </Card>

        {/*
          The distinction that matters, stated where the donor will look for
          it. A receipt acknowledges a payment; Form 10BE is what the Income Tax
          Department issues for an 80G claim, after the annual filing.
        */}
        <Card className="border-warning/40 bg-warning-subtle flex gap-2.5 p-4">
          <Info className="text-warning-foreground mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div className="text-caption text-warning-foreground">
            <p>
              <strong>About tax benefits.</strong> This receipt acknowledges your payment; it is not
              a tax-exemption certificate. If you are claiming relief under Section 80G, Form 10BE
              reaches you separately after our annual Form 10BD filing.
            </p>
            {/*
              One line, so the page still fits a laptop screen (AGENTS.md §11
              item 15). The form is on its own page; this page never shows a
              PAN (owner, 2026-11-27).
            */}
            {donation.taxDetails?.recorded ? (
              <p className="mt-1.5 font-semibold">
                Your PAN is recorded for our Form 10BD filing; your receipt stays as issued.
              </p>
            ) : donation.taxDetails?.canAdd ? (
              <p className="mt-1.5">
                <Link
                  href={`/donation/${encodeURIComponent(donation.reference)}/claim-80g`}
                  className="font-semibold underline underline-offset-2"
                >
                  Claiming 80G? Add your PAN
                </Link>{' '}
                by {DEADLINE_DATE.format(new Date(donation.taxDetails.deadline))}.
              </p>
            ) : null}
          </div>
        </Card>

        <Card className="text-caption text-muted-foreground p-4">
          <p>
            Need help with this payment? Quote{' '}
            <strong data-numeric="" className="text-foreground whitespace-nowrap">
              {donation.reference}
            </strong>{' '}
            {organisation.email || organisation.phoneDisplay ? (
              <>
                and{' '}
                {organisation.email ? (
                  <>
                    write to{' '}
                    <a
                      href={`mailto:${organisation.email}`}
                      className="text-info-action font-semibold underline-offset-4 hover:underline"
                    >
                      {organisation.email}
                    </a>
                  </>
                ) : null}
                {organisation.email && organisation.phoneDisplay ? ' or ' : null}
                {organisation.phoneDisplay ? (
                  <>
                    call{' '}
                    <a
                      href={organisation.phoneHref ?? undefined}
                      className="text-info-action whitespace-nowrap font-semibold underline-offset-4 hover:underline"
                    >
                      {organisation.phoneDisplay}
                    </a>
                  </>
                ) : null}
                .
              </>
            ) : (
              <>
                when you{' '}
                <Link
                  href="/contact"
                  className="text-info-action font-semibold underline-offset-4 hover:underline"
                >
                  contact us
                </Link>
                .
              </>
            )}
            {/* No "Read our donation policy": that page was removed (owner, 2026-12-02). */}
          </p>
        </Card>
      </aside>
    </div>
  );
}
