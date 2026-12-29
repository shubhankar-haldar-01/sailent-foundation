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

  // Owner, 2026-12-06, of the "Animal Welfare" pill above the title: "remove
  // programm badge from the campaign details page".
  it('shows no programme badge, and the status only when it is not the ordinary one', () => {
    const active = { ...campaigns[0]!, category: 'Animal Welfare', status: 'active' as const };
    const { container, unmount } = render(<CampaignHero campaign={active} />);
    expect(screen.queryByText('Animal Welfare')).toBeNull();
    // The title opens the section.
    expect(container.querySelector('section')!.firstElementChild!.tagName).toBe('H1');
    unmount();

    render(<CampaignHero campaign={{ ...active, status: 'completed' as const }} />);
    expect(screen.queryByText('Animal Welfare')).toBeNull();
    expect(screen.getByText(/completed/i)).toBeInTheDocument();
  });

  // Owner, 2026-12-06: "use full width for the header also and use co header
  // design same and dont use that yeelow touch".
  it('sets the title at the section titles’ weight, across the full width, with no stroke', () => {
    render(<CampaignHero campaign={campaigns[0]!} />);
    const title = screen.getByRole('heading', { level: 1 });

    expect(title).toHaveClass('font-semibold', 'text-title-ink');
    expect(title).not.toHaveClass('font-normal');
    // Each line takes every word that fits: the base styles balance headings,
    // which kept the title to half the width.
    expect(title).toHaveClass('text-wrap');
    expect(title).not.toHaveClass('text-balance', 'text-pretty');
    // Sized to the column on a phone, so its lines stay full ("i want utilize
    // that space for header also"), at the owner's reference size (about 21px
    // on a 430px phone: "the font size is little bigger"), 18 to 32px.
    expect(title).toHaveClass('text-[clamp(1.125rem,5.4cqi,2rem)]');
    // The desktop reference's tighter lines, from 1024px.
    expect(title).toHaveClass('leading-tight', 'lg:leading-[1.1]');
    expect(title.closest('section')).toHaveClass('@container');
    expect(title.querySelector('svg')).toBeNull();
  });

  // Owner, 2026-12-04, of the phone's "₹… raised of ₹… · 69% · 313 supporters":
  // "remove from the mobile view". The donation card further down shows it.
  it('carries no raised-vs-goal bar: the donation card shows the progress', () => {
    const campaign = { ...campaigns[0]!, goalAmount: 72_000_000, amountRaised: 49_450_000 };
    const { container } = render(<CampaignHero campaign={campaign} />);

    expect(screen.queryByText(/raised of/i)).toBeNull();
    expect(screen.queryByText(/supporters|donors/i)).toBeNull();
    expect(
      container.querySelector('[role="progressbar"], [role="img"][aria-label*="%"]'),
    ).toBeNull();
  });

  // Owner, 2026-12-06, of "6,000+ People in need" on a phone: "in mobile view
  // this text should be in the corner".
  it('puts the facts in the corners on a phone: the place left, people in need right', () => {
    const campaign = {
      ...campaigns[0]!,
      location: 'Bastar, Chhattisgarh',
      beneficiaryTarget: 6000,
      endsAt: null,
    };
    const { container } = render(<CampaignHero campaign={campaign} />);

    const facts = container.querySelector('[data-campaign-facts]')!;
    expect(facts).toHaveClass('flex', 'flex-wrap', 'max-md:justify-between');
    const items = [...facts.querySelectorAll('li')].map((item) => item.textContent);
    expect(items).toEqual(['Bastar,Chhattisgarh', '6,000+People in need']);
  });
});
