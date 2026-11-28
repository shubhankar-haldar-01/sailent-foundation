import { beforeEach, describe, expect, it, vi } from 'vitest';

import { campaigns } from '@/lib/mock/campaigns';
import { siteConfig } from '@/lib/site-config';

/*
  A campaign page's link preview (WhatsApp, Google) describes it with its
  story's first lines — the API's `shortDescription` since the admin stopped
  typing one (owner, 2026-11-29, "Story's first lines") — and, for a campaign
  with no story yet, as the site is described.
*/

const { getCampaign } = vi.hoisted(() => ({ getCampaign: vi.fn() }));
vi.mock('@/lib/content', () => ({
  getCampaign,
  getCampaignDonors: vi.fn(),
  getCampaignFilters: vi.fn(),
  getCampaigns: vi.fn(),
  getPrograms: vi.fn(),
  getStories: vi.fn(),
}));
vi.mock('@/lib/content/organisation', () => ({
  getOrganisationRecords: vi.fn(),
  offers80GNow: vi.fn(),
}));

import { generateMetadata } from '../page';

const params = (slug: string) => ({ params: Promise.resolve({ slug }) });

describe('the campaign page’s link preview', () => {
  beforeEach(() => getCampaign.mockReset());

  it('is the story’s first lines', async () => {
    getCampaign.mockResolvedValue({ ...campaigns[0]!, shortDescription: 'Meena walks to class.' });
    const metadata = await generateMetadata(params(campaigns[0]!.slug));

    expect(metadata.description).toBe('Meena walks to class.');
    expect(metadata.openGraph?.description).toBe('Meena walks to class.');
  });

  it('is the site’s own description for a campaign with no story yet', async () => {
    getCampaign.mockResolvedValue({ ...campaigns[0]!, shortDescription: '' });
    const metadata = await generateMetadata(params(campaigns[0]!.slug));

    expect(metadata.description).toBe(siteConfig.description);
    expect(metadata.openGraph?.description).toBe(siteConfig.description);
  });
});
