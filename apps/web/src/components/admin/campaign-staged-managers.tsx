'use client';

import * as React from 'react';
import { Trash2 } from 'lucide-react';

import { Button, Input, Label, cn, formatCurrency } from '@sailent/ui';

import { ProductDraftRows, useProductDrafts } from '@/components/products/product-draft-rows';
import { ProductImage } from '@/components/products/product-image';
import { ProductSelector } from '@/components/products/product-selector';
import type { CatalogueProduct } from '@/components/products/types';
import {
  addProductsLabel,
  checkProductRow,
  nothingAddedMessage,
  rupeesToPaise,
  type ProductRowErrors,
} from '@/lib/admin/product-batch';

export interface StagedCampaignProduct {
  productId: string;
  product: CatalogueProduct;
  pricePaise: number;
  priceRupees: number;
  targetQuantity: number;
  isMostNeeded: boolean;
}

export interface StagedCampaignFaq {
  id: string;
  question: string;
  answer: string;
  isPublished: boolean;
}

/**
 * Manage catalogue products staged during new campaign creation.
 * Matches the layout and interaction patterns of CampaignProductManager:
 * tick several products, fill in one row each, and stage them all with one
 * button (owner, 2026-11-28). Every row is checked as the edit page checks it;
 * if any row has a problem, none is staged and that row says why.
 */
export function StagedProductsManager({
  catalogue,
  products,
  onChange,
}: {
  catalogue: CatalogueProduct[];
  products: StagedCampaignProduct[];
  onChange: (products: StagedCampaignProduct[]) => void;
}) {
  const { drafts, errors, setErrors, toggle, remove, update, clear } = useProductDrafts();
  // Rows still on the list that the last attempt refused. Removing one of them
  // takes it out of the count, and out of the line under the rows.
  const refusedRows = drafts.filter((draft) => draft.product.id in errors).length;

  const availableCatalogue = React.useMemo(() => {
    const stagedIds = new Set(products.map((p) => p.productId));
    return catalogue.filter((item) => !stagedIds.has(item.id));
  }, [catalogue, products]);

  const handleAddProducts = () => {
    if (drafts.length === 0) return;

    const problems: Record<string, ProductRowErrors> = {};
    for (const draft of drafts) {
      const rowErrors = checkProductRow(draft.product.name, draft.price, draft.targetQuantity);
      if (Object.keys(rowErrors).length > 0) problems[draft.product.id] = rowErrors;
    }

    if (Object.keys(problems).length > 0) {
      setErrors(problems);
      return;
    }

    onChange([
      ...products,
      ...drafts.map((draft) => {
        const pricePaise = rupeesToPaise(draft.price)!;
        return {
          productId: draft.product.id,
          product: draft.product,
          pricePaise,
          priceRupees: pricePaise / 100,
          targetQuantity: Number(draft.targetQuantity.trim()),
          isMostNeeded: draft.isMostNeeded,
        };
      }),
    ]);

    clear();
  };

  const handleRemove = (productId: string) => {
    onChange(products.filter((p) => p.productId !== productId));
  };

  return (
    <div className="space-y-6">
      {products.length === 0 ? (
        <p className="text-body-sm text-muted-foreground">
          This campaign has no products yet. A product lets a donor fund something specific — “a
          school kit”, rather than “₹900”.
        </p>
      ) : (
        <ul className="border-border divide-border divide-y rounded-lg border">
          {products.map((item) => (
            <li
              key={item.productId}
              className="flex items-center justify-between gap-4 px-4 py-3.5"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <ProductImage
                  image={item.product.image}
                  slug={item.product.slug}
                  name={item.product.name}
                  className="size-12 shrink-0"
                  size={48}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-body-sm font-semibold">{item.product.name}</p>
                    {item.isMostNeeded ? (
                      <span className="bg-primary text-primary-foreground rounded-md px-2 py-0.5 text-[11px] font-semibold leading-none">
                        Most needed
                      </span>
                    ) : null}
                  </div>
                  <p className="text-caption text-muted-foreground mt-0.5">
                    ₹{item.priceRupees.toLocaleString('en-IN')} / {item.product.unit || 'unit'} ·
                    Target: {item.targetQuantity} units
                    {item.priceRupees * 100 !== item.product.defaultPrice ? (
                      <span className="text-muted-foreground/80 ml-1">
                        (catalogue suggests {formatCurrency(item.product.defaultPrice)})
                      </span>
                    ) : null}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleRemove(item.productId)}
                className="hover:bg-destructive/10 text-destructive hover:text-destructive shrink-0 gap-1.5"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      <details className="border-border rounded-lg border p-4">
        <summary className="text-body-sm cursor-pointer font-medium">Offer another product</summary>

        <div className="mt-4 space-y-4">
          <p className="text-body-sm text-muted-foreground">
            Choose from the catalogue, as many as you need. Products are shared across campaigns, so
            editing one here changes only what this campaign charges.
          </p>

          <ProductSelector
            multiple
            products={availableCatalogue}
            selectedIds={drafts.map((draft) => draft.product.id)}
            onToggle={toggle}
          />

          {drafts.length > 0 ? (
            <div className="space-y-4">
              {/* Unnamed inputs: these rows sit inside the new-campaign form,
                  whose submission sends the STAGED list, not what is typed here. */}
              <ProductDraftRows
                drafts={drafts}
                errors={errors}
                onUpdate={update}
                onRemove={remove}
                onEnter={handleAddProducts}
              />

              {refusedRows > 0 ? (
                <p role="alert" className="text-caption text-destructive font-medium">
                  {nothingAddedMessage(refusedRows)}
                </p>
              ) : null}

              <Button type="button" onClick={handleAddProducts}>
                {addProductsLabel(drafts.length)}
              </Button>
            </div>
          ) : null}
        </div>
      </details>
    </div>
  );
}

/**
 * Manage FAQs staged during new campaign creation.
 * Matches the layout and interaction patterns of FaqsPanel.
 */
export function StagedFaqsManager({
  faqs,
  onChange,
}: {
  faqs: StagedCampaignFaq[];
  onChange: (faqs: StagedCampaignFaq[]) => void;
}) {
  const [question, setQuestion] = React.useState('');
  const [answer, setAnswer] = React.useState('');
  const [isPublished, setIsPublished] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const handleAddFaq = () => {
    const q = question.trim();
    const a = answer.trim();

    if (!q) {
      setError('A question is required.');
      return;
    }

    if (!a) {
      setError('An answer is required.');
      return;
    }

    onChange([
      ...faqs,
      {
        id:
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : String(Date.now()),
        question: q,
        answer: a,
        isPublished,
      },
    ]);

    setQuestion('');
    setAnswer('');
    setIsPublished(true);
    setError(null);
  };

  const handleTogglePublish = (faqId: string) => {
    onChange(faqs.map((f) => (f.id === faqId ? { ...f, isPublished: !f.isPublished } : f)));
  };

  const handleRemove = (faqId: string) => {
    onChange(faqs.filter((f) => f.id !== faqId));
  };

  return (
    <div className="space-y-5">
      {faqs.length === 0 ? (
        <p className="text-body-sm text-muted-foreground">
          No FAQs yet. Only published ones appear on the public page.
        </p>
      ) : (
        <ul className="border-border divide-border divide-y rounded-lg border">
          {faqs.map((faq) => (
            <li key={faq.id} className="space-y-2 px-4 py-3">
              <p className="text-body-sm font-medium">
                {faq.question}
                {!faq.isPublished ? (
                  <span className="text-caption text-muted-foreground ml-2">(draft)</span>
                ) : null}
              </p>
              <p className="text-caption text-muted-foreground">{faq.answer}</p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => handleTogglePublish(faq.id)}
                >
                  {faq.isPublished ? 'Unpublish' : 'Publish'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => handleRemove(faq.id)}
                >
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <details className="border-border rounded-lg border p-4">
        <summary className="text-body-sm cursor-pointer font-medium">Add an FAQ</summary>
        <div className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="staged-faq-question" className="text-body-sm font-medium">
              Question *
            </Label>
            <Input
              id="staged-faq-question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. How will the funds be utilized?"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="staged-faq-answer" className="text-body-sm font-medium">
              Answer *
            </Label>
            <textarea
              id="staged-faq-answer"
              rows={3}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Provide a clear, helpful answer..."
              className={cn(
                'border-border bg-surface text-foreground focus-visible:outline-ring min-h-20 w-full rounded-lg border p-3 text-sm focus-visible:outline-2',
              )}
            />
          </div>

          <label className="text-body-sm flex items-center gap-2">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="size-4"
            />
            Publish immediately
          </label>

          {error ? <p className="text-caption text-destructive font-medium">{error}</p> : null}

          <Button type="button" onClick={handleAddFaq}>
            Add FAQ
          </Button>
        </div>
      </details>
    </div>
  );
}
