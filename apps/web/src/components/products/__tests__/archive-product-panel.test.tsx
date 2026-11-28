import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * "Delete this product" on the admin product page (owner, 2026-11-23: "it
 * should be direct delete, there should be no reason needed").
 *
 * Pins the direct path: no reason field, Delete opens the confirmation dialog,
 * and confirming sends the archive with the product's id and nothing else.
 */

const setProductStatus = vi.fn(async (_prev: unknown, _form: FormData) => ({ ok: true }));

vi.mock('@/lib/admin/actions', () => ({
  setProductStatus: (prev: unknown, form: FormData) => setProductStatus(prev, form),
}));

const { ArchiveProductPanel } = await import('../archive-product-panel');

afterEach(() => {
  setProductStatus.mockClear();
});

describe('ArchiveProductPanel', () => {
  it('asks for no reason before deleting', () => {
    render(
      <ArchiveProductPanel
        productId="product-1"
        productName="School kit"
        status="active"
        blockingCampaigns={[]}
      />,
    );

    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByText(/why is this being deleted/i)).toBeNull();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeEnabled();
  });

  it('deletes after the confirmation dialog, sending only the id and the archived status', async () => {
    render(
      <ArchiveProductPanel
        productId="product-1"
        productName="School kit"
        status="active"
        blockingCampaigns={[]}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(setProductStatus).not.toHaveBeenCalled();

    const dialog = await screen.findByRole('alertdialog');
    expect(within(dialog).getByText('Delete “School kit”?')).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: 'Delete product' }));
    });

    await waitFor(() => expect(setProductStatus).toHaveBeenCalledTimes(1));
    const form = setProductStatus.mock.calls[0]![1];
    expect(form.get('id')).toBe('product-1');
    expect(form.get('status')).toBe('archived');
    expect(form.has('reason')).toBe(false);
  });

  it('still refuses while live campaigns offer it, naming them, with no Delete button', () => {
    render(
      <ArchiveProductPanel
        productId="product-1"
        productName="School kit"
        status="active"
        blockingCampaigns={['Winter appeal']}
      />,
    );

    expect(screen.getByText(/Winter appeal/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
  });
});
