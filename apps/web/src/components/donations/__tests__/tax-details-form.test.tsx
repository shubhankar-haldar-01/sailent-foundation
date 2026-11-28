import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { saveDonor } from '@/lib/payments/checkout-session';

import { TaxDetailsForm } from '../tax-details-form';

/*
  "Claiming 80G? Add your PAN" after paying (owner, 2026-11-27): the page says
  what state the donation is in, asks for the email the donation was made with
  (filled in when the donor comes straight from paying), checks the details
  before sending, and replaces the form with a confirmation. The server's own
  rules are the API's suite.
*/

const REFERENCE = 'DON-TX7B7Z8D';
const DEADLINE = '2027-05-31T18:29:59.999Z';

const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

function donationAnswer(taxDetails: unknown, status = 'successful') {
  return json({ success: true, data: { status, taxDetails } });
}

/** GET donation, GET receipt, then whatever `post` answers. */
function serve(
  taxDetails: unknown = { recorded: false, canAdd: true, deadline: DEADLINE },
  post: () => Response = () => json({ success: true, data: { recorded: true } }),
) {
  fetchMock.mockImplementation(async (url, init) => {
    if (init?.method === 'POST') return post();
    if (url.endsWith('/receipt')) {
      return json({
        success: true,
        data: { donorName: 'Shubhankar Haldar', receiptNumber: 'SFL-2026-003514' },
      });
    }
    return donationAnswer(taxDetails);
  });
}

const posts = () => fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST');

function fillClaim(values: Partial<Record<string, string>> = {}) {
  const claim = {
    'Email you donated with': 'shubhankar@example.org',
    PAN: 'pqrst7391k',
    Address: '7 Station Road',
    'City or town': 'Motihari',
    State: 'Bihar',
    'PIN code': '845401',
    ...values,
  };
  for (const [label, value] of Object.entries(claim)) {
    fireEvent.change(screen.getByLabelText(new RegExp(`^${label}\\s*\\*?$`)), {
      target: { value },
    });
  }
}

beforeEach(() => {
  window.sessionStorage.clear();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('TaxDetailsForm', () => {
  it('asks for the PAN and address by the deadline, saying whose receipt it is', async () => {
    serve();
    render(<TaxDetailsForm reference={REFERENCE} />);

    await screen.findByRole('button', { name: 'Record my PAN' });
    expect(screen.getByText('31 May 2027')).toBeVisible();
    expect(screen.getByText('Shubhankar Haldar')).toBeVisible();
    expect(screen.getByText('SFL-2026-003514')).toBeVisible();
    expect(screen.getByLabelText(/^PAN/)).toBeRequired();
    expect(fetchMock.mock.calls[0]![0]).toBe(`/api/bff/donations/${REFERENCE}`);
  });

  it('fills in the email when the donor comes straight from paying', async () => {
    saveDonor({
      name: 'S',
      email: 'shubhankar@example.org',
      phone: '9876543210',
      anonymous: false,
    });
    serve();
    render(<TaxDetailsForm reference={REFERENCE} />);

    expect(await screen.findByLabelText(/^Email you donated with/)).toHaveValue(
      'shubhankar@example.org',
    );
  });

  it('checks the details before sending anything, focusing the first mistake', async () => {
    serve();
    render(<TaxDetailsForm reference={REFERENCE} />);
    await screen.findByRole('button', { name: 'Record my PAN' });
    fillClaim({ 'PIN code': '12345' });

    fireEvent.click(screen.getByRole('button', { name: 'Record my PAN' }));

    expect(document.activeElement).toBe(screen.getByLabelText(/^PIN code/));
    expect(posts()).toHaveLength(0);
  });

  it('records it and replaces the form with a confirmation', async () => {
    serve();
    render(<TaxDetailsForm reference={REFERENCE} />);
    await screen.findByRole('button', { name: 'Record my PAN' });
    fillClaim();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Record my PAN' }));
    });

    expect(await screen.findByText(/your PAN is recorded/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Record my PAN' })).toBeNull();
    const [url, init] = posts()[0]!;
    expect(url).toBe(`/api/bff/donations/${REFERENCE}/tax-details`);
    expect(JSON.parse(String(init!.body))).toEqual({
      email: 'shubhankar@example.org',
      claim: {
        pan: 'PQRST7391K',
        addressLine1: '7 Station Road',
        city: 'Motihari',
        state: 'Bihar',
        postalCode: '845401',
      },
    });
  });

  it('shows a refused email under the field and says what to do, keeping what was typed', async () => {
    serve(undefined, () =>
      json(
        {
          success: false,
          error: {
            code: 'VALIDATION_FAILED',
            message: 'Enter the email address you gave when you donated.',
            details: [
              {
                field: 'email',
                code: 'mismatch',
                message: 'That isn’t the email address this donation was made with.',
              },
            ],
          },
        },
        422,
      ),
    );
    render(<TaxDetailsForm reference={REFERENCE} />);
    await screen.findByRole('button', { name: 'Record my PAN' });
    fillClaim();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Record my PAN' }));
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Enter the email address you gave when you donated.',
    );
    expect(screen.getByLabelText(/^Email you donated with/)).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(screen.getByLabelText(/^PAN/)).toHaveValue('pqrst7391k');
  });

  it('reads "already recorded" as recorded, not as an error', async () => {
    serve(undefined, () =>
      json(
        {
          success: false,
          error: {
            code: 'CONFLICT',
            message: 'A PAN is already recorded for this donation.',
            details: [{ field: 'taxDetails', code: 'already_recorded' }],
          },
        },
        409,
      ),
    );
    render(<TaxDetailsForm reference={REFERENCE} />);
    await screen.findByRole('button', { name: 'Record my PAN' });
    fillClaim();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Record my PAN' }));
    });

    expect(await screen.findByText(/Your PAN is recorded for this donation/)).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it.each([
    ['recorded', { recorded: true, canAdd: false, deadline: DEADLINE }, /PAN is recorded/],
    [
      'past the deadline',
      { recorded: false, canAdd: false, deadline: '2025-05-31T18:29:59.999Z' },
      /deadline .*31 May 2025.* has passed/,
    ],
    [
      'not offered',
      { recorded: false, canAdd: false, deadline: DEADLINE },
      /can’t be added to this donation here/,
    ],
    ['not paid', null, /once this donation has been paid/],
  ])('shows no form when the donation is %s', async (_label, taxDetails, message) => {
    serve(taxDetails);
    render(<TaxDetailsForm reference={REFERENCE} />);

    expect(await screen.findByText(message)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Record my PAN' })).toBeNull();
  });

  it('says when the reference is unknown', async () => {
    fetchMock.mockResolvedValue(json({ success: false }, 404));
    render(<TaxDetailsForm reference={REFERENCE} />);

    expect(await screen.findByText(/couldn’t find a donation/)).toBeVisible();
  });
});
