import { CampaignCard } from '@/components/campaigns/campaign-card';
import { PageShell } from '@/components/layout/page-shell';
import { SectionHeading } from '@/components/sections/section-heading';
import type { Campaign, Program } from '@/lib/mock/types';

/**
 * The programme's own open campaigns, as the site's campaign cards.
 *
 * ONLY REAL CAMPAIGNS (owner, 2026-11-29, the unslop audit: "yes" to replacing
 * the made-up cards). The Education page used to show three hard-coded
 * "showcase" campaigns with invented raised, goal and donor figures — one of
 * them linking to a real campaign's address — in place of its real ones. Now
 * every programme shows exactly the campaigns the API lists for it, with their
 * recorded figures (decision A14), and the section is left out when there are
 * none.
 */
export function ProgramCampaignsSection({
  program,
  campaigns,
}: {
  program: Program;
  campaigns: Campaign[];
}) {
  if (campaigns.length === 0) return null;

  return (
    <section id="campaigns" aria-labelledby="program-campaigns-heading" className="scroll-mt-24">
      <PageShell className="pb-12 pt-4 sm:pb-16 sm:pt-6 lg:pb-20">
        <SectionHeading
          id="program-campaigns-heading"
          title="Campaigns supporting this program"
          // No line under the title (owner, 2026-12-06: "remove this - Support
          // ongoing campaigns that directly contribute to our Healthcare program").
          // `category` is the listing's programme filter (`?program=` filtered nothing).
          viewAll={{ href: `/campaigns?category=${program.slug}`, label: 'View all campaigns' }}
        />
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {campaigns.map((campaign) => (
            <CampaignCard key={campaign.id} campaign={campaign} className="w-full" />
          ))}
        </div>
      </PageShell>
    </section>
  );
}
