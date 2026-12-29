import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

/*
  "Confirm registration" stays disabled until every required field is filled
  and the terms are agreed (owner, 2026-11-27), and the line under it says
  exactly what is still needed — a greyed-out button always explains itself.
*/

vi.mock('@/lib/donor/actions', () => ({
  createEventRegistrationOrder: vi.fn(),
  registerForEvent: vi.fn(),
  requestEventRegistrationOtp: vi.fn(),
  verifyEventRegistrationOtp: vi.fn(),
}));
vi.mock('@/lib/payments/razorpay-checkout', () => ({
  loadRazorpayScript: vi.fn(),
  openRazorpayCheckout: vi.fn(),
}));

const { EventRegistrationFlow } = await import('../event-registration-flow');

const base = {
  eventId: 'event-1',
  slug: 'community-health-camp',
  eventTitle: 'Community health camp',
  startsAt: '2027-01-15T04:30:00.000Z',
  availability: 'register' as const,
};

const confirm = () => screen.getByRole('button', { name: /Confirm Registration/ });
const stillNeeded = () => document.getElementById('registration-still-needed');

function fill(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

describe('EventRegistrationFlow: ready to confirm', () => {
  it('starts disabled, saying what is still needed', () => {
    render(
      <EventRegistrationFlow {...base} isSignedIn initialProfile={{ email: 'asha@example.org' }} />,
    );

    expect(confirm()).toBeDisabled();
    expect(confirm()).toHaveAccessibleDescription(
      'Still needed: your full name, a 10-digit mobile number and agreeing to the Terms of use and Privacy policy.',
    );
  });

  it('enables once every field is filled and the terms are agreed, and not before', () => {
    render(
      <EventRegistrationFlow {...base} isSignedIn initialProfile={{ email: 'asha@example.org' }} />,
    );

    fill(/^Full Name/, 'A');
    fill(/^Mobile number/, '98765');
    expect(confirm()).toBeDisabled();
    expect(stillNeeded()).toHaveTextContent(
      'Still needed: your full name, a 10-digit mobile number and agreeing to the Terms of use and Privacy policy.',
    );

    fill(/^Full Name/, 'Asha Verma');
    fill(/^Mobile number/, '9876543210');
    expect(confirm()).toBeDisabled();
    expect(stillNeeded()).toHaveTextContent(
      'Still needed: agreeing to the Terms of use and Privacy policy.',
    );

    const terms = screen.getByRole('checkbox', { name: /I agree to the Terms of use/ });
    fireEvent.click(terms);
    expect(confirm()).toBeEnabled();
    expect(stillNeeded()).toBeNull();

    // Unticking the terms takes it away again.
    fireEvent.click(terms);
    expect(confirm()).toBeDisabled();
  });

  it('asks a guest to verify their email first', () => {
    render(<EventRegistrationFlow {...base} />);
    expect(stillNeeded()).toHaveTextContent('your email verified by OTP');
  });

  it('needs every attendee’s name when booking several passes', () => {
    render(
      <EventRegistrationFlow
        {...base}
        isSignedIn
        initialProfile={{ email: 'asha@example.org', fullName: 'Asha Verma', phone: '9876543210' }}
      />,
    );
    fireEvent.click(screen.getByRole('checkbox', { name: /I agree to the Terms of use/ }));
    expect(confirm()).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: '2' }));
    const confirmTwo = screen.getByRole('button', { name: /Confirm Registration \(2 Passes\)/ });
    expect(confirmTwo).toBeDisabled();
    expect(stillNeeded()).toHaveTextContent('Still needed: every attendee’s name.');

    fill(/^Pass 2 Attendee Name/, 'Ravi Verma');
    expect(confirmTwo).toBeEnabled();
  });

  it('accepts a saved mobile number written with +91', () => {
    render(
      <EventRegistrationFlow
        {...base}
        isSignedIn
        initialProfile={{
          email: 'asha@example.org',
          fullName: 'Asha Verma',
          phone: '+91 98765 43210',
        }}
      />,
    );
    fireEvent.click(screen.getByRole('checkbox', { name: /I agree to the Terms of use/ }));
    expect(confirm()).toBeEnabled();
  });
});

/*
  The terms and the privacy policy open in the same window, without an
  underline (owner, 2026-12-07: "make sure it should be same windo and also
  remove the under line").
*/
describe('EventRegistrationFlow: the consent links', () => {
  it('open the terms and the privacy policy in the same window, not underlined', () => {
    render(
      <EventRegistrationFlow {...base} isSignedIn initialProfile={{ email: 'asha@example.org' }} />,
    );
    for (const [name, href] of [
      ['Terms of use', '/terms'],
      ['Privacy policy', '/privacy-policy'],
    ] as const) {
      const link = screen.getByRole('link', { name });
      expect(link).toHaveAttribute('href', href);
      expect(link).not.toHaveAttribute('target');
      expect(link).not.toHaveClass('underline');
    }
  });
});
