'use client';

import { Minus, Plus } from 'lucide-react';

import { cn, formatCurrency, formatNumber } from '@sailent/ui';

import { PANEL_CARD } from '@/components/campaigns/section-panel';
import { MediaFrame } from '@/components/media/media-frame';
import type { CampaignProduct } from '@/lib/mock/types';

/**
 * One thing a donor can buy for this campaign.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE PROGRESS LINE IS THE POINT OF THE CARD.
 *
 * "354 / 500 Donated" tells somebody what is still needed, which is the fact
 * that decides whether they give. A percentage alone hides the scale — 1% of
 * 2000 and 1% of 20 are very different asks — so both are shown, the counts
 * plainly and the percentage as a quiet figure at the end of the line.
 *
 * ALL OF IT COMES FROM THE RECORD. `providedQuantity` is written only inside
 * the payment-capture transaction (decision A6), so this number is money
 * actually received, never a pledge or a projection. A product with no target
 * shows no bar at all rather than an invented denominator.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * PICTURE LEFT, FACTS RIGHT, as the approved product card has it: the photo
 * sits whole in its own white box (`contain`, so a product shot is never
 * cropped), and the name, the progress, the price and the stepper share the
 * column beside it. The value between the stepper's buttons is a real `input`,
 * so somebody wanting twenty of something types 20 instead of pressing twenty
 * times.
 *
 * BOLDER THAN THE REST OF THE SITE (owner, 2026-12-04, with a reference card:
 * "i want the same font and design like font size boldnes"), then a little
 * lighter (the same day: "the boldness little high", choosing "A little
 * lighter"): the name 600, the count 500 in grey, the percentage 600 in
 * violet, "PRICE" 500 in grey capitals, the price 700 in the deep brand
 * violet, the quantity 600. The price is the one line above the site's 600
 * (AGENTS.md §11 item 54): it is set in "Poppins Card" (`font-product`), a
 * family holding only the heavier weights, so the site's own Poppins never
 * gains them.
 */
export function CampaignProductCard({
  product,
  quantity,
  onQuantityChange,
  disabled,
  featured,
}: {
  product: CampaignProduct;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  disabled: boolean;
  /** Marks the single most-needed item. At most one card per campaign. */
  featured?: boolean;
}) {
  const target = product.targetQuantity;
  const provided = product.providedQuantity;
  const percent =
    target && target > 0 ? Math.min(100, Math.round((provided / target) * 100)) : null;

  const max = Math.max(1, product.maxPerDonation || 99);
  const isFulfilled = product.status === 'fulfilled';
  const isOff = disabled || isFulfilled || product.status === 'inactive';

  const setQuantity = (next: number) => {
    onQuantityChange(Math.min(Math.max(0, Math.round(next)), max));
  };

  return (
    <article
      className={cn(
        // The card of the campaign's panels (`PANEL_CARD`, as a supporter's and a
        // question's, 2026-12-04).
        PANEL_CARD,
        '@container relative flex h-full gap-4 p-3',
        isOff && 'opacity-70',
      )}
    >
      {/* The picture, whole, in its own white box. */}
      {/*
        SIZED BY THE CARD, NOT THE SCREEN (2026-12-04, with the cards inside
        their parent panel): a card under 24rem (384px — a phone, two across
        at 768px or 1280px) takes a slightly narrower picture and a slimmer
        stepper, so the price and the stepper still share a line and "Most
        needed" never breaks; a wider card is as before.
      */}
      <div className="border-border/60 bg-surface @max-[24rem]:w-[32%] @max-[24rem]:p-1.5 relative w-[38%] max-w-[13rem] shrink-0 self-start rounded-xl border p-2">
        <MediaFrame
          media={product.image}
          aspect="photo"
          rounded={false}
          fit="contain"
          className="rounded-lg"
          sizes="(max-width: 768px) 40vw, 208px"
        />

        {featured && !isFulfilled ? (
          <span className="bg-surface/95 text-foreground shadow-xs @max-[24rem]:px-2 absolute left-1.5 top-1.5 inline-flex h-6 items-center whitespace-nowrap rounded-full px-2.5 text-xs font-medium">
            Most needed
          </span>
        ) : null}

        {isFulfilled ? (
          <span className="bg-surface/95 text-caption text-muted-foreground absolute left-1.5 top-1.5 rounded-md px-1.5 py-0.5 font-semibold">
            Fully funded
          </span>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-1 flex-col py-1">
        {/* `font-product` ("Poppins Card") only on the 700 and 800 lines: it holds no lighter weight. */}
        <h3 className="text-body-lg font-semibold leading-snug">{product.name}</h3>

        {target && target > 0 ? (
          <>
            <div className="mt-2 flex items-baseline justify-between gap-3">
              <span data-numeric="" className="text-body-sm text-muted-foreground font-medium">
                {formatNumber(provided)} / {formatNumber(target)} Donated
              </span>
              <span data-numeric="" className="text-body-sm text-primary font-semibold">
                {percent}%
              </span>
            </div>

            {/*
              `role="img"` with a label, not a `progressbar`. A progress bar
              announces an operation in flight; this is a static figure, and
              the label reads as a sentence rather than as "45 percent" with no
              subject.

              The track is the strong hairline grey, not `bg-muted` (owner,
              2026-11-28: "make the progress bar of the product a little
              visible"): on this card's warm off-white the muted grey all but
              disappeared, so at 0% there seemed to be no bar at all.
            */}
            <div
              role="img"
              aria-label={`${formatNumber(provided)} of ${formatNumber(target)} funded`}
              className="bg-border-strong mt-1.5 h-2 overflow-hidden rounded-full"
            >
              <span
                aria-hidden="true"
                className="bg-highlight block h-full rounded-full"
                style={{ width: `${Math.max(percent ?? 0, provided > 0 ? 2 : 0)}%` }}
              />
            </div>
          </>
        ) : null}

        <div className="@max-[24rem]:gap-x-2 mt-auto flex flex-wrap items-end justify-between gap-x-3 gap-y-2 pt-3">
          <div>
            <p className="text-overline text-muted-foreground font-medium uppercase tracking-[0.04em]">
              Price
            </p>
            <p
              data-numeric=""
              className="font-product text-h4 text-brand-950 dark:text-foreground font-bold tabular-nums leading-tight"
            >
              {formatCurrency(product.unitAmount)}
            </p>
          </div>

          <div className="border-border bg-surface divide-border flex divide-x overflow-hidden rounded-xl border">
            <StepButton
              label={`Remove one ${product.name}`}
              icon={Minus}
              disabled={isOff || quantity <= 0}
              onClick={() => setQuantity(quantity - 1)}
            />
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={max}
              value={quantity}
              disabled={isOff}
              aria-label={`Quantity of ${product.name}`}
              onChange={(event) => setQuantity(Number(event.target.value))}
              data-numeric=""
              className="text-body-lg @max-[24rem]:h-9 @max-[24rem]:w-9 h-10 w-12 border-0 bg-transparent text-center font-semibold tabular-nums [appearance:textfield] focus-visible:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <StepButton
              label={`Add one ${product.name}`}
              icon={Plus}
              disabled={isOff || quantity >= max}
              onClick={() => setQuantity(quantity + 1)}
            />
          </div>
        </div>
      </div>
    </article>
  );
}

/** 40px segments of the stepper — above the 24px WCAG 2.5.8 floor. */
function StepButton({
  label,
  icon: Icon,
  disabled,
  onClick,
}: {
  label: string;
  icon: typeof Minus;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="text-primary hover:bg-muted focus-visible:outline-ring touch-target @max-[24rem]:h-9 @max-[24rem]:w-8 relative grid h-10 w-10 place-items-center transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <Icon className="size-4" strokeWidth={3} aria-hidden="true" />
    </button>
  );
}
