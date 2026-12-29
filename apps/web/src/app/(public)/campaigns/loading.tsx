import { PageShell } from '@/components/layout/page-shell';
import { CampaignsBanner } from '@/components/campaigns/campaigns-banner';
import {
  CampaignListingSkeleton,
  CampaignSearchBarSkeleton,
} from '@/components/campaigns/listing-skeleton';

/**
 * Arriving at /campaigns from another page.
 *
 * The banner's words are static, so they are drawn for real rather than as
 * grey blocks — the page appears at once and only the parts that wait on the
 * API show as loading (the photos keep their place on a phone). Same structure and spacing as `page.tsx`, so nothing moves when the
 * real page replaces this.
 */
export default function LoadingCampaigns() {
  return (
    <>
      <CampaignsBanner photos={[]} photosLoading />

      <PageShell className="relative z-10 mt-3 lg:-mt-7">
        <div id="campaigns-list" className="mx-auto max-w-4xl scroll-mt-24">
          <CampaignSearchBarSkeleton />
        </div>
      </PageShell>

      <div className="pb-16 pt-8 md:pb-20">
        <PageShell>
          <div className="max-w-(--container-wide) mx-auto">
            <CampaignListingSkeleton />
          </div>
        </PageShell>
      </div>
    </>
  );
}
