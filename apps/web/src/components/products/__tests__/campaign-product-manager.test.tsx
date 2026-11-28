import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Toaster, resetToastsForTests } from '@sailent/ui';

import type { ActionState } from '@/lib/admin/actions';
import { markInteractedForTests } from '@/lib/ui/reveal-result';

import type { CatalogueProduct } from '../types';

/*
  "Offer another product" on a campaign's edit page, several at once (owner,
  2026-11-28: "add the multiple select in add product in campaign", option
  "One row per product"). Tick products; each gets a row with this campaign's
  price (the catalogue's filled in), a target and Most needed; one button adds
  them all. A refusal adds nothing: each row shows its own problem, and what
  was typed stays. A success clears the ticks and the rows, with a toast.
*/

const { addCampaignProducts } = vi.hoisted(() => ({
  addCampaignProducts: vi.fn<(prev: ActionState, form: FormData) => Promise<ActionState>>(),
}));
vi.mock('@/lib/admin/actions', () => ({
  addCampaignProducts,
  removeCampaignProduct: vi.fn(async () => ({})),
  setProductActive: vi.fn(async () => ({})),
  updateCampaignProduct: vi.fn(async () => ({})),
}));

const { CampaignProductManager } = await import('../campaign-product-manager');

function product(id: string, name: string, rupees: number): CatalogueProduct {
  return {
    id,
    name,
    slug: id,
    description: `${name}, for one family.`,
    image: null,
    defaultPrice: rupees * 100,
    unit: 'kit',
    status: 'active',
    campaignCount: 0,
  };
}

const CATALOGUE = [
  product('school-kit', 'School kit', 900),
  product('relief-kit', 'Relief kit', 1500),
  product('blanket', 'Blanket', 400),
];

function renderManager() {
  render(
    <>
      <Toaster />
      <CampaignProductManager campaignId="campaign-1" products={[]} catalogue={CATALOGUE} />
    </>,
  );
  fireEvent.click(screen.getByText('Offer another product'));
}

const option = (name: string) => screen.getByRole('checkbox', { name: new RegExp(`^${name}`) });
const rowsList = () => screen.getByRole('list', { name: /^Adding \d+ products?$/ });
const row = (name: string) =>
  within(rowsList())
    .getAllByRole('listitem')
    .find((item) => within(item).queryByText(name, { selector: 'p' }))!;

beforeEach(() => {
  addCampaignProducts.mockReset();
  resetToastsForTests();
  markInteractedForTests();
});

describe('CampaignProductManager: several products at once', () => {
  it('ticks and unticks products, with a row for each at the catalogue price', () => {
    renderManager();
    expect(screen.queryByRole('list', { name: /^Adding/ })).toBeNull();

    fireEvent.click(option('School kit'));
    fireEvent.click(option('Relief kit'));

    expect(option('School kit')).toHaveAttribute('aria-checked', 'true');
    expect(option('Relief kit')).toHaveAttribute('aria-checked', 'true');
    expect(option('Blanket')).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByText('Adding 2 products')).toBeInTheDocument();

    const school = row('School kit');
    expect(within(school).getByLabelText(/price/)).toHaveValue(900);
    expect(within(school).getByText('The catalogue suggests ₹900.')).toBeInTheDocument();
    expect(within(school).getByLabelText(/Target quantity/)).toHaveValue(null);
    expect(within(school).getByLabelText(/Target quantity/)).toHaveAttribute(
      'placeholder',
      'e.g. 100',
    );
    expect(within(row('Relief kit')).getByLabelText(/price/)).toHaveValue(1500);

    fireEvent.click(option('School kit'));
    expect(option('School kit')).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByText('Adding 1 product')).toBeInTheDocument();
    expect(within(rowsList()).getAllByRole('listitem')).toHaveLength(1);
  });

  it('counts on its one button, and the × takes a row off and unticks it', () => {
    renderManager();
    fireEvent.click(option('School kit'));
    expect(screen.getByRole('button', { name: 'Add 1 product' })).toBeInTheDocument();

    fireEvent.click(option('Relief kit'));
    fireEvent.click(option('Blanket'));
    expect(screen.getByRole('button', { name: 'Add 3 products' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Remove “Relief kit” from this list' }));
    expect(option('Relief kit')).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('button', { name: 'Add 2 products' })).toBeInTheDocument();
  });

  it('sends every row in one action, then clears the ticks and the rows', async () => {
    addCampaignProducts.mockResolvedValue({ ok: true });
    renderManager();
    fireEvent.click(option('School kit'));
    fireEvent.click(option('Relief kit'));

    fireEvent.change(within(row('School kit')).getByLabelText(/Target quantity/), {
      target: { value: '100' },
    });
    fireEvent.change(within(row('Relief kit')).getByLabelText(/price/), {
      target: { value: '1250' },
    });
    fireEvent.change(within(row('Relief kit')).getByLabelText(/Target quantity/), {
      target: { value: '40' },
    });
    fireEvent.click(within(row('Relief kit')).getByRole('checkbox', { name: /Most needed/ }));

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Add 2 products' }));
    });

    expect(addCampaignProducts).toHaveBeenCalledTimes(1);
    const form = addCampaignProducts.mock.calls[0]![1];
    expect(form.get('campaignId')).toBe('campaign-1');
    expect(form.get('items.0.productId')).toBe('school-kit');
    expect(form.get('items.0.price')).toBe('900');
    expect(form.get('items.0.targetQuantity')).toBe('100');
    expect(form.has('items.0.isMostNeeded')).toBe(false);
    expect(form.get('items.1.productId')).toBe('relief-kit');
    expect(form.get('items.1.price')).toBe('1250');
    expect(form.get('items.1.targetQuantity')).toBe('40');
    expect(form.get('items.1.isMostNeeded')).toBe('true');
    expect(form.has('items.2.productId')).toBe(false);

    await waitFor(() => expect(screen.queryByRole('list', { name: /^Adding/ })).toBeNull());
    expect(option('School kit')).toHaveAttribute('aria-checked', 'false');
    expect(option('Relief kit')).toHaveAttribute('aria-checked', 'false');
    expect(await screen.findByText('Products added')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows each refusal under its own row, and keeps everything typed', async () => {
    addCampaignProducts.mockResolvedValue({
      error: '“Winter appeal” already offers “School kit”. Nothing was added.',
      fieldErrors: {
        'items.0.productId':
          '“School kit” is already on this campaign. Remove it from the list to add the others.',
        'items.1.targetQuantity': 'Enter a target quantity for “Relief kit”.',
      },
    });
    renderManager();
    fireEvent.click(option('School kit'));
    fireEvent.click(option('Relief kit'));
    fireEvent.change(within(row('School kit')).getByLabelText(/Target quantity/), {
      target: { value: '100' },
    });
    fireEvent.change(within(row('Relief kit')).getByLabelText(/price/), {
      target: { value: '1250' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Add 2 products' }));
    });

    // The banner, revealed and focused (AGENTS.md §11 item 18).
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Nothing was added.');
    expect(document.activeElement).toBe(alert);

    // Each message under the row it belongs to, and only there.
    const school = row('School kit');
    const relief = row('Relief kit');
    expect(within(school).getByText(/is already on this campaign/)).toBeInTheDocument();
    expect(within(school).queryByText(/Enter a target quantity/)).toBeNull();
    const reliefTarget = within(relief).getByLabelText(/Target quantity/);
    expect(reliefTarget).toHaveAttribute('aria-invalid', 'true');
    expect(within(relief).getByText('Enter a target quantity for “Relief kit”.')).toHaveAttribute(
      'id',
      `${reliefTarget.id}-error`,
    );
    expect(within(relief).queryByText(/already on this campaign/)).toBeNull();

    // Nothing cleared.
    expect(option('School kit')).toHaveAttribute('aria-checked', 'true');
    expect(within(school).getByLabelText(/Target quantity/)).toHaveValue(100);
    expect(within(relief).getByLabelText(/price/)).toHaveValue(1250);
    expect(screen.queryByText('Products added')).toBeNull();
  });

  it('keeps a message on its product when another row is removed after a refusal', async () => {
    addCampaignProducts.mockResolvedValue({
      error: 'Nothing was added. Check the highlighted product.',
      fieldErrors: { 'items.1.targetQuantity': 'Enter a target quantity for “Relief kit”.' },
    });
    renderManager();
    fireEvent.click(option('School kit'));
    fireEvent.click(option('Relief kit'));
    fireEvent.click(option('Blanket'));

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Add 3 products' }));
    });
    await screen.findByRole('alert');

    // Relief kit was row 1. With School kit gone it is row 0, and Blanket row 1.
    fireEvent.click(screen.getByRole('button', { name: 'Remove “School kit” from this list' }));

    expect(
      within(row('Relief kit')).getByText('Enter a target quantity for “Relief kit”.'),
    ).toBeInTheDocument();
    expect(within(row('Blanket')).queryByText(/Enter a target quantity/)).toBeNull();
  });

  it('starts a row afresh when a refused product is unticked and ticked again', async () => {
    addCampaignProducts.mockResolvedValue({
      error: 'Nothing was added. Check the highlighted product.',
      fieldErrors: { 'items.0.targetQuantity': 'Enter a target quantity for “School kit”.' },
    });
    renderManager();
    fireEvent.click(option('School kit'));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Add 1 product' }));
    });
    expect(within(row('School kit')).getByText(/Enter a target quantity/)).toBeInTheDocument();

    fireEvent.click(option('School kit'));
    fireEvent.click(option('School kit'));

    expect(within(row('School kit')).queryByText(/Enter a target quantity/)).toBeNull();
  });
});
