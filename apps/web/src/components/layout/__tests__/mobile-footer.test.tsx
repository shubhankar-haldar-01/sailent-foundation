import * as React from 'react';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { Organisation } from '@/lib/content/organisation';

vi.mock('next/image', () => ({
  default: ({
    priority: _p,
    fetchPriority: _f,
    fill: _fill,
    ...props
  }: Record<string, unknown>) => (
    // eslint-disable-next-line @next/next/no-img-element -- a test stub standing in for next/image
    <img {...(props as React.ImgHTMLAttributes<HTMLImageElement>)} />
  ),
}));

import { MobileFooter } from '../mobile-footer';

/*
  The phone footer's Contact us block AS A CARD (owner, 2026-12-20, with a
  screenshot of the plain block and a reference card: "the second image design
  i want it kindly make it"; `AGENTS.md` §11 item 13). What the owner chose:
  the site's resting card, the title centred over a short marigold bar, and
  each detail behind its mark in marigold — the organisation's own details,
  and nothing in place of one that is not set. Then, the same day, with a
  reference: "Explore , Information make bold and also add that yellow
  underline" — the two link columns' headings as the card's title, over the
  same bar, at their start.
*/

function organisation(overrides: Partial<Organisation> = {}): Organisation {
  return {
    name: 'Sailent Foundation',
    registeredAs: null,
    email: 'help@example.org',
    pressEmail: null,
    phoneDisplay: '+91 90000 00000',
    phoneHref: '+919000000000',
    officeHours: null,
    address: {
      line1: 'Main Road',
      line2: null,
      city: 'Patna',
      state: 'Bihar',
      postalCode: null,
      country: 'India',
    },
    addressLine: 'Main Road, Patna, Bihar',
    registration: {
      registrationNumber: null,
      trustDeedNumber: null,
      registeredOn: null,
      pan: null,
      section12A: null,
      section80G: null,
      section80GValidFromAY: null,
      section80GValidUntilAY: null,
      csr1: null,
    },
    social: [],
    isDemo: false,
    ...overrides,
  };
}

const NO_ADDRESS: Organisation['address'] = {
  line1: null,
  line2: null,
  city: null,
  state: null,
  postalCode: null,
  country: null,
};

const contactCard = () => screen.getByRole('region', { name: 'Contact us' });
const marks = (card: HTMLElement) =>
  Array.from(card.querySelectorAll<HTMLElement>('address .text-highlight'));

describe('MobileFooter — Contact us', () => {
  it('is a card: the title centred over a marigold bar, each detail behind a marigold mark', () => {
    render(<MobileFooter organisation={organisation()} year={2026} />);

    const card = contactCard();
    expect(card).toHaveClass('card-standard', 'rounded-2xl');

    const title = within(card).getByRole('heading', { level: 2, name: 'Contact us' });
    expect(title).toHaveClass('text-center', 'text-title-ink', 'text-body-lg', 'font-semibold');

    const bar = card.querySelector('[data-footer-heading-bar]');
    expect(bar).toHaveClass('bg-highlight', 'mx-auto');
    expect(bar).toHaveAttribute('aria-hidden', 'true');
    // Directly under the title, before the details.
    expect(title.nextElementSibling).toBe(bar);

    // The address as ONE line (owner, 2026-12-20: "make them in single row"),
    // then the phone, then the email, each behind its mark.
    const address = card.querySelector('address')!;
    const addressLine = card.querySelector('[data-footer-address]')!;
    expect(addressLine).toHaveTextContent(/^Main Road, Patna, Bihar, India$/);
    // One run of text, not a line over a line: it wraps only where the card is
    // too narrow (320–340px), and then in balanced lines.
    expect(addressLine.children).toHaveLength(0);
    expect(addressLine).toHaveClass('text-balance');
    expect(address).toHaveTextContent(
      /^Main Road, Patna, Bihar, India\+91 90000 00000help@example\.org$/,
    );
    expect(within(card).getByRole('link', { name: '+91 90000 00000' })).toHaveAttribute(
      'href',
      'tel:+919000000000',
    );
    expect(within(card).getByRole('link', { name: 'help@example.org' })).toHaveAttribute(
      'href',
      'mailto:help@example.org',
    );
    const shown = marks(card);
    expect(shown).toHaveLength(3);
    for (const mark of shown) {
      expect(mark.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    }
    // From 640px, where the card is wide, the rows are one block centred under the title.
    expect(address).toHaveClass('sm:mx-auto', 'sm:w-fit');
  });

  it('keeps to the details it has, and offers the contact form when there are none', () => {
    const { unmount } = render(
      <MobileFooter
        organisation={organisation({ phoneDisplay: null, phoneHref: null })}
        year={2026}
      />,
    );
    expect(within(contactCard()).queryByRole('link', { name: /\+91/ })).toBeNull();
    expect(marks(contactCard())).toHaveLength(2);
    unmount();

    // A part of the address not set leaves no gap or stray comma in the line.
    const partly = render(
      <MobileFooter
        organisation={organisation({ address: { ...NO_ADDRESS, city: 'Patna', state: 'Bihar' } })}
        year={2026}
      />,
    );
    expect(contactCard().querySelector('[data-footer-address]')).toHaveTextContent(
      /^Patna, Bihar$/,
    );
    partly.unmount();

    render(
      <MobileFooter
        organisation={organisation({
          email: null,
          phoneDisplay: null,
          phoneHref: null,
          address: NO_ADDRESS,
          addressLine: null,
        })}
        year={2026}
      />,
    );
    const card = contactCard();
    expect(marks(card)).toHaveLength(0);
    expect(within(card).getByRole('link', { name: 'Send us a message' })).toHaveAttribute(
      'href',
      '/contact',
    );
    // The card and its title stay, so the block never vanishes from the footer.
    expect(within(card).getByRole('heading', { level: 2, name: 'Contact us' })).toBeVisible();
  });
});

describe('MobileFooter — Explore and Information', () => {
  it('heads both link columns as the card is headed: bold, in the title ink, over a marigold bar at their start', () => {
    render(<MobileFooter organisation={organisation()} year={2026} />);

    for (const name of ['Explore', 'Information']) {
      const column = screen.getByRole('navigation', { name });
      const heading = within(column).getByRole('heading', { level: 2, name });
      // The same heading as "Contact us": 18px, 600, the title ink.
      expect(heading).toHaveClass('text-title-ink', 'text-body-lg', 'font-semibold');
      expect(heading).not.toHaveClass('text-center');

      const bar = heading.nextElementSibling;
      expect(bar).toHaveAttribute('data-footer-heading-bar');
      expect(bar).toHaveClass('bg-highlight', 'w-10');
      expect(bar).not.toHaveClass('mx-auto');
      expect(bar).toHaveAttribute('aria-hidden', 'true');

      // The links follow, unchanged.
      expect(within(column).getAllByRole('link').length).toBeGreaterThan(0);
    }
  });
});
