import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import TermsPage from '../page';

const getOrganisationRecords = vi.fn();

vi.mock('@/lib/content/organisation', () => ({
  getOrganisationRecords: () => getOrganisationRecords(),
}));

/*
  The terms of use (owner, 2026-12-01; AGENTS.md §11 item 44): the owner's
  structure, from a peer organisation's terms, in words true of THIS site.
  These hold what must not drift back in: the other organisation, things this
  site does not do, an 80G certificate from us, and the old false waitlist.
*/
describe('TermsPage', () => {
  beforeEach(() => {
    getOrganisationRecords.mockReset();
    getOrganisationRecords.mockResolvedValue({ name: 'Sailent Foundation', email: null });
  });

  async function show() {
    render(await TermsPage());
    return document.body.textContent ?? '';
  }

  it('is the fourteen numbered sections, in order, each in a card, under a short intro', async () => {
    await show();

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    const intro = document.querySelector('[data-legal-intro]') as HTMLElement;
    expect(within(intro).getByText('Terms of use')).toBeDefined();
    // No "Last updated" date (owner, 2026-12-01: "remove this from both page"),
    // and nothing on the page promises one (owner's approval, the same day).
    expect(intro.textContent).not.toMatch(/last updated/i);
    expect(document.body.textContent).not.toMatch(/last updated/i);
    expect(within(intro).getByRole('heading', { level: 1 }).textContent).toBe(
      'Simple, honest terms for giving.',
    );
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      '1. Acceptance of terms',
      '2. What this website does',
      '3. Making a donation',
      '4. Payments and confirmations',
      '5. Your 80G claim',
      '6. Our campaigns',
      '7. Refunds and failed payments',
      '8. Your responsibilities',
      '9. Campaign content and updates',
      '10. Third-party services',
      '11. Our liability',
      '12. Changes to these terms',
      '13. Governing law',
      '14. Contact us',
    ]);
    expect(document.querySelectorAll('[data-legal-section]')).toHaveLength(14);
  });

  // Owner, 2026-12-01: "remove this", of the draft notice.
  it('is approved: no draft notice', async () => {
    const text = await show();
    expect(screen.queryByText('Draft.')).toBeNull();
    expect(text).not.toContain('Final wording is reviewed and approved');
  });

  it('never promises an 80G certificate from us, and says a receipt is not one (AGENTS.md §10)', async () => {
    const text = await show();

    expect(text.match(/80G certificate/g)).toHaveLength(1);
    expect(text).toContain('Your donation receipt is not an 80G certificate.');
    expect(text).toContain('Form 10BE, follows that filing');
    expect(text).not.toMatch(/tax[- ]exempt|tax deductible|80G eligible/i);
  });

  it('carries the owner’s refund terms, and the paid-event refund the site really makes', async () => {
    const text = await show();

    expect(text).toContain('Donations are generally final once the payment is confirmed');
    expect(text).toContain(
      'If you pay for an event and we cannot give you a place, we refund that payment.',
    );
  });

  it('carries nothing of the source organisation, and nothing this site does not do', async () => {
    const text = await show();

    expect(text).not.toMatch(/true impact|trueimpactfoundation/i);
    expect(text).not.toMatch(/whatsapp|logistics partner|analytics service|ngo partner|volunteer/i);
    expect(text).not.toMatch(/suggested amount|platform support/i);
    // The old page promised a waitlist; there is none (AGENTS.md §10).
    expect(text).not.toMatch(/waitlist/i);
  });

  it('links the privacy policy, never the removed donation policy, and says who to write to', async () => {
    getOrganisationRecords.mockResolvedValue({
      name: 'Sailent Foundation',
      email: 'help@sailent.example',
    });
    await show();

    expect(screen.getByRole('link', { name: 'privacy policy' }).getAttribute('href')).toBe(
      '/privacy-policy',
    );
    // The Donation policy page was removed (owner, 2026-12-02).
    expect(screen.queryByRole('link', { name: /donation policy/i })).toBeNull();
    expect(document.querySelector('a[href="/donation-policy"]')).toBeNull();
    const contact = screen.getByRole('heading', { level: 2, name: '14. Contact us' })
      .parentElement as HTMLElement;
    expect(
      within(contact).getByRole('link', { name: 'help@sailent.example' }).getAttribute('href'),
    ).toBe('mailto:help@sailent.example');
    expect(within(contact).getByRole('link', { name: 'contact page' }).getAttribute('href')).toBe(
      '/contact',
    );
  });
});
