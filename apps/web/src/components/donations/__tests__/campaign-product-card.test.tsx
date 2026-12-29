import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { CampaignProductCard } from '@/components/donations/campaign-product-card';
import { campaigns } from '@/lib/mock/campaigns';

// The product card in the reference card's own font and weights (owner,
// 2026-12-04: "i want the same font and design like font size boldnes"; chose
// the reference's font): Poppins, the name bold, the price extra-bold in the
// deep brand violet, the percentage violet — an exception to AGENTS.md §11
// item 54's 600 ceiling, for these cards only.

vi.mock('next/image', () => ({
  default: ({ priority: _priority, fill: _fill, ...props }: Record<string, unknown>) => (
    // eslint-disable-next-line @next/next/no-img-element -- a test stub standing in for next/image
    <img {...(props as React.ImgHTMLAttributes<HTMLImageElement>)} />
  ),
}));

const product = {
  ...campaigns.find((campaign) => campaign.products.length > 0)!.products[0]!,
  targetQuantity: 2000,
  providedQuantity: 9,
  unitAmount: 90_000,
  status: 'active' as const,
};

describe('CampaignProductCard', () => {
  it('sets the card at the reference card’s weights and colours, the heavy lines in “Poppins Card”', () => {
    const { container } = render(
      <CampaignProductCard
        product={product}
        quantity={0}
        onQuantityChange={vi.fn()}
        disabled={false}
      />,
    );
    // The card is in the site's Poppins; only its price uses the heavy family.
    expect(container.querySelector('article')).not.toHaveClass('font-product');

    // The name at 600 in the site's Poppins (lighter since 2026-12-04: "A little lighter").
    expect(screen.getByRole('heading', { name: product.name })).toHaveClass(
      'font-semibold',
      'text-body-lg',
    );
    expect(screen.getByRole('heading', { name: product.name })).not.toHaveClass('font-product');
    // The count in medium grey; the percentage in violet.
    expect(screen.getByText('9 / 2,000 Donated')).toHaveClass(
      'font-medium',
      'text-muted-foreground',
    );
    expect(screen.getByText('0%')).toHaveClass('text-primary', 'font-semibold');
    // "PRICE" in grey capitals; the price extra-bold in the deep brand violet.
    expect(screen.getByText('Price')).toHaveClass(
      'uppercase',
      'font-medium',
      'text-muted-foreground',
    );
    expect(screen.getByText('₹900')).toHaveClass(
      'font-product',
      'font-bold',
      'text-brand-950',
      'dark:text-foreground',
    );
    // The quantity, bold.
    expect(screen.getByRole('spinbutton', { name: `Quantity of ${product.name}` })).toHaveClass(
      'font-semibold',
    );
    // Only the price takes the heavy family: it would draw anything lighter at 700.
    expect(screen.getByText('9 / 2,000 Donated')).not.toHaveClass('font-product');
    expect(screen.getByText('Price')).not.toHaveClass('font-product');
  });
});
