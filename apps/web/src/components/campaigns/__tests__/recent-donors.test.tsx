import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { RecentDonors, type CampaignDonor } from '@/components/campaigns/recent-donors';

// "Recent supporters" in the owner's reference design (2026-12-04: "the second
// image design impliment same in our website"): one panel, a pill switch,
// each supporter on a card of their own with a one-letter disc and the amount
// in a pill — the site's own words kept.

const DONORS: CampaignDonor[] = [
  {
    name: 'Shubhankar Haldar',
    anonymous: false,
    amount: 50_000,
    donatedAt: '2026-11-23T10:00:00Z',
  },
  { name: 'Anonymous Donor', anonymous: true, amount: 150_000, donatedAt: '2026-10-01T10:00:00Z' },
  { name: 'Ananya Iyer', anonymous: false, amount: 31_950, donatedAt: '2026-10-02T10:00:00Z' },
];

const rows = () =>
  within(screen.getByRole('region', { name: 'Recent supporters' })).getAllByRole('listitem');

describe('RecentDonors', () => {
  it('keeps the site’s words, in one panel', () => {
    render(<RecentDonors donors={DONORS} />);
    expect(screen.getByRole('heading', { name: 'Recent supporters' })).toBeInTheDocument();
    expect(screen.getByText('People who recently supported this campaign.')).toBeInTheDocument();
  });

  it('puts each supporter on a card: one letter from the name, the name, when, and the amount in a pill', () => {
    render(<RecentDonors donors={DONORS} />);
    const [first, second] = rows();
    expect(first).toHaveClass('rounded-2xl', 'border');
    // One letter, from the same string as the name: "A" beside "Anonymous Donor".
    expect(within(second!).getByText('A')).toHaveAttribute('aria-hidden', 'true');
    expect(within(first!).getByText('S')).toHaveClass('rounded-full', 'size-10');
    expect(within(first!).getByText('Shubhankar Haldar')).toBeInTheDocument();
    expect(within(first!).getByText('₹500')).toHaveClass('rounded-full', 'border');
    // Paise only when there are any.
    expect(within(rows()[2]!).getByText('₹319.50')).toBeInTheDocument();
  });

  it('switches between recent and most generous with a violet pill', () => {
    render(<RecentDonors donors={DONORS} />);
    const recent = screen.getByRole('radio', { name: 'Recent' });
    const generous = screen.getByRole('radio', { name: 'Most generous' });
    expect(recent).toHaveAttribute('aria-checked', 'true');
    expect(recent).toHaveClass('bg-gradient-to-br', 'text-white');
    expect(rows()[0]).toHaveTextContent('Shubhankar Haldar');

    fireEvent.click(generous);
    expect(generous).toHaveAttribute('aria-checked', 'true');
    expect(generous).toHaveClass('bg-gradient-to-br');
    expect(rows()[0]).toHaveTextContent('Anonymous Donor');
  });

  it('shows nothing when nobody has given yet', () => {
    const { container } = render(<RecentDonors donors={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
