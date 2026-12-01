import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import PrivacyPolicyPage from '../page';

const getOrganisationRecords = vi.fn();

vi.mock('@/lib/content/organisation', () => ({
  getOrganisationRecords: () => getOrganisationRecords(),
}));

/*
  The privacy policy (owner, 2026-12-01; AGENTS.md §11 item 43): the owner's
  structure, from a peer organisation's policy, in words that are true of THIS
  site. These hold the lines that must not drift back in: nothing of the other
  organisation, nothing this site does not do, and none of the claims AGENTS.md
  §10 forbids (an 80G certificate from us, refund terms, tax-exempt wording).
*/
describe('PrivacyPolicyPage', () => {
  beforeEach(() => {
    getOrganisationRecords.mockReset();
    getOrganisationRecords.mockResolvedValue({ name: 'Sailent Foundation', email: null });
  });

  async function show() {
    render(await PrivacyPolicyPage());
    return document.body.textContent ?? '';
  }

  it('is the eleven numbered sections, in order', async () => {
    await show();

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      '1. What we collect',
      '2. Why we use it',
      '3. Payments, receipts and 80G claims',
      '4. Who we share it with',
      '5. Cookies and analytics',
      '6. Communication from us',
      '7. How long we keep your data, and how we protect it',
      '8. Children and minors',
      '9. Third-party links',
      '10. Your rights',
      '11. Updates to this policy',
    ]);
  });

  // Owner, 2026-12-01, with a reference image: "like this design".
  // Kept short the same day (owner: "the content is to much").
  it('opens with a short intro card: the page name, one heading line, one sentence', async () => {
    await show();

    const intro = document.querySelector('[data-legal-intro]') as HTMLElement;
    expect(intro).toBeTruthy();
    expect(within(intro).getByText('Privacy policy')).toBeDefined();
    // No "Last updated" date (owner, 2026-12-01: "remove this from both page"),
    // and nothing on the page promises one (owner's approval, the same day).
    expect(intro.textContent).not.toMatch(/last updated/i);
    expect(document.body.textContent).not.toMatch(/last updated/i);
    expect(within(intro).getByRole('heading', { level: 1 }).textContent).toBe(
      'We collect only what we need.',
    );
    // The badge and the sentence.
    expect(intro.querySelectorAll('p')).toHaveLength(2);
    expect(intro.textContent).toContain('We never sell your data');
  });

  it('sets each section in a card of its own', async () => {
    await show();

    const cards = [...document.querySelectorAll('[data-legal-section]')] as HTMLElement[];
    expect(cards).toHaveLength(11);
    for (const card of cards) {
      expect(within(card).getAllByRole('heading', { level: 2 })).toHaveLength(1);
    }
  });

  // Owner, 2026-12-01: "remove this approve the privacy policy content".
  it('is approved: no draft notice', async () => {
    const text = await show();

    expect(screen.queryByText('Draft.')).toBeNull();
    expect(text).not.toContain('Final wording is reviewed and approved');
  });

  it('says what each form collects, the contact form and its mobile number included', async () => {
    const text = await show();

    for (const label of [
      'Donor details:',
      '80G claim details:',
      'Your account:',
      'Event registrations:',
      'Messages and newsletter:',
      'Payment and transaction details:',
      'Technical information:',
    ]) {
      expect(text, label).toContain(label);
    }
    expect(text).toContain(
      'when you write to us through the contact form, your name, email address, mobile number and message',
    );
    // The sign-up form (owner, 2026-12-01; the owner approved this line the same day).
    // An event registration opens no account (corrected with the owner's approval, 2026-12-01).
    expect(text).toContain(
      'an account is opened when you sign up with your name, email address and mobile number, or with your first donation.',
    );
    expect(text).not.toContain('event registration.');
    // Removed by the owner, 2026-12-01 ("remove this").
    expect(text).not.toContain('Past volunteer applications');
    expect(text).not.toContain('Hosting, database, file-storage and error-monitoring providers');
  });

  it('never promises an 80G certificate, a refund or a tax exemption (AGENTS.md §10)', async () => {
    const text = await show();

    // The certificate is named once, to say a receipt is NOT one.
    expect(text.match(/80G certificate/g)).toHaveLength(1);
    expect(text).toContain('A donation receipt is not an 80G certificate.');
    expect(text).toContain('Form 10BE, is issued by the Income Tax Department');
    expect(text).not.toMatch(/refund/i);
    expect(text).not.toMatch(/tax[- ]exempt|tax deductible|80G eligible/i);
  });

  it('carries nothing of the source organisation, and nothing this site does not do', async () => {
    const text = await show();

    expect(text).not.toMatch(/true impact|trueimpactfoundation/i);
    expect(text).not.toMatch(/whatsapp|\bsms\b|platform support|ngo partners|fcra|logistics/i);
    // No analytics or advertising cookies exist; the policy must not say they do.
    expect(text).toContain('We do not use advertising cookies, and we do not run analytics');
    // No period that nobody has decided.
    expect(text).not.toMatch(/eight years|three years|fourteen months|thirty days/i);
  });

  it('gives the address from Admin → Settings to write to, and the contact page', async () => {
    getOrganisationRecords.mockResolvedValue({
      name: 'Sailent Foundation',
      email: 'privacy@sailent.example',
    });
    await show();

    const rights = screen.getByRole('heading', { level: 2, name: '10. Your rights' })
      .parentElement as HTMLElement;
    expect(
      within(rights).getByRole('link', { name: 'privacy@sailent.example' }).getAttribute('href'),
    ).toBe('mailto:privacy@sailent.example');
    expect(within(rights).getByRole('link', { name: 'contact page' }).getAttribute('href')).toBe(
      '/contact',
    );
    // No underline at rest (owner, 2026-12-01); semibold so it is not marked by colour alone.
    const contact = within(rights).getByRole('link', { name: 'contact page' });
    expect(contact.className).not.toMatch(/(^|\s)underline(\s|$)/);
    expect(contact.className).toContain('font-semibold');
  });

  it('prints no address when none is entered: only the contact page', async () => {
    await show();

    const rights = screen.getByRole('heading', { level: 2, name: '10. Your rights' })
      .parentElement as HTMLElement;
    expect(within(rights).queryByRole('link', { name: /@/ })).toBeNull();
    expect(rights.textContent).toContain('write to Sailent Foundation through the contact page.');
  });
});
