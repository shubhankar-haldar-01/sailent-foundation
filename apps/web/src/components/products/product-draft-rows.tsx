'use client';

import * as React from 'react';
import { X } from 'lucide-react';

import { Button, Input, formatCurrency } from '@sailent/ui';

import { Field } from '@/components/admin/form-shell';
import { addingProductsLabel, type ProductRowErrors } from '@/lib/admin/product-batch';

import { ProductImage } from './product-image';
import type { CatalogueProduct } from './types';

/**
 * The products ticked in "Offer another product", one compact row each, before
 * they are added (owner, 2026-11-28: "add the multiple select in add product in
 * campaign", option "One row per product", on both the new-campaign form and
 * the edit page).
 *
 * Each row carries what the single add asked for one product: this campaign's
 * price (filled in with the catalogue's), a target quantity, and Most needed.
 * The values are kept in state, not in the inputs, so a refused add leaves
 * every typed value where it was.
 */

/** One ticked product and what has been typed for it. */
export interface ProductDraft {
  product: CatalogueProduct;
  /** Rupees, as typed. Starts as the catalogue's default price. */
  price: string;
  targetQuantity: string;
  isMostNeeded: boolean;
}

function draftOf(product: CatalogueProduct): ProductDraft {
  return {
    product,
    price: String(product.defaultPrice / 100),
    targetQuantity: '',
    isMostNeeded: false,
  };
}

/**
 * The ticked products, in the order they were ticked, and each row's errors
 * from the last attempt, by product.
 *
 * Unticking or removing a product drops its errors with it, so ticking it
 * again starts a clean row rather than showing an old refusal.
 */
export function useProductDrafts() {
  const [drafts, setDrafts] = React.useState<ProductDraft[]>([]);
  const [errors, setErrors] = React.useState<Record<string, ProductRowErrors>>({});

  const dropErrors = React.useCallback((productId: string) => {
    setErrors((current) => {
      if (!(productId in current)) return current;
      const next = { ...current };
      delete next[productId];
      return next;
    });
  }, []);

  const toggle = React.useCallback(
    (product: CatalogueProduct) => {
      setDrafts((current) =>
        current.some((draft) => draft.product.id === product.id)
          ? current.filter((draft) => draft.product.id !== product.id)
          : [...current, draftOf(product)],
      );
      dropErrors(product.id);
    },
    [dropErrors],
  );

  const remove = React.useCallback(
    (productId: string) => {
      setDrafts((current) => current.filter((draft) => draft.product.id !== productId));
      dropErrors(productId);
    },
    [dropErrors],
  );

  const update = React.useCallback(
    (productId: string, change: Partial<Omit<ProductDraft, 'product'>>) => {
      setDrafts((current) =>
        current.map((draft) => (draft.product.id === productId ? { ...draft, ...change } : draft)),
      );
    },
    [],
  );

  const clear = React.useCallback(() => {
    setDrafts([]);
    setErrors({});
  }, []);

  return { drafts, errors, setErrors, toggle, remove, update, clear };
}

export function ProductDraftRows({
  drafts,
  errors,
  onUpdate,
  onRemove,
  named = false,
  onEnter,
}: {
  drafts: ProductDraft[];
  /** Each row's problems, by product id. */
  errors: Record<string, ProductRowErrors>;
  onUpdate: (productId: string, change: Partial<Omit<ProductDraft, 'product'>>) => void;
  onRemove: (productId: string) => void;
  /**
   * Give the inputs form names (`items.<n>.price` …), for a form that sends
   * the rows to a server action. Off where the rows sit inside ANOTHER form
   * (the new-campaign form), whose submission must not carry them.
   */
  named?: boolean;
  /**
   * Enter in a row does this instead of submitting the surrounding form. For
   * the new-campaign form, where Enter would otherwise create the campaign
   * without the products being added.
   */
  onEnter?: () => void;
}) {
  const headingId = React.useId();

  const onKeyDown = onEnter
    ? (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        onEnter();
      }
    : undefined;

  return (
    <div className="space-y-2">
      <p id={headingId} className="text-body-sm font-semibold">
        {addingProductsLabel(drafts.length)}
      </p>
      <ul
        aria-labelledby={headingId}
        className="border-border divide-border @container divide-y rounded-lg border"
      >
        {drafts.map((draft, index) => {
          const { product } = draft;
          const rowErrors = errors[product.id] ?? {};
          const base = `product-${product.id}`;
          const priceId = `${base}-price`;
          const targetId = `${base}-target`;
          // `Field` looks its error up by the field's id.
          const fieldErrors: Record<string, string> = {};
          if (rowErrors.price) fieldErrors[priceId] = rowErrors.price;
          if (rowErrors.targetQuantity) fieldErrors[targetId] = rowErrors.targetQuantity;

          return (
            <li key={product.id} className="space-y-3 p-3 sm:p-4">
              {named ? (
                <>
                  <input type="hidden" name={`items.${index}.productId`} value={product.id} />
                  {/* Only for the messages: a refusal names the product. */}
                  <input type="hidden" name={`items.${index}.name`} value={product.name} />
                </>
              ) : null}

              <div className="flex items-center gap-3">
                <ProductImage
                  image={product.image}
                  slug={product.slug}
                  name={product.name}
                  className="size-12 shrink-0"
                  size={48}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-body-sm font-semibold">{product.name}</p>
                  <p className="text-caption text-muted-foreground truncate">
                    {product.description}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="-mr-1 shrink-0"
                  aria-label={`Remove “${product.name}” from this list`}
                  onClick={() => onRemove(product.id)}
                >
                  <X className="size-4" aria-hidden="true" />
                </Button>
              </div>

              {rowErrors.productId ? (
                <p className="text-caption text-destructive">{rowErrors.productId}</p>
              ) : null}

              <div className="@md:grid-cols-2 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)] grid gap-x-4 gap-y-3">
                <Field
                  label="This campaign’s price (₹) *"
                  name={priceId}
                  errors={fieldErrors}
                  hint={`The catalogue suggests ${formatCurrency(product.defaultPrice)}.`}
                >
                  <Input
                    id={priceId}
                    name={named ? `items.${index}.price` : undefined}
                    type="number"
                    min={1}
                    step={1}
                    aria-required="true"
                    hasError={Boolean(rowErrors.price)}
                    aria-describedby={[`${priceId}-hint`, rowErrors.price ? `${priceId}-error` : '']
                      .filter(Boolean)
                      .join(' ')}
                    value={draft.price}
                    onChange={(event) => onUpdate(product.id, { price: event.target.value })}
                    onKeyDown={onKeyDown}
                  />
                </Field>

                <Field label="Target quantity *" name={targetId} errors={fieldErrors}>
                  <Input
                    id={targetId}
                    name={named ? `items.${index}.targetQuantity` : undefined}
                    type="number"
                    min={1}
                    step={1}
                    aria-required="true"
                    placeholder="e.g. 100"
                    hasError={Boolean(rowErrors.targetQuantity)}
                    aria-describedby={rowErrors.targetQuantity ? `${targetId}-error` : undefined}
                    value={draft.targetQuantity}
                    onChange={(event) =>
                      onUpdate(product.id, { targetQuantity: event.target.value })
                    }
                    onKeyDown={onKeyDown}
                  />
                </Field>

                <label className="@md:col-span-2 @3xl:col-span-1 @3xl:pt-7 flex min-h-11 cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    name={named ? `items.${index}.isMostNeeded` : undefined}
                    value="true"
                    checked={draft.isMostNeeded}
                    onChange={(event) =>
                      onUpdate(product.id, { isMostNeeded: event.target.checked })
                    }
                    onKeyDown={onKeyDown}
                    className="border-border text-primary focus:ring-primary mt-0.5 size-4 shrink-0 rounded focus:ring-offset-0"
                  />
                  <span className="min-w-0">
                    <span className="text-body-sm text-foreground block font-semibold">
                      Most needed
                    </span>
                    <span className="text-caption text-muted-foreground block">
                      Display an orange &ldquo;Most needed&rdquo; badge on this product card on the
                      campaign page.
                    </span>
                  </span>
                </label>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
