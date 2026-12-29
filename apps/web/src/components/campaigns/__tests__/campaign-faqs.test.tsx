import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CampaignFaqs } from '@/components/campaigns/campaign-faqs';

// The FAQs in the owner's reference design (2026-12-04: "faq section design i
// want this make sure the design should align"): one panel, a card per
// question, the open one's header a deep violet bar with its chevron in a
// marigold disc.

const FAQS = [
  { question: 'How is the money spent?', answer: 'On the clinic’s running costs.' },
  { question: 'Will I get a receipt?', answer: 'Yes, by email.' },
];

describe('CampaignFaqs', () => {
  it('puts each question on its own card inside one panel', () => {
    const { container } = render(<CampaignFaqs faqs={FAQS} />);
    expect(screen.getByRole('heading', { name: 'FAQs' })).toBeInTheDocument();
    const cards = container.querySelectorAll('[data-faq-card]');
    expect(cards).toHaveLength(2);
    for (const card of cards) expect(card).toHaveClass('rounded-2xl', 'border');
  });

  it('opens one question at a time, its header the violet bar with a marigold chevron disc', () => {
    render(<CampaignFaqs faqs={FAQS} />);
    const first = screen.getByRole('button', { name: 'How is the money spent?' });
    const second = screen.getByRole('button', { name: 'Will I get a receipt?' });

    fireEvent.click(first);
    expect(first).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('On the clinic’s running costs.')).toBeVisible();
    // Every class is its own token — joined strings once glued two classes into
    // one that matched nothing, and the open bar showed white on white.
    expect(first).toHaveClass(
      'data-[state=open]:bg-brand-600',
      'data-[state=open]:text-white',
      '[&>svg]:bg-highlight-soft',
      '[&>svg]:rounded-full',
      '[&[data-state=open]>svg]:bg-highlight',
    );

    fireEvent.click(second);
    expect(second).toHaveAttribute('aria-expanded', 'true');
    expect(first).toHaveAttribute('aria-expanded', 'false');
  });

  it('renders nothing without questions', () => {
    const { container } = render(<CampaignFaqs faqs={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
