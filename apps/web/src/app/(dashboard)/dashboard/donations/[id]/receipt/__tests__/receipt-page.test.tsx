import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { DonorReceipt } from '@/lib/donor/api';

/**
 * The donor's receipt page, rendered from the receipt as the API returns it.
 *
 * Found 2026-11-23: every item line was blank. The API returns the receipt's
 * stored lines unchanged (`itemName`), and the page read `name`. This pins the
 * page to the stored shape, with a real snapshot's keys.
 */

const receipt: DonorReceipt = {
  receiptNumber: 'SFL-2026-003378',
  financialYear: 2026,
  donorName: 'Asha Rao',
  donorEmail: null,
  campaignTitle: 'School kits for Bastar',
  programTitle: null,
  amount: 190000,
  // Exactly the keys `receipts.line_items` holds.
  lineItems: [
    {
      itemName: 'School kit',
      itemType: 'product',
      quantity: 2,
      unitPrice: 45000,
      totalPrice: 90000,
    },
    {
      itemName: 'Additional donation',
      itemType: 'custom',
      quantity: 1,
      unitPrice: 100000,
      totalPrice: 100000,
    },
  ],
  paymentReference: 'pay_test',
  eightyGEligible: null,
  registrationNumber: 'REG/2019/42',
  issuedAt: '2026-11-19T14:19:41.000Z',
  donationReference: 'DON-932EGDWR',
  // The 0038 snapshot (owner, 2026-11-23).
  organisation: {
    name: 'Sailent Foundation Trust',
    addressLine: '12 Gandhi Road, Motihari 845401, Bihar',
    email: 'help@example.org',
    phone: '+91 88514 40681',
    pan: 'AAATS1234F',
    section80G: 'AAATS1234FF20214',
    section80GValidFromAY: '2022-23',
    section80GValidUntilAY: '2026-27',
    section12A: 'AAATS1234FE20214',
  },
  donorAddress: '14 Lake Road, Pune 411001, Maharashtra',
  donorPanMasked: 'ABCDE••••F',
  paymentMode: 'UPI',
};

vi.mock('@/lib/donor/api', () => ({
  DonorApiError: class extends Error {},
  donorFetch: vi.fn(async () => receipt),
}));
vi.mock('next/navigation', () => ({ notFound: vi.fn() }));
vi.mock('@/components/donations/download-receipt-button', () => ({
  DownloadReceiptButton: ({
    donationId,
    reference,
  }: {
    donationId?: string;
    reference?: string;
  }) => (
    <button type="button" data-donation-id={donationId} data-reference={reference}>
      Download receipt (PDF)
    </button>
  ),
}));

const { default: ReceiptPage } = await import('../page');
const { donorFetch } = await import('@/lib/donor/api');

describe('the donor receipt page', () => {
  it('names every item, with its quantity and amount', async () => {
    render(await ReceiptPage({ params: Promise.resolve({ id: 'donation-1' }) }));

    const items = screen.getByRole('heading', { name: 'Items' }).nextElementSibling as HTMLElement;
    const [kit, custom] = within(items).getAllByRole('listitem');

    expect(kit).toHaveTextContent('School kit');
    expect(kit).toHaveTextContent('× 2');
    expect(kit).toHaveTextContent('₹900');
    expect(custom).toHaveTextContent('Additional donation');
    expect(custom).toHaveTextContent('₹1,000');
  });

  it('offers the receipt PDF for this donation, not a print of the page', async () => {
    render(await ReceiptPage({ params: Promise.resolve({ id: 'donation-1' }) }));

    // The donor's OWN copy (by donation id), not the public one (by reference).
    const download = screen.getByRole('button', { name: 'Download receipt (PDF)' });
    expect(download).toHaveAttribute('data-donation-id', 'donation-1');
    expect(download).not.toHaveAttribute('data-reference');
    expect(screen.queryByRole('button', { name: /print/i })).toBeNull();
  });

  it('shows what the receipt PDF shows, from the receipt as issued (owner, 2026-11-23)', async () => {
    render(await ReceiptPage({ params: Promise.resolve({ id: 'donation-1' }) }));

    // The organisation from the receipt, not a name typed into the page.
    expect(screen.getByText('Sailent Foundation Trust')).toBeVisible();
    expect(screen.getByText('12 Gandhi Road, Motihari 845401, Bihar')).toBeVisible();
    for (const value of ['AAATS1234F', 'AAATS1234FF20214', 'AAATS1234FE20214', 'REG/2019/42']) {
      expect(screen.getByText(value)).toBeVisible();
    }
    expect(screen.getByText('Valid AY 2022-23 to AY 2026-27')).toBeVisible();
    expect(screen.getByText('Rupees One Thousand Nine Hundred Only')).toBeVisible();

    const details = (label: string) => screen.getByText(label).nextElementSibling;
    expect(details('Payment method')).toHaveTextContent('UPI');
    expect(details('PAN')).toHaveTextContent('ABCDE••••F');
    expect(details('Address')).toHaveTextContent('14 Lake Road, Pune 411001, Maharashtra');

    expect(screen.getByText(/computer-generated receipt/i)).toBeVisible();
    expect(screen.getByRole('link', { name: /add or correct it there/i })).toHaveAttribute(
      'href',
      '/dashboard/profile',
    );
    expect(screen.queryByText(/we need your PAN/i)).toBeNull();
  });

  it('shows an older receipt with what it has', async () => {
    vi.mocked(donorFetch).mockResolvedValueOnce({
      ...receipt,
      registrationNumber: null,
      organisation: {
        name: 'Sailent Foundation',
        addressLine: null,
        email: null,
        phone: null,
        pan: null,
        section80G: null,
        section80GValidFromAY: null,
        section80GValidUntilAY: null,
        section12A: null,
      },
      donorAddress: null,
      donorPanMasked: null,
      paymentMode: null,
    });
    render(await ReceiptPage({ params: Promise.resolve({ id: 'donation-1' }) }));

    expect(screen.getByText('Sailent Foundation')).toBeVisible();
    expect(screen.queryByText('Organisation PAN')).toBeNull();
    expect(screen.queryByText('PAN')).toBeNull();
    expect(screen.queryByText('Address')).toBeNull();
    expect(screen.getByText('Payment method').nextElementSibling).toHaveTextContent(
      'Online · Razorpay',
    );
  });
});
