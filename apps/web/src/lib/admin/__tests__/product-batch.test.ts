import { describe, expect, it } from 'vitest';

import {
  addProductsLabel,
  addingProductsLabel,
  checkProductRow,
  nothingAddedMessage,
  rowErrorsByProduct,
  rupeesToPaise,
} from '../product-batch';

/*
  The rules both "Offer another product" pickers share when several products
  are added at once (owner, 2026-11-28).
*/

describe('labels', () => {
  it('counts in the singular and the plural', () => {
    expect(addProductsLabel(1)).toBe('Add 1 product');
    expect(addProductsLabel(3)).toBe('Add 3 products');
    expect(addingProductsLabel(1)).toBe('Adding 1 product');
    expect(addingProductsLabel(2)).toBe('Adding 2 products');
    expect(nothingAddedMessage(1)).toBe('Nothing was added. Check the highlighted product.');
    expect(nothingAddedMessage(2)).toBe('Nothing was added. Check the 2 highlighted products.');
  });
});

describe('rupeesToPaise', () => {
  it('reads rupees as typed, commas allowed, rounding to whole paise', () => {
    expect(rupeesToPaise('1500')).toBe(150_000);
    expect(rupeesToPaise(' 1,250 ')).toBe(125_000);
    expect(rupeesToPaise('99.99')).toBe(9_999);
    expect(rupeesToPaise('')).toBeUndefined();
    expect(rupeesToPaise('abc')).toBeUndefined();
    expect(rupeesToPaise(null)).toBeUndefined();
  });
});

describe('checkProductRow', () => {
  it('accepts a price above ₹0 and a positive whole target', () => {
    expect(checkProductRow('School kit', '900', '100')).toEqual({});
  });

  it.each([
    ['empty', ''],
    ['zero', '0'],
    ['negative', '-5'],
    ['rounding to no paise', '0.001'],
    ['not a number', 'ten'],
  ])('refuses a price that is %s, naming the product', (_label, price) => {
    expect(checkProductRow('School kit', price, '10').price).toBe(
      'Enter a price above ₹0 for “School kit”.',
    );
  });

  it('asks for a missing target, naming the product', () => {
    expect(checkProductRow('School kit', '900', '  ').targetQuantity).toBe(
      'Enter a target quantity for “School kit”.',
    );
  });

  it.each(['0', '-1', '2.5', 'many'])('refuses a target of %s', (target) => {
    expect(checkProductRow('School kit', '900', target).targetQuantity).toBe(
      'The target quantity for “School kit” must be a positive whole number.',
    );
  });
});

describe('rowErrorsByProduct', () => {
  it('turns row positions into products, using the order that was sent', () => {
    expect(
      rowErrorsByProduct(
        {
          'items.0.productId': 'Already on this campaign.',
          'items.2.targetQuantity': 'Enter a target quantity.',
          'items.2.price': 'Enter a price.',
        },
        ['a', 'b', 'c'],
      ),
    ).toEqual({
      a: { productId: 'Already on this campaign.' },
      c: { targetQuantity: 'Enter a target quantity.', price: 'Enter a price.' },
    });
  });

  it('leaves what is not about one known row to the banner', () => {
    expect(
      rowErrorsByProduct(
        {
          items: 'Choose at least one product',
          'items.5.price': 'No such row.',
          'items.0.maxPerDonation': 'Not a field on the row.',
          title: 'Something else.',
        },
        ['a'],
      ),
    ).toEqual({});
    expect(rowErrorsByProduct(undefined, ['a'])).toEqual({});
  });
});
