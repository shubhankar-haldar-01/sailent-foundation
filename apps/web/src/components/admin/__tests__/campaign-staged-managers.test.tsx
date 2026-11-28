import * as React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { CatalogueProduct } from '@/components/products/types';

import { StagedProductsManager, type StagedCampaignProduct } from '../campaign-staged-managers';

/*
  "Offer another product" on the NEW-campaign form, several at once (owner,
  2026-11-28: "both new and edit"). The same picker as the edit page: tick
  products, one row each, one button. Here nothing is sent yet: the button
  stages the rows for the campaign's creation, checked as the edit page checks
  them, all or none.
*/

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

/** The staged list as the new-campaign form holds it, inside that form. */
function NewCampaignForm({
  onStaged,
  onSubmit,
}: {
  onStaged: (products: StagedCampaignProduct[]) => void;
  onSubmit: () => void;
}) {
  const [staged, setStaged] = React.useState<StagedCampaignProduct[]>([]);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <StagedProductsManager
        catalogue={CATALOGUE}
        products={staged}
        onChange={(next) => {
          setStaged(next);
          onStaged(next);
        }}
      />
    </form>
  );
}

function renderForm() {
  const onStaged = vi.fn();
  const onSubmit = vi.fn();
  render(<NewCampaignForm onStaged={onStaged} onSubmit={onSubmit} />);
  fireEvent.click(screen.getByText('Offer another product'));
  return { onStaged, onSubmit };
}

const option = (name: string) => screen.getByRole('checkbox', { name: new RegExp(`^${name}`) });
const rowsList = () => screen.getByRole('list', { name: /^Adding \d+ products?$/ });
const row = (name: string) =>
  within(rowsList())
    .getAllByRole('listitem')
    .find((item) => within(item).queryByText(name, { selector: 'p' }))!;
const target = (name: string) => within(row(name)).getByLabelText(/Target quantity/);

describe('StagedProductsManager: several products at once', () => {
  it('stages every ticked product with one button', () => {
    const { onStaged } = renderForm();
    fireEvent.click(option('School kit'));
    fireEvent.click(option('Relief kit'));
    expect(within(row('Relief kit')).getByLabelText(/price/)).toHaveValue(1500);

    fireEvent.change(target('School kit'), { target: { value: '100' } });
    fireEvent.change(within(row('Relief kit')).getByLabelText(/price/), {
      target: { value: '1250' },
    });
    fireEvent.change(target('Relief kit'), { target: { value: '40' } });
    fireEvent.click(within(row('Relief kit')).getByRole('checkbox', { name: /Most needed/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Add 2 products' }));

    expect(onStaged).toHaveBeenCalledTimes(1);
    const staged = onStaged.mock.calls[0]![0] as StagedCampaignProduct[];
    expect(
      staged.map(({ productId, pricePaise, priceRupees, targetQuantity, isMostNeeded }) => ({
        productId,
        pricePaise,
        priceRupees,
        targetQuantity,
        isMostNeeded,
      })),
    ).toEqual([
      {
        productId: 'school-kit',
        pricePaise: 90_000,
        priceRupees: 900,
        targetQuantity: 100,
        isMostNeeded: false,
      },
      {
        productId: 'relief-kit',
        pricePaise: 125_000,
        priceRupees: 1250,
        targetQuantity: 40,
        isMostNeeded: true,
      },
    ]);

    // The rows are gone, and the staged products are no longer offered.
    expect(screen.queryByRole('list', { name: /^Adding/ })).toBeNull();
    expect(screen.queryByRole('checkbox', { name: /^School kit/ })).toBeNull();
    expect(screen.queryByRole('checkbox', { name: /^Relief kit/ })).toBeNull();
    expect(option('Blanket')).toHaveAttribute('aria-checked', 'false');
  });

  it('stages none when one row has a problem, says which, and keeps what was typed', () => {
    const { onStaged } = renderForm();
    fireEvent.click(option('School kit'));
    fireEvent.click(option('Relief kit'));
    fireEvent.change(target('School kit'), { target: { value: '100' } });
    fireEvent.change(within(row('Relief kit')).getByLabelText(/price/), {
      target: { value: '0' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Add 2 products' }));

    expect(onStaged).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Nothing was added. Check the highlighted product.',
    );
    const relief = row('Relief kit');
    expect(
      within(relief).getByText('Enter a price above ₹0 for “Relief kit”.'),
    ).toBeInTheDocument();
    expect(
      within(relief).getByText('Enter a target quantity for “Relief kit”.'),
    ).toBeInTheDocument();
    expect(within(row('School kit')).queryByText(/Enter a/)).toBeNull();

    expect(target('School kit')).toHaveValue(100);
    expect(within(relief).getByLabelText(/price/)).toHaveValue(0);
    expect(option('Relief kit')).toHaveAttribute('aria-checked', 'true');

    // Taking the refused row off clears the line under the rows.
    fireEvent.click(screen.getByRole('button', { name: 'Remove “Relief kit” from this list' }));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('refuses a target that is not a positive whole number', () => {
    const { onStaged } = renderForm();
    fireEvent.click(option('Blanket'));
    fireEvent.change(target('Blanket'), { target: { value: '2.5' } });

    fireEvent.click(screen.getByRole('button', { name: 'Add 1 product' }));

    expect(onStaged).not.toHaveBeenCalled();
    expect(
      within(row('Blanket')).getByText(
        'The target quantity for “Blanket” must be a positive whole number.',
      ),
    ).toBeInTheDocument();
  });

  it('stages on Enter in a row instead of submitting the new-campaign form', () => {
    const { onStaged, onSubmit } = renderForm();
    fireEvent.click(option('Blanket'));
    fireEvent.change(target('Blanket'), { target: { value: '25' } });

    fireEvent.keyDown(target('Blanket'), { key: 'Enter' });

    expect(onStaged).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('gives the rows no form names, so the campaign’s own submission does not carry them', () => {
    renderForm();
    fireEvent.click(option('Blanket'));

    for (const input of within(rowsList()).getAllByRole('spinbutton')) {
      expect(input).not.toHaveAttribute('name');
    }
    expect(
      within(row('Blanket')).getByRole('checkbox', { name: /Most needed/ }),
    ).not.toHaveAttribute('name');
  });
});
