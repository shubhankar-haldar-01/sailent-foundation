/**
 * Several catalogue products offered on a campaign at once (owner, 2026-11-28:
 * "add the multiple select in add product in campaign").
 *
 * The rules the two pickers share: the edit page's, which sends the list to
 * the API in one request, and the new-campaign form's, which stages it until
 * the campaign exists. Plain functions, so the server action and the client
 * component check a row the same way.
 *
 * Each row is checked as the single add checks one product: a price above ₹0
 * and a target that is a positive whole number. The messages name the product,
 * because the form's banner lists every row's problem together, and
 * "Target quantity is required." three times tells nobody which three.
 */

/** The fields of one row that a refusal can point at. */
export type ProductRowField = 'productId' | 'price' | 'targetQuantity';

export type ProductRowErrors = Partial<Record<ProductRowField, string>>;

const FIELDS: readonly string[] = ['productId', 'price', 'targetQuantity'];

/** "Add 1 product", "Add 3 products": the one button's label. */
export function addProductsLabel(count: number): string {
  return `Add ${count} ${count === 1 ? 'product' : 'products'}`;
}

/** "Adding 1 product", "Adding 3 products": the heading over the rows. */
export function addingProductsLabel(count: number): string {
  return `Adding ${count} ${count === 1 ? 'product' : 'products'}`;
}

/** The banner's first line when rows are refused before anything is sent. */
export function nothingAddedMessage(rowsWithProblems: number): string {
  return rowsWithProblems === 1
    ? 'Nothing was added. Check the highlighted product.'
    : `Nothing was added. Check the ${rowsWithProblems} highlighted products.`;
}

/**
 * Rupees as typed, to paise (decision A2), or undefined when it is not a
 * number. Commas are allowed ("1,500"); rounded, not truncated, here and only
 * here.
 */
export function rupeesToPaise(raw: string | null | undefined): number | undefined {
  const trimmed = (raw ?? '').trim();
  if (trimmed === '') return undefined;
  const rupees = Number(trimmed.replace(/,/g, ''));
  if (!Number.isFinite(rupees)) return undefined;
  return Math.round(rupees * 100);
}

/** One row's problems, if any, named for its product. */
export function checkProductRow(
  name: string,
  price: string | null | undefined,
  targetQuantity: string | null | undefined,
): ProductRowErrors {
  const errors: ProductRowErrors = {};

  const paise = rupeesToPaise(price);
  if (paise === undefined || paise <= 0) {
    errors.price = `Enter a price above ₹0 for “${name}”.`;
  }

  const target = (targetQuantity ?? '').trim();
  if (target === '') {
    errors.targetQuantity = `Enter a target quantity for “${name}”.`;
  } else {
    const value = Number(target);
    if (!Number.isInteger(value) || value <= 0) {
      errors.targetQuantity = `The target quantity for “${name}” must be a positive whole number.`;
    }
  }

  return errors;
}

/**
 * A refusal's field errors (`items.<n>.<field>`, as the action and the API
 * name them) turned into errors per PRODUCT, using the order the rows were
 * sent in.
 *
 * Keyed by product rather than by position so that removing a row after a
 * refusal cannot move the other rows' messages onto the wrong product.
 * Anything not about one row (`items` itself, say) is left to the banner.
 */
export function rowErrorsByProduct(
  fieldErrors: Record<string, string> | undefined,
  sentProductIds: readonly string[],
): Record<string, ProductRowErrors> {
  const byProduct: Record<string, ProductRowErrors> = {};
  for (const [key, message] of Object.entries(fieldErrors ?? {})) {
    const match = /^items\.(\d+)\.(\w+)$/.exec(key);
    if (!match) continue;
    const productId = sentProductIds[Number(match[1])];
    const field = match[2]!;
    if (!productId || !FIELDS.includes(field)) continue;
    byProduct[productId] = { ...byProduct[productId], [field]: message };
  }
  return byProduct;
}
