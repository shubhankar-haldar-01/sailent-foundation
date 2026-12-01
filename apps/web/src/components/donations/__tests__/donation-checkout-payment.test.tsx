import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { basketKey } from '@/lib/payments/checkout-attempt';
import { saveAttempt, saveDonor, selectionKey } from '@/lib/payments/checkout-session';
import type { CheckoutOutcome } from '@/lib/payments/razorpay-checkout';

import { DonationCheckout, type CheckoutSelection } from '../donation-checkout';

/*
  The payment flow (Phase 3 of the UI feedback system, 2026-11-19): never two
  donations for one basket, closing Razorpay is "cancelled" not an error, the
  server decides the outcome, and the donor's details survive a retry.
  Razorpay and the network are stand-ins; the server's verification is the
  API's own suite.
*/

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const razorpay = vi.hoisted(() => ({
  open: vi.fn<(handoff: unknown) => Promise<CheckoutOutcome>>(),
}));
vi.mock('@/lib/payments/razorpay-checkout', () => ({
  loadRazorpayScript: async () => undefined,
  openRazorpayCheckout: (handoff: unknown) => razorpay.open(handoff),
}));

beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

const SELECTION: CheckoutSelection = {
  campaignSlug: 'school-kits-jharkhand',
  campaignTitle: 'School kits',
  items: [{ campaignProductId: 'prod-1', quantity: 1 }],
  customAmount: 50_000,
  displayTotal: 140_000,
};
const DONOR = { name: 'Asha Verma', email: 'asha@example.org', phone: '9876543210' };
const HANDOFF = {
  razorpayKeyId: 'rzp_test_x',
  razorpayOrderId: 'order_1',
  amount: 140_000,
  currency: 'INR',
  donationId: 'don-1',
  reference: 'DON-AAAA1111',
  donor: DONOR,
};

const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
const onOpenChange = vi.fn<(open: boolean) => void>();
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const posts = () =>
  fetchMock.mock.calls.filter(
    ([url, init]) => url === '/api/bff/donations' && init?.method === 'POST',
  );

beforeEach(() => {
  window.sessionStorage.clear();
  onOpenChange.mockReset();
  router.push.mockReset();
  router.replace.mockReset();
  razorpay.open.mockReset();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function fill(values = DONOR) {
  fireEvent.change(screen.getByLabelText(/Full name/), { target: { value: values.name } });
  fireEvent.change(screen.getByLabelText(/^Email\s*\*?$/), { target: { value: values.email } });
  fireEvent.change(screen.getByLabelText(/Mobile number/), { target: { value: values.phone } });
}
const payButton = () =>
  screen.getByRole('button', { name: /Pay ₹1,400|Waiting|Preparing|Checking|Confirming/ });

describe('the donor form', () => {
  it('checks a field when it is left, links the error to it, and clears it once corrected', () => {
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    const email = screen.getByLabelText(/^Email\s*\*?$/);

    fireEvent.change(email, { target: { value: 'asha@' } });
    fireEvent.blur(email);
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(email.getAttribute('aria-describedby')).toContain('email-error');
    expect(document.getElementById('email-error')).toBeVisible();

    fireEvent.change(email, { target: { value: 'asha@example.org' } });
    expect(email).not.toHaveAttribute('aria-invalid');
    expect(document.getElementById('email-error')).toBeNull();
  });

  it('on Pay with mistakes, focuses the first one and sends nothing', () => {
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    fill({ name: 'Asha Verma', email: 'nope', phone: '12' });

    fireEvent.click(payButton());

    expect(document.activeElement).toBe(screen.getByLabelText(/^Email\s*\*?$/));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('fills in the details given earlier in this visit', async () => {
    saveDonor({ ...DONOR, anonymous: false });
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);

    await waitFor(() => expect(screen.getByLabelText(/Full name/)).toHaveValue('Asha Verma'));
    expect(screen.getByLabelText(/^Email\s*\*?$/)).toHaveValue('asha@example.org');
  });
});

describe('paying', () => {
  it('creates ONE donation however often Pay is pressed', async () => {
    fetchMock.mockImplementation(async () => json({ success: true, data: HANDOFF }));
    razorpay.open.mockReturnValue(new Promise(() => undefined)); // Checkout left open
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    fill();

    await act(async () => {
      fireEvent.click(payButton());
      fireEvent.click(payButton());
      fireEvent.submit(payButton().closest('form')!);
    });

    await waitFor(() => expect(razorpay.open).toHaveBeenCalledTimes(1));
    expect(posts()).toHaveLength(1);
    // Razorpay's window has the screen: the dialog has stepped aside, so there
    // is no Pay button left to press (2026-11-27, the checkout dialog).
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  /*
    "Your donation was not completed" (owner, 2026-11-28, after a reference):
    closing Razorpay, or a failure Razorpay reports, turns the checkout into
    this screen — information, not an error — with a way to pay again, a way
    home, what to try, and where to get help.
  */
  it('turns a closed payment window into "Your donation was not completed", not an error', async () => {
    fetchMock.mockImplementation(async () => json({ success: true, data: HANDOFF }));
    razorpay.open.mockResolvedValue({ kind: 'dismissed' });
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    fill();

    await act(async () => {
      fireEvent.click(payButton());
    });

    const dialog = await screen.findByRole('dialog', { name: 'Your donation was not completed' });
    const heading = screen.getByRole('heading', { name: 'Your donation was not completed' });
    // Announced politely and focused, so it is read first; never an alert.
    expect(heading.closest('[role="status"]')).not.toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(heading));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(dialog).toHaveTextContent('Payment not completed');
    expect(dialog).toHaveAccessibleDescription(
      'Hi Asha Verma, your payment could not be completed due to cancellation, a network issue or a bank decline.',
    );
    // A closed window has no reason to quote.
    expect(dialog).not.toHaveTextContent(/Razorpay said/);
    // The reference, to quote if the donor contacts us.
    expect(dialog).toHaveTextContent('Reference DON-AAAA1111');

    expect(screen.getByRole('button', { name: /Retry payment securely/ })).toBeEnabled();
    expect(screen.getByRole('link', { name: 'Go to home' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('button', { name: 'Change your details' })).toBeEnabled();
    expect(screen.getByRole('heading', { name: 'What can you do now?' })).toBeInTheDocument();
    expect(
      Array.from(dialog.querySelectorAll('li')).map((item) => item.textContent?.trim()),
    ).toEqual([
      'Try again with UPI, card or net banking.',
      'Check your internet connection before retrying.',
      'If your bank declined it, use a different payment method.',
    ]);
    // Help in a new tab, so the checkout and what was typed stay put.
    const contact = screen.getByRole('link', { name: 'Contact us (opens in a new tab)' });
    expect(contact).toHaveAttribute('href', '/contact');
    expect(contact).toHaveAttribute('target', '_blank');
    expect(contact).toHaveAttribute('rel', 'noopener noreferrer');
    // No eyebrow label over the campaign, no WhatsApp the site does not have.
    expect(screen.queryByText(/^campaign$/i)).toBeNull();
    expect(screen.getByRole('heading', { name: 'Need help?' })).toBeInTheDocument();
    expect(dialog).not.toHaveTextContent(/whatsapp/i);
    expect(dialog).not.toHaveTextContent(/refund/i);
    // The form is not on screen meanwhile; its values are kept (below).
    expect(screen.queryByLabelText(/Full name/)).toBeNull();
  });

  it('shows the same screen for a failure Razorpay reports, with its words and the reference', async () => {
    fetchMock.mockImplementation(async () => json({ success: true, data: HANDOFF }));
    razorpay.open.mockResolvedValue({ kind: 'failed', reason: 'Your bank declined the payment.' });
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    fill();

    await act(async () => {
      fireEvent.click(payButton());
    });

    const dialog = await screen.findByRole('dialog', { name: 'Your donation was not completed' });
    const status = screen
      .getByRole('heading', { name: 'Your donation was not completed' })
      .closest('[role="status"]');
    expect(status).toHaveTextContent('Razorpay said: Your bank declined the payment.');
    expect(status).toHaveTextContent('Reference DON-AAAA1111');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(dialog).toHaveTextContent('Payment not completed');
    expect(dialog).not.toHaveTextContent(/refund/i);
    expect(screen.getByRole('button', { name: /Retry payment securely/ })).toBeEnabled();
  });

  it('keeps every other error at the form, with its own message', async () => {
    fetchMock.mockImplementation(async () =>
      json({ success: false, error: { message: 'This campaign is closed.' } }, 409),
    );
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    fill();

    await act(async () => {
      fireEvent.click(payButton());
    });

    expect(await screen.findByRole('alert')).toHaveTextContent('This campaign is closed.');
    expect(razorpay.open).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Complete your donation' })).toBeInTheDocument();
    expect(screen.queryByText('Your donation was not completed')).toBeNull();
    expect(screen.getByLabelText(/Full name/)).toHaveValue('Asha Verma');
  });

  it('waits for the SERVER, full screen, then shows the server’s answer', async () => {
    let verified: (response: Response) => void = () => undefined;
    fetchMock.mockImplementation(async (url) =>
      url.endsWith('/verify-payment')
        ? new Promise<Response>((resolve) => (verified = resolve))
        : json({ success: true, data: HANDOFF }),
    );
    razorpay.open.mockResolvedValue({
      kind: 'paid',
      result: { razorpayOrderId: 'order_1', razorpayPaymentId: 'pay_1', razorpaySignature: 'sig' },
    });
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    fill();

    await act(async () => {
      fireEvent.click(payButton());
    });

    expect(await screen.findByText('Confirming your payment…', { selector: 'p' })).toBeVisible();
    expect(router.push).not.toHaveBeenCalled();
    await act(async () => {
      verified(json({ success: true }));
    });
    expect(router.push).toHaveBeenCalledWith('/donation/DON-AAAA1111');
  });

  it('says so when offline, and sends nothing', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    fill();

    await act(async () => {
      fireEvent.click(payButton());
    });

    expect(await screen.findByRole('alert')).toHaveTextContent('You’re offline');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

/*
  "Retry payment securely" is exactly Pay (owner, 2026-11-28): the same checks,
  the same donation and order for the same details — never a second one — then
  Razorpay again. "Change your details" goes back to the form with everything.
*/
describe('after "Your donation was not completed"', () => {
  /** The create answers with the order; the status check says it is still open. */
  function serverWithOpenOrder() {
    fetchMock.mockImplementation(async (url) =>
      url === `/api/bff/donations/${HANDOFF.reference}`
        ? json({ success: true, data: { status: 'pending' } })
        : json({ success: true, data: HANDOFF }),
    );
  }

  async function payThenClose() {
    fill();
    await act(async () => {
      fireEvent.click(payButton());
    });
    await screen.findByRole('dialog', { name: 'Your donation was not completed' });
  }
  const retryButton = () =>
    screen.getByRole('button', { name: /Retry payment securely|Checking|Preparing|Waiting/ });

  it('retries on the same donation and order, opening Razorpay again', async () => {
    serverWithOpenOrder();
    razorpay.open.mockResolvedValueOnce({ kind: 'dismissed' });
    razorpay.open.mockReturnValueOnce(new Promise(() => undefined)); // Checkout left open
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    await payThenClose();

    await act(async () => {
      fireEvent.click(retryButton());
      // A second press while the first is under way does nothing.
      fireEvent.click(retryButton());
    });

    await waitFor(() => expect(razorpay.open).toHaveBeenCalledTimes(2));
    expect(razorpay.open).toHaveBeenLastCalledWith(HANDOFF);
    expect(posts()).toHaveLength(1);
    // Razorpay has the screen again.
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('comes back to the screen when Razorpay is closed again', async () => {
    serverWithOpenOrder();
    razorpay.open.mockResolvedValueOnce({ kind: 'dismissed' });
    razorpay.open.mockResolvedValueOnce({
      kind: 'failed',
      reason: 'Your bank declined the payment.',
    });
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    await payThenClose();

    await act(async () => {
      fireEvent.click(retryButton());
    });

    expect(await screen.findByText('Razorpay said: Your bank declined the payment.')).toBeVisible();
    expect(screen.getByRole('dialog', { name: 'Your donation was not completed' })).toBeVisible();
    expect(posts()).toHaveLength(1);
  });

  it('goes back to the form with its message when a retry cannot reach the server', async () => {
    fetchMock.mockImplementation(async (url) => {
      if (url === `/api/bff/donations/${HANDOFF.reference}`) throw new TypeError('offline');
      return json({ success: true, data: HANDOFF });
    });
    razorpay.open.mockResolvedValue({ kind: 'dismissed' });
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    await payThenClose();

    await act(async () => {
      fireEvent.click(retryButton());
    });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('We could not reach our server. Nothing new has been charged.');
    expect(screen.getByRole('dialog', { name: 'Complete your donation' })).toBeInTheDocument();
    expect(screen.queryByText('Your donation was not completed')).toBeNull();
    expect(screen.getByLabelText(/Full name/)).toHaveValue('Asha Verma');
    expect(razorpay.open).toHaveBeenCalledTimes(1);
  });

  it('“Change your details” goes back to the form with every value, the cursor in the first field', async () => {
    serverWithOpenOrder();
    razorpay.open.mockResolvedValue({ kind: 'dismissed' });
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Give anonymously' }));
    await payThenClose();

    fireEvent.click(screen.getByRole('button', { name: 'Change your details' }));

    expect(screen.getByRole('dialog', { name: 'Complete your donation' })).toBeInTheDocument();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText(/Full name/)));
    expect(screen.getByLabelText(/Full name/)).toHaveValue('Asha Verma');
    expect(screen.getByLabelText(/^Email\s*\*?$/)).toHaveValue('asha@example.org');
    expect(screen.getByLabelText(/Mobile number/)).toHaveValue('9876543210');
    expect(screen.getByRole('checkbox', { name: 'Give anonymously' })).toBeChecked();
    // No notice left over: the donor is simply back at the form.
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();

    // Paying from here is still the same donation for the same details.
    await act(async () => {
      fireEvent.click(payButton());
    });
    await waitFor(() => expect(razorpay.open).toHaveBeenCalledTimes(2));
    expect(posts()).toHaveLength(1);
  });

  it('still asks on ✕, and staying keeps the screen', async () => {
    serverWithOpenOrder();
    razorpay.open.mockResolvedValue({ kind: 'dismissed' });
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    await payThenClose();

    const close = screen.getByRole('button', { name: 'Close' });
    fireEvent.click(close);
    fireEvent.click(await screen.findByRole('button', { name: 'Continue donation' }));

    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Your donation was not completed' })).toBeVisible();
    await waitFor(() => expect(document.activeElement).toBe(close));

    fireEvent.keyDown(close, { key: 'Escape' });
    fireEvent.click(await screen.findByRole('button', { name: 'Leave checkout' }));
    expect(onOpenChange.mock.calls).toEqual([[false]]);
  });
});

describe('an earlier attempt in this tab', () => {
  const requestKey = basketKey({
    campaignSlug: SELECTION.campaignSlug,
    items: SELECTION.items,
    customAmount: SELECTION.customAmount,
    donor: { ...DONOR, anonymous: false, message: undefined },
  });

  it('goes to the receipt when it was already paid, instead of taking a second payment', async () => {
    saveAttempt(selectionKey(SELECTION), {
      key: requestKey,
      idempotencyKey: 'key-1',
      handoff: { ...HANDOFF, reference: 'DON-PAID1234' },
    });
    fetchMock.mockImplementation(async () =>
      json({ success: true, data: { status: 'successful' } }),
    );

    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/donation/DON-PAID1234'));
    expect(posts()).toHaveLength(0);
  });

  it('reopens the same order when it is still open, never a second donation', async () => {
    saveAttempt(selectionKey(SELECTION), {
      key: requestKey,
      idempotencyKey: 'key-1',
      handoff: HANDOFF,
    });
    fetchMock.mockImplementation(async () => json({ success: true, data: { status: 'pending' } }));
    razorpay.open.mockResolvedValue({ kind: 'dismissed' });
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    fill();

    await act(async () => {
      fireEvent.click(payButton());
    });

    await waitFor(() => expect(razorpay.open).toHaveBeenCalledWith(HANDOFF));
    expect(posts()).toHaveLength(0);
  });
});

/*
  "I want to claim 80G tax relief" (owner, 2026-11-27): offered only while the
  foundation can accept a claim, asks for PAN and address only once turned on,
  sends them beside the donor's details, and never keeps them in this tab.
*/
describe('claiming 80G', () => {
  const claimSwitch = () => screen.queryByRole('checkbox', { name: /claim 80G tax relief/i });

  function fillClaim(values: Partial<Record<string, string>> = {}) {
    const claim = {
      PAN: 'pqrst7391k',
      Address: '7 Station Road',
      'City or town': 'Motihari',
      State: 'Bihar',
      'PIN code': '845401',
      ...values,
    };
    for (const [label, value] of Object.entries(claim)) {
      // The whole label, then its required mark.
      const field = screen.getByLabelText(new RegExp(`^${label}\\s*\\*?$`));
      fireEvent.change(field, { target: { value } });
    }
  }

  it('is not offered unless the foundation can accept a claim', () => {
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    expect(claimSwitch()).toBeNull();
    expect(screen.queryByLabelText(/^PAN/)).toBeNull();
  });

  it('asks for a PAN and address only once the donor turns it on', () => {
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} offers80G />);
    expect(claimSwitch()).not.toBeChecked();
    expect(screen.queryByLabelText(/^PAN/)).toBeNull();

    fireEvent.click(claimSwitch()!);
    expect(screen.getByLabelText(/^PAN/)).toBeRequired();
    expect(screen.getByLabelText(/^PIN code/)).toBeRequired();
    expect(screen.getByLabelText(/^State/)).toBeRequired();
    expect(screen.getByLabelText(/^Address\s*\*?$/)).toBeRequired();
    // One address line only (owner, 2026-11-27).
    expect(screen.queryByLabelText(/Address line 2/)).toBeNull();
  });

  it('sends nothing while the PAN or address is wrong, and focuses the first mistake', () => {
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} offers80G />);
    fill();
    fireEvent.click(claimSwitch()!);
    fillClaim({ PAN: 'ABCDE12345' });

    fireEvent.click(payButton());

    expect(document.activeElement).toBe(screen.getByLabelText(/^PAN/));
    expect(screen.getByLabelText(/^PAN/)).toHaveAttribute('aria-invalid', 'true');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends the claim beside the donor’s details, and keeps it out of this tab’s storage', async () => {
    fetchMock.mockImplementation(async () => json({ success: true, data: HANDOFF }));
    razorpay.open.mockReturnValue(new Promise(() => undefined));
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} offers80G />);
    fill();
    fireEvent.click(claimSwitch()!);
    fillClaim();

    await act(async () => {
      fireEvent.click(payButton());
    });
    await waitFor(() => expect(posts()).toHaveLength(1));

    const sent = JSON.parse(String(posts()[0]![1]!.body)) as Record<string, unknown>;
    expect(sent.taxClaim).toEqual({
      pan: 'PQRST7391K',
      addressLine1: '7 Station Road',
      city: 'Motihari',
      state: 'Bihar',
      postalCode: '845401',
    });
    expect(JSON.stringify(sent.donor)).not.toMatch(/PQRST|Station/);

    const stored = JSON.stringify({ ...window.sessionStorage });
    expect(stored).not.toMatch(/PQRST|7391|Station Road|Motihari|845401/);
  });

  it('sends no claim when the box is left unticked', async () => {
    fetchMock.mockImplementation(async () => json({ success: true, data: HANDOFF }));
    razorpay.open.mockReturnValue(new Promise(() => undefined));
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} offers80G />);
    fill();

    await act(async () => {
      fireEvent.click(payButton());
    });
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(JSON.parse(String(posts()[0]![1]!.body))).not.toHaveProperty('taxClaim');
  });

  it('shows a refused PAN under its field, keeping what was typed', async () => {
    fetchMock.mockImplementation(async () =>
      json(
        {
          success: false,
          error: {
            code: 'VALIDATION_FAILED',
            message: 'The submitted data is not valid.',
            details: [
              {
                field: 'taxClaim.pan',
                code: 'invalid',
                message: 'Enter a valid PAN, for example ABCDE1234F',
              },
            ],
          },
        },
        422,
      ),
    );
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} offers80G />);
    fill();
    fireEvent.click(claimSwitch()!);
    fillClaim();

    await act(async () => {
      fireEvent.click(payButton());
    });

    await waitFor(() =>
      expect(screen.getByLabelText(/^PAN/)).toHaveAttribute('aria-invalid', 'true'),
    );
    expect(screen.getByText('Enter a valid PAN, for example ABCDE1234F')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/Check your PAN and address/);
    expect(screen.getByLabelText(/^PAN/)).toHaveValue('pqrst7391k');
  });
});

/*
  The checkout dialog (owner, 2026-11-27; AGENTS.md §11 item 30): named for the
  campaign, closable except while a donation is being started, and out of
  Razorpay's way while its window is open — back on a cancel with everything
  the donor typed, the PAN included, and still nothing in the tab's storage.
*/
describe('the checkout dialog', () => {
  it('opens named and described, with the cursor in the first field', async () => {
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    const dialog = screen.getByRole('dialog', { name: 'Complete your donation' });
    expect(dialog).toHaveAccessibleDescription(
      'A one-time donation of ₹1,400 to School kits: 1 item and ₹500 of your choice.',
    );
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText(/Full name/)));
  });

  it('closes on Change and on ✕ (after asking), keeping nothing from being sent', async () => {
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    // The compact summary's and the side panel's (CSS shows one of them).
    fireEvent.click(screen.getAllByRole('button', { name: 'Change' })[0]!);
    expect(onOpenChange.mock.calls).toEqual([[false]]);
    // The ✕ asks first (owner, 2026-11-28); leaving then closes.
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onOpenChange.mock.calls).toEqual([[false]]);
    fireEvent.click(await screen.findByRole('button', { name: 'Leave checkout' }));
    expect(onOpenChange.mock.calls).toEqual([[false], [false]]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('cannot be closed while the donation is being started', async () => {
    fetchMock.mockImplementation(() => new Promise<Response>(() => undefined));
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    fill();

    await act(async () => {
      fireEvent.click(payButton());
    });
    await waitFor(() => expect(posts()).toHaveLength(1));

    for (const change of screen.getAllByRole('button', { name: 'Change' })) {
      expect(change).toBeDisabled();
    }
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    // Not even the question: there is nothing to leave while it is starting.
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close' })).toBeDisabled();
  });

  it('steps aside for Razorpay and comes back on a cancel with every value, the PAN included', async () => {
    // Back through "Your donation was not completed" and "Change your details"
    // (owner, 2026-11-28).
    let dismiss: (outcome: CheckoutOutcome) => void = () => undefined;
    fetchMock.mockImplementation(async () => json({ success: true, data: HANDOFF }));
    razorpay.open.mockReturnValue(new Promise((resolve) => (dismiss = resolve)));
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} offers80G />);
    fill();
    fireEvent.click(screen.getByRole('checkbox', { name: /claim 80G tax relief/i }));
    for (const [label, value] of [
      [/^PAN/, 'pqrst7391k'],
      [/^Address\s*\*?$/, '7 Station Road'],
      [/^City or town/, 'Motihari'],
      [/^State/, 'Bihar'],
      [/^PIN code/, '845401'],
    ] as const) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    }

    await act(async () => {
      fireEvent.click(payButton());
    });
    await waitFor(() => expect(razorpay.open).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('dialog')).toBeNull();

    await act(async () => {
      dismiss({ kind: 'dismissed' });
    });

    expect(
      await screen.findByRole('dialog', { name: 'Your donation was not completed' }),
    ).toBeVisible();
    // Back from Razorpay, the heading has the focus, so it is read first.
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole('heading', { name: 'Your donation was not completed' }),
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Change your details' }));

    expect(screen.getByRole('dialog', { name: 'Complete your donation' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Full name/)).toHaveValue('Asha Verma');
    expect(screen.getByLabelText(/^Email\s*\*?$/)).toHaveValue('asha@example.org');
    expect(screen.getByLabelText(/Mobile number/)).toHaveValue('9876543210');
    expect(screen.getByRole('checkbox', { name: /claim 80G tax relief/i })).toBeChecked();
    expect(screen.getByLabelText(/^PAN/)).toHaveValue('pqrst7391k');
    expect(screen.getByLabelText(/^Address\s*\*?$/)).toHaveValue('7 Station Road');
    expect(screen.getByLabelText(/^City or town/)).toHaveValue('Motihari');
    expect(screen.getByLabelText(/^State/)).toHaveValue('Bihar');
    expect(screen.getByLabelText(/^PIN code/)).toHaveValue('845401');
    expect(JSON.stringify({ ...window.sessionStorage })).not.toMatch(/PQRST|pqrst|845401/);
  });

  it('retries with the PAN still in memory: the same claim, the same donation', async () => {
    fetchMock.mockImplementation(async (url) =>
      url === `/api/bff/donations/${HANDOFF.reference}`
        ? json({ success: true, data: { status: 'pending' } })
        : json({ success: true, data: HANDOFF }),
    );
    razorpay.open.mockResolvedValueOnce({ kind: 'dismissed' });
    razorpay.open.mockReturnValueOnce(new Promise(() => undefined));
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} offers80G />);
    fill();
    fireEvent.click(screen.getByRole('checkbox', { name: /claim 80G tax relief/i }));
    for (const [label, value] of [
      [/^PAN/, 'pqrst7391k'],
      [/^Address\s*\*?$/, '7 Station Road'],
      [/^City or town/, 'Motihari'],
      [/^State/, 'Bihar'],
      [/^PIN code/, '845401'],
    ] as const) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    }
    await act(async () => {
      fireEvent.click(payButton());
    });
    await screen.findByRole('dialog', { name: 'Your donation was not completed' });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Retry payment securely/ }));
    });

    await waitFor(() => expect(razorpay.open).toHaveBeenCalledTimes(2));
    // Had the PAN been lost, the retry would be refused by the form or be a
    // different request (a second donation); it is neither.
    expect(posts()).toHaveLength(1);
    expect(JSON.stringify({ ...window.sessionStorage })).not.toMatch(/PQRST|pqrst|845401/);
  });
});

/*
  The terms (owner, 2026-11-27): the terms of use and the privacy policy open
  in a new tab, so the dialog stays. (The newsletter box was removed the same
  day, on the owner's request.)
*/
describe('choices and terms', () => {
  // A single row, ticked or not (owner, 2026-12-02: "the text of mine checkbox
  // should same in single row and minimal"); the line explaining it was removed.
  it('keeps "Give anonymously" to one row, with nothing under it when chosen', () => {
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    const anonymous = screen.getByRole('checkbox', { name: 'Give anonymously' });
    fireEvent.click(anonymous);
    expect(anonymous).toBeChecked();
    expect(anonymous).not.toHaveAccessibleDescription();
    expect(screen.queryByText(/won’t appear publicly/)).toBeNull();
  });

  it('offers no newsletter sign-up (removed on the owner’s request)', () => {
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    expect(screen.getAllByRole('checkbox').map((box) => box.getAttribute('id'))).toEqual([
      'anonymous',
    ]);
  });

  it('links the terms of use and the privacy policy, in a new tab', () => {
    render(<DonationCheckout open onOpenChange={onOpenChange} selection={SELECTION} />);
    expect(screen.getByRole('link', { name: /Terms of use/ })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: /Privacy policy/ })).toHaveAttribute(
      'href',
      '/privacy-policy',
    );
    expect(screen.getByRole('link', { name: /Terms of use/ })).toHaveAttribute('target', '_blank');
  });
});
