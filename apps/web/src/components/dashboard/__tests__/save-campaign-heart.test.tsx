import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/donor/actions', () => ({ saveCampaign: vi.fn(), unsaveCampaign: vi.fn() }));

import { SaveCampaignHeart } from '../save-campaign-button';

/*
  The save heart on a campaign card is red (owner, 2026-11-29: "kindly make the
  hear color red"): an outline when not saved, filled when saved. It was the
  brand green.
*/
describe('SaveCampaignHeart', () => {
  const heart = (element: HTMLElement) => element.querySelector('svg')!;

  it('is a red outline for a visitor, who is asked to sign in', () => {
    render(<SaveCampaignHeart campaignId="c1" title="Water" signedIn={false} saved={false} />);
    const link = screen.getByRole('link', { name: 'Sign in to save Water' });
    expect(link).toHaveClass('text-destructive', 'hover:bg-destructive-subtle');
    expect(link).not.toHaveClass('text-primary');
    expect(heart(link)).not.toHaveClass('fill-current');
  });

  it('is filled red once a donor has saved the campaign', () => {
    render(<SaveCampaignHeart campaignId="c1" title="Water" signedIn saved />);
    const button = screen.getByRole('button', { pressed: true });
    expect(button).toHaveClass('text-destructive');
    expect(heart(button)).toHaveClass('fill-current');
  });
});
