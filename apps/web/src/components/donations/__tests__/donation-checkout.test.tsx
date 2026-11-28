import * as React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import type { CheckoutOutcome } from '@/lib/payments/razorpay-checkout';

import { DonationCheckout, type CheckoutSelection } from '../donation-checkout';

beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

// One router for every render, as Next's is: a new object each render would
// re-run the checkout's arrival effect on every render once a donor is saved.
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

// A stand-in for Razorpay's window: what it reports when it closes.
const razorpay = vi.hoisted(() => ({
  open: vi.fn<(handoff: unknown) => Promise<CheckoutOutcome>>(),
}));
vi.mock('@/lib/payments/razorpay-checkout', () => ({
  loadRazorpayScript: async () => undefined,
  openRazorpayCheckout: (handoff: unknown) => razorpay.open(handoff),
}));

const MOCK_SELECTION: CheckoutSelection = {
  campaignSlug: 'clean-water-project',
  campaignTitle: 'Clean Water for Rural Communities',
  items: [
    { campaignProductId: 'prod-1', quantity: 2 },
    { campaignProductId: 'prod-2', quantity: 1 },
  ],
  customAmount: 150000, // ₹1,500
  displayTotal: 450000, // ₹4,500
  lines: [
    { name: 'Water filter', quantity: 2, amount: 200000 },
    { name: 'Hand pump repair', quantity: 1, amount: 100000 },
  ],
};

describe('DonationCheckout', () => {
  /*
    Escape puts the donor back on the Donate button that opened the dialog —
    even when nothing was focused as it opened, which is Safari: a click there
    does not focus a button (found by the WebKit e2e run, 2026-11-28).
  */
  it('gives focus back to the opening button on leaving, even when the click did not focus it', async () => {
    const opener = document.createElement('button');
    opener.textContent = 'Donate ₹4,500';
    document.body.appendChild(opener);
    const openedBy = { current: opener as HTMLElement | null };

    function Harness() {
      const [open, setOpen] = React.useState(true);
      return (
        <DonationCheckout
          open={open}
          onOpenChange={setOpen}
          selection={MOCK_SELECTION}
          returnFocusTo={openedBy}
        />
      );
    }

    try {
      render(<Harness />);
      await screen.findByRole('dialog');
      // Escape asks first (owner, 2026-11-28); leaving then closes the checkout.
      fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
      fireEvent.click(await screen.findByRole('button', { name: 'Leave checkout' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      expect(document.activeElement).toBe(opener);
    } finally {
      opener.remove();
    }
  });

  /*
    The checkout dialog after the owner's reference (2026-11-27): the form
    beside the gift — the campaign, each line, the total — and the careful 80G
    wording. Both the compact summary (below a laptop) and the side panel are
    in the document; CSS shows one of them.
  */
  it('shows the gift beside the form, and states 80G relief carefully', () => {
    render(
      <DonationCheckout open onOpenChange={() => undefined} selection={MOCK_SELECTION} offers80G />,
    );
    const dialog = screen.getByRole('dialog', { name: 'Complete your donation' });
    expect(dialog).toHaveAccessibleDescription(
      'A one-time donation of ₹4,500 to Clean Water for Rural Communities: 3 items and ₹1,500 of your choice.',
    );

    // No eligibility badge: whether a gift qualifies is not this page's to promise.
    expect(screen.queryByText(/80G Eligible/i)).not.toBeInTheDocument();
    // Relief comes through Form 10BE, after the annual filing — never from
    // this receipt (the 80G option's own line says so; the longer notes were
    // removed on the owner's request, 2026-11-27). Said the moment the box is
    // ticked: the options are plain rows at rest.
    const claim = screen.getByRole('checkbox', { name: 'Claim 80G tax relief' });
    fireEvent.click(claim);
    expect(claim).toHaveAccessibleDescription(
      'We report your PAN in our Form 10BD filing; you then receive Form 10BE.',
    );
    expect(screen.queryByText(/certificate/i)).not.toBeInTheDocument();

    expect(screen.getAllByText('Clean Water for Rural Communities').length).toBeGreaterThan(0);
    expect(screen.getAllByText('₹4,500').length).toBeGreaterThan(0);

    // No claim the records cannot back: only the donation card's own assurances.
    expect(screen.queryByText(/Verified|Trusted NGO/i)).not.toBeInTheDocument();
    expect(dialog.querySelector('.card-standard, .card-elevated')).toBeNull();
  });

  it('lists each item, the amount of the donor’s choice and the total', () => {
    render(<DonationCheckout open onOpenChange={() => undefined} selection={MOCK_SELECTION} />);
    const summary = screen.getByRole('complementary', { name: 'Your donation' });

    expect(summary).toHaveTextContent('Water filter × 2₹2,000');
    expect(summary).toHaveTextContent('Hand pump repair × 1₹1,000');
    expect(summary).toHaveTextContent('Amount of your choice₹1,500');
    expect(summary).toHaveTextContent('TotalOne-time donation₹4,500');
  });

  it('offers no refund terms: there is no published refund policy yet', () => {
    render(<DonationCheckout open onOpenChange={() => undefined} selection={MOCK_SELECTION} />);

    expect(screen.queryByText(/refund/i)).not.toBeInTheDocument();
  });

  it('renders pay button with display total', () => {
    render(<DonationCheckout open onOpenChange={() => undefined} selection={MOCK_SELECTION} />);

    const payButton = screen.getByRole('button', { name: /Pay ₹4,500/i });
    expect(payButton).toBeInTheDocument();
  });

  /*
    "Wait, your support can still help" (owner, 2026-11-28, after a reference):
    the ✕, Escape and the backdrop ask before the checkout closes; staying is the
    default; "Change" goes back to the card without asking.
  */
  describe('asking before the donor leaves', () => {
    function Harness({ onChange }: { onChange: (open: boolean) => void }) {
      const [open, setOpen] = React.useState(true);
      return (
        <DonationCheckout
          open={open}
          onOpenChange={(next) => {
            onChange(next);
            setOpen(next);
          }}
          selection={MOCK_SELECTION}
        />
      );
    }

    it('asks on the close button, in plain words, with staying first', async () => {
      const onChange = vi.fn();
      render(<Harness onChange={onChange} />);
      fireEvent.click(await screen.findByRole('button', { name: 'Close' }));

      const ask = await screen.findByRole('alertdialog', {
        name: 'Wait, your support can still help',
      });
      expect(ask).toHaveAccessibleDescription(
        'You are one step away from supporting this campaign. Even a small contribution can create real impact.',
      );
      const buttons = Array.from(ask.querySelectorAll('button')).map(
        (button) => button.textContent,
      );
      expect(buttons).toEqual(['Continue donation', 'Leave checkout']);
      await waitFor(() =>
        expect(document.activeElement).toBe(
          screen.getByRole('button', { name: 'Continue donation' }),
        ),
      );
      // Nothing has closed yet: the checkout is still there, behind the question,
      // and hidden from assistive technology while the question is open.
      expect(onChange).not.toHaveBeenCalled();
      const behind = screen.getByRole('dialog', { hidden: true });
      expect(behind).toHaveTextContent('Complete your donation');
      expect(behind).toHaveAttribute('aria-hidden', 'true');
    });

    it('stays, with what was typed, when the donor continues', async () => {
      const onChange = vi.fn();
      render(<Harness onChange={onChange} />);
      fireEvent.change(await screen.findByLabelText(/Full name/i), {
        target: { value: 'Staying Donor' },
      });
      const close = screen.getByRole('button', { name: 'Close' });
      fireEvent.click(close);
      fireEvent.click(await screen.findByRole('button', { name: 'Continue donation' }));

      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
      expect(onChange).not.toHaveBeenCalled();
      expect(screen.getByLabelText(/Full name/i)).toHaveValue('Staying Donor');
      await waitFor(() => expect(document.activeElement).toBe(close));
    });

    it('treats Escape inside the question as staying', async () => {
      const onChange = vi.fn();
      render(<Harness onChange={onChange} />);
      fireEvent.click(await screen.findByRole('button', { name: 'Close' }));
      const stay = await screen.findByRole('button', { name: 'Continue donation' });
      fireEvent.keyDown(stay, { key: 'Escape' });

      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
      expect(onChange).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog', { name: 'Complete your donation' })).toBeInTheDocument();
    });

    it('asks on Escape too, and closes only on "Leave checkout"', async () => {
      const onChange = vi.fn();
      render(<Harness onChange={onChange} />);
      await screen.findByRole('dialog');
      fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
      await screen.findByRole('alertdialog');
      expect(onChange).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole('button', { name: 'Leave checkout' }));
      await waitFor(() => expect(onChange).toHaveBeenCalledWith(false));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it('does not ask when the donor goes back to change the gift', async () => {
      const onChange = vi.fn();
      render(<Harness onChange={onChange} />);
      const [change] = await screen.findAllByRole('button', { name: 'Change' });
      fireEvent.click(change!);
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      expect(onChange).toHaveBeenCalledWith(false);
    });
  });

  /*
    "Your donation was not completed" (owner, 2026-11-28, after a reference):
    beside the status from \`lg\`, the campaign with the amount, what to try and
    where to get help; and a checkout opened again after leaving starts at the
    form, with what was typed.
  */
  describe('when Razorpay closes without a payment', () => {
    const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
    const json = (body: unknown) =>
      new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

    beforeEach(() => {
      window.sessionStorage.clear();
      razorpay.open.mockReset();
      razorpay.open.mockResolvedValue({ kind: 'dismissed' });
      fetchMock.mockReset();
      fetchMock.mockImplementation(async (url) =>
        url === '/api/bff/donations'
          ? json({
              success: true,
              data: {
                razorpayKeyId: 'rzp_test_x',
                razorpayOrderId: 'order_1',
                amount: 450000,
                currency: 'INR',
                donationId: 'don-1',
                reference: 'DON-BBBB2222',
                donor: { name: 'Ravi Kumar', email: 'ravi@example.org', phone: '9876543210' },
              },
            })
          : json({ success: true, data: { status: 'pending' } }),
      );
      vi.stubGlobal('fetch', fetchMock);
    });
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    function Harness() {
      const [open, setOpen] = React.useState(true);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Donate again
          </button>
          <DonationCheckout open={open} onOpenChange={setOpen} selection={MOCK_SELECTION} />
        </>
      );
    }

    async function payAndClose() {
      fireEvent.change(await screen.findByLabelText(/Full name/i), {
        target: { value: 'Ravi Kumar' },
      });
      fireEvent.change(screen.getByLabelText(/^Email\s*\*?$/i), {
        target: { value: 'ravi@example.org' },
      });
      fireEvent.change(screen.getByLabelText(/Mobile number/i), {
        target: { value: '9876543210' },
      });
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /Pay ₹4,500/ }));
      });
      return screen.findByRole('dialog', { name: 'Your donation was not completed' });
    }

    it('shows the campaign and the amount beside the status, with what to try and where to ask', async () => {
      render(<Harness />);
      const dialog = await payAndClose();

      expect(dialog).toHaveTextContent('Clean Water for Rural Communities');
      expect(dialog).toHaveTextContent('₹4,500 · One-time');
      expect(dialog).toHaveAccessibleDescription(
        /^Hi Ravi Kumar, your payment could not be completed/,
      );
      expect(screen.getByRole('heading', { name: 'What can you do now?' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Need help?' })).toBeInTheDocument();
      expect(dialog).toHaveTextContent('Our team can assist you.');
      // One orange action: Pay again. Leaving and correcting are quieter.
      expect(screen.getByRole('button', { name: /Retry payment securely/ }).className).toMatch(
        /\bbg-action\b/,
      );
      expect(screen.getByRole('link', { name: 'Go to home' }).className).not.toMatch(/bg-action/);
      // No card inside a card, and not the form's gift summary.
      expect(dialog.querySelector('.card-standard, .card-elevated')).toBeNull();
      expect(screen.queryByRole('complementary', { name: 'Your donation' })).toBeNull();
    });

    it('starts at the form when opened again after leaving, with what was typed', async () => {
      render(<Harness />);
      await payAndClose();

      fireEvent.click(screen.getByRole('button', { name: 'Close' }));
      fireEvent.click(await screen.findByRole('button', { name: 'Leave checkout' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

      fireEvent.click(screen.getByRole('button', { name: 'Donate again' }));
      expect(
        await screen.findByRole('dialog', { name: 'Complete your donation' }),
      ).toBeInTheDocument();
      expect(screen.getByLabelText(/Full name/i)).toHaveValue('Ravi Kumar');
      expect(screen.queryByText('Your donation was not completed')).not.toBeInTheDocument();
    });
  });
});
