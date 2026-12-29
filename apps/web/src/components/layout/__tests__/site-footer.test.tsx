import * as React from 'react';
import { render, within } from '@testing-library/react';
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

const organisation: Organisation = {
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
};

vi.mock('@/lib/content/organisation', () => ({
  getOrganisation: vi.fn(async () => organisation),
}));

import { SiteFooter } from '../site-footer';

/*
  The desktop footer in the TYPE AND PLACEMENT of the owner's reference
  (2026-12-20: "make sure our footer have the same kind of font appearance
  like boldness weight etc only and also alignment placement of the text dont
  copy the design"; `AGENTS.md` §11 item 13). What changed, and nothing else:
  the three headings as the phone footer's (18px, 600, the title ink), over the
  same marigold bar since 2026-12-21 ("add yellow underline"); the columns in the reference's proportions; the contact rows level with
  the link rows; the address in one line.
*/

async function renderFooter() {
  render(await SiteFooter());
  // The desktop half (the phone footer, `md:hidden`, is rendered beside it).
  return document.querySelector<HTMLElement>('footer > div.container-page')!;
}

describe('SiteFooter — desktop', () => {
  it('heads Explore, Information and Contact us as the phone footer does, over the marigold bar', async () => {
    const desktop = await renderFooter();

    for (const name of ['Explore', 'Information', 'Contact us']) {
      const heading = within(desktop).getByRole('heading', { level: 2, name });
      expect(heading).toHaveClass('text-title-ink', 'text-body-lg', 'font-semibold', 'leading-6');
      expect(heading).not.toHaveClass('text-sm', 'font-medium');

      const bar = heading.nextElementSibling;
      expect(bar).toHaveAttribute('data-footer-heading-bar');
      expect(bar).toHaveAttribute('aria-hidden', 'true');
      expect(bar).toHaveClass('bg-highlight', 'w-10');
    }
    expect(desktop.querySelectorAll('[data-footer-heading-bar]')).toHaveLength(3);
  });

  it('spreads the columns as the reference, and keeps the contact rows level with the link rows', async () => {
    const desktop = await renderFooter();

    const grid = desktop.firstElementChild as HTMLElement;
    expect(grid).toHaveClass('lg:grid-cols-[4fr_2.4fr_2.4fr_3.2fr]');
    // The two link columns join the footer's own grid from 1024px.
    const explore = within(desktop).getByRole('navigation', { name: 'Explore' });
    expect(explore.parentElement).toHaveClass('lg:contents');

    // Link rows and contact rows alike: 24px each (2px padding, a 20px line), 8px apart.
    expect(within(explore).getByRole('list')).toHaveClass('space-y-2');
    const address = desktop.querySelector('address')!;
    expect(address).toHaveClass('space-y-2');
    for (const row of Array.from(address.children)) {
      expect(row).toHaveClass('py-0.5');
    }
  });

  it('shows the address in one line, then the phone and the email', async () => {
    const desktop = await renderFooter();

    const line = desktop.querySelector('[data-footer-address]')!;
    expect(line).toHaveTextContent(/^Main Road, Patna, Bihar, India$/);
    expect(line.children).toHaveLength(0);
    expect(within(desktop).getByRole('link', { name: '+91 90000 00000' })).toHaveAttribute(
      'href',
      'tel:+919000000000',
    );
    expect(within(desktop).getByRole('link', { name: 'help@example.org' })).toHaveAttribute(
      'href',
      'mailto:help@example.org',
    );
  });
});
