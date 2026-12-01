import { Gift, ReceiptText } from 'lucide-react';

import { cn } from '@sailent/ui';

/**
 * The three assurances at the foot of the donation card.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * MINIMAL, ON THE OWNER'S REQUEST (2026-11-21).
 *
 * The earlier panel (a tinted band, three titles, three sentences) read as a
 * wall of text under the Donate button. Now: one row, three equal columns,
 * each a small tinted icon over a short label, divided by hairlines. No
 * sentences.
 *
 * Every label is a fact the site can stand behind (AGENTS.md §10):
 * - "Tax relief (80G)": the approved title. Its sentence ("Relief is claimed
 *   through Form 10BE, issued after our annual Form 10BD filing.") now lives
 *   in every campaign's FAQ, "Do I get a tax benefit on my donation?".
 * - "Secure payments": payments are taken by Razorpay, never by this site.
 * - "Email receipt": every donation gets a receipt by email, with a PDF.
 *   It replaced "Trusted NGO / Verified and transparent organization", a
 *   claim with no record behind it.
 *
 * The icons are decoration (`aria-hidden`); the labels carry the meaning.
 * ══════════════════════════════════════════════════════════════════════════
 */
export function CampaignAssurances() {
  return (
    <ul
      aria-label="Why give here"
      className="border-border/70 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t pt-4"
    >
      <Assurance icon={Gift} tone="bg-highlight-soft text-highlight-ink" label="Tax relief (80G)" />
      {/*
        No "Secure payments" (2026-12-02, "Clean and focused"): the line under
        the Donate button already says the payment is secure, via Razorpay.
      */}
      <Assurance icon={ReceiptText} tone="bg-action-soft text-action-ink" label="Email receipt" />
    </ul>
  );
}

function Assurance({
  icon: Icon,
  tone,
  label,
}: {
  icon: typeof Gift;
  tone: string;
  label: string;
}) {
  return (
    <li className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className={cn('grid size-7 shrink-0 place-items-center rounded-full', tone)}
      >
        <Icon className="size-3.5" />
      </span>
      <span className="text-foreground/85 text-caption font-semibold leading-tight">{label}</span>
    </li>
  );
}
