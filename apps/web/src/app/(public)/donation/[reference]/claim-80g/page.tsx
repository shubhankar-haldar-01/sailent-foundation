import type { Metadata } from 'next';

import { PageShell } from '@/components/layout/page-shell';
import { TaxDetailsForm } from '@/components/donations/tax-details-form';
import { buildMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildMetadata({
  title: 'Add your PAN for 80G',
  description: 'Add your PAN and address to a donation, for Section 80G relief.',
  path: '/donation',
  // A donation reference in a URL is a capability: never indexed, never sent
  // on as a referrer.
  noIndex: true,
});

/**
 * Adding a PAN to a paid donation, for an 80G claim (owner, 2026-11-27).
 *
 * Its own page rather than a dialog on the donation's page, which is the
 * owner's one-screen layout (AGENTS.md §11 item 15) and never shows a PAN.
 * Reached from the "Claiming 80G? Add your PAN" link there and in the
 * receipt email.
 */
export default async function ClaimEightyGPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  return (
    <section className="py-8 md:py-12">
      <PageShell>
        <div className="mx-auto max-w-2xl">
          <TaxDetailsForm reference={reference} />
        </div>
      </PageShell>
    </section>
  );
}
