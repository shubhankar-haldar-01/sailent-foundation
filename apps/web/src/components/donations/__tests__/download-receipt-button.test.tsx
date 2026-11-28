import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DownloadReceiptButton } from '../download-receipt-button';

/**
 * "Download receipt (PDF)" — on the donation's success page and, since
 * 2026-11-23, on the donor's receipt page in place of "Print or save as PDF".
 *
 * Pins what it fetches (the receipt PDF for THIS donation, through the BFF)
 * and what it saves (a named PDF), and that a failure saves nothing.
 */

const fetchMock = vi.fn();
let clicked: HTMLAnchorElement[] = [];

beforeEach(() => {
  clicked = [];
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    clicked.push(this);
  });
  URL.createObjectURL = vi.fn(() => 'blob:receipt');
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function press() {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: /download receipt \(pdf\)/i }));
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe('DownloadReceiptButton', () => {
  it('downloads this donation’s receipt PDF under the receipt number', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(new Blob(['%PDF-1.7'], { type: 'application/pdf' }), { status: 200 }),
    );
    render(<DownloadReceiptButton reference="DON-932EGDWR" receiptNumber="SFL-2026-003378" />);

    await press();

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/bff/donations/DON-932EGDWR/receipt/pdf',
      expect.objectContaining({ cache: 'no-store' }),
    );
    expect(clicked).toHaveLength(1);
    expect(clicked[0]!.download).toBe('Donation-receipt-SFL-2026-003378.pdf');
  });

  it('downloads a signed-in donor’s OWN copy by donation id, through their session', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(new Blob(['%PDF-1.7'], { type: 'application/pdf' }), { status: 200 }),
    );
    render(<DownloadReceiptButton donationId="donation-1" receiptNumber="SFL-2026-003378" />);

    await press();

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/bff/me/donations/donation-1/receipt/pdf',
      expect.objectContaining({ cache: 'no-store' }),
    );
    expect(clicked[0]!.download).toBe('Donation-receipt-SFL-2026-003378.pdf');
  });

  it('saves nothing when the receipt cannot be fetched', async () => {
    fetchMock.mockResolvedValueOnce(new Response('{}', { status: 404 }));
    render(<DownloadReceiptButton reference="DON-932EGDWR" receiptNumber="SFL-2026-003378" />);

    await press();

    expect(clicked).toHaveLength(0);
  });
});
