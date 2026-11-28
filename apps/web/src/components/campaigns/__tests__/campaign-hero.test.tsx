import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CampaignHero } from '../campaign-hero';
import { campaigns } from '@/lib/mock/campaigns';

/*
  The top of the campaign page shows just the title (owner, 2026-11-29,
  "Story's first lines"): the line under it was the short description, which
  the admin no longer types, and the story it is now made from is told further
  down the same page.
*/
describe('CampaignHero', () => {
  it('shows the title and no line under it', () => {
    const campaign = { ...campaigns[0]!, shortDescription: 'The story’s first lines.' };
    render(<CampaignHero campaign={campaign} />);

    expect(screen.getByRole('heading', { level: 1, name: campaign.title })).toBeInTheDocument();
    expect(screen.queryByText('The story’s first lines.')).toBeNull();
  });
});
