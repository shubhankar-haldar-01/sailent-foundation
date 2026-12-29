'use client';

import * as React from 'react';
import { ArrowRight, Check, Lock, Minus, Plus, Trash2 } from 'lucide-react';

import { Button, Card, cn, formatCurrency, formatNumber } from '@sailent/ui';

import { CampaignShare } from '@/components/donations/campaign-share';
import { PaymentLogos } from '@/components/donations/payment-logos';
import { MediaFrame } from '@/components/media/media-frame';
import type { CampaignProduct } from '@/lib/mock/types';

/** What the campaign has raised so far, as the API reported it. */
export interface CampaignProgressFigures {
  /** Paise. */
  raised: number;
  /** Paise. */
  goal: number;
  /** Not clamped: an over-subscribed campaign says so (design-system §5). */
  percent: number;
  donorCount: number;
}

/**
 * The preset amounts, in rupees. Round figures from a modest gift up, all well
 * above the ₹10 minimum, and each sits beside the products rather than
 * competing with them — a donor can add one on top of a school kit.
 */
export const PRESET_AMOUNTS = [500, 1_000, 2_500, 5_000, 10_000] as const;

/**
 * The donation summary card.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * EVERY FIGURE HERE IS A DISPLAY OF WHAT THE SERVER WILL RECOMPUTE.
 *
 * The line amounts, the custom amount and the total are arithmetic on prices
 * this page was given. The server recalculates all of it from the database at
 * checkout and its figure is the one charged (decision A3) — if they ever
 * disagree, the server is right and the donor sees the difference before
 * paying, not after.
 *
 * So nothing in this component is allowed to become the source of a charged
 * amount, however convenient that would be.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * THE BASKET IS EDITABLE HERE, not only listed. The rail stays on screen while
 * somebody reads the rest of the page, so the steppers and the custom amount
 * field are repeated in it — changing your mind should not mean scrolling back
 * up to the product grid. Both write to the same state as the grid does.
 *
 * THE PAYMENT MARKS ARE TEXT, NOT LOGOS. Razorpay, UPI, Visa, Mastercard and
 * RuPay are other people's trademarks and this project holds no artwork for
 * them. Set in type they are honest and legible at any size; a downloaded PNG
 * of somebody's logo is a licensing question nobody asked.
 */
export function CampaignDonationSummary({
  productLines,
  customPaise,
  onCustomAmountChange,
  amountRef,
  customDisabled = false,
  total,
  minimum,
  belowMinimum,
  canContinue,
  onContinue,
  onQuantityChange,
  onRemoveProduct,
  onClearAll,
  mode,
  onModeChange,
  progress,
  presetAmounts,
  assurances,
  share,
  className,
}: {
  productLines: { product: CampaignProduct; quantity: number }[];
  customPaise: number;
  onCustomAmountChange: (value: string) => void;
  /** The first preset, so the builder can focus it when "One-time donation" is chosen. */
  amountRef?: React.Ref<HTMLButtonElement>;
  customDisabled?: boolean;
  total: number;
  minimum: number;
  belowMinimum: boolean;
  canContinue: boolean;
  /** Donate: receives the click, so the checkout knows which button opened it. */
  onContinue: (event?: React.MouseEvent<HTMLButtonElement>) => void;
  onQuantityChange: (id: string, quantity: number) => void;
  onRemoveProduct: (id: string) => void;
  onClearAll: () => void;
  /** Which way of giving the left column is currently offering. */
  mode?: 'amount' | 'products';
  /** Omitted when the campaign has no products — there is then nothing to switch. */
  onModeChange?: (mode: 'amount' | 'products') => void;
  /** Omitted where the page already shows the campaign's progress elsewhere. */
  progress?: CampaignProgressFigures;
  /** Custom preset rupee amounts. Defaults to PRESET_AMOUNTS. */
  presetAmounts?: readonly number[] | number[];
  /**
   * The assurances (80G, secure payments, email receipt), shown as a row at the
   * foot of the card, under the payment methods and the share buttons.
   */
  assurances?: React.ReactNode;
  /** The campaign to share: its title and public address (`CampaignShare`). */
  share?: { title: string; url: string };
  className?: string;
}) {
  // "Selected Items" counts PRODUCTS. The chosen amount has its own row below,
  // and counting it here put "(1)" over an empty list.
  const itemCount = productLines.length;
  const isEmpty = productLines.length === 0 && customPaise === 0;
  const amountLabelId = React.useId();

  return (
    // `data-donation-card`: how the browser tests find the card, now that its title is for screen readers only.
    <Card data-donation-card="" className={cn('rounded-2xl px-5 py-5 shadow-sm', className)}>
      {/*
        CLEAN AND FOCUSED (owner, 2026-12-02: "doest it look good and modern?";
        chose "Clean and focused"). One big "raised" figure first, the amounts in
        a roomy grid, the total on the Donate button (and as a row only when
        products make it differ from the chosen amount), one quiet security
        line, sharing, and two assurances. No divider between the steps: space
        separates them. The heading stays for screen readers and in-page links.
      */}
      <h2 className="sr-only">Your donation</h2>

      {progress ? <CampaignProgressBlock figures={progress} /> : null}

      {/*
        THE TWO WAYS TO GIVE.
        ════════════════════════════════════════════════════════════════════
        A radio group, not two buttons: these are mutually exclusive views of
        one basket, and `aria-pressed` on a pair of toggles announces two
        independent switches, one of which is always on.

        IT JUMPS TO A WAY OF GIVING; IT DOES NOT HIDE ONE. The approved design
        shows "One-time donation" selected with the products still on screen and
        already in the basket, so the control cannot be a filter — pressing a
        segment scrolls to that input and puts the cursor in it.

        What it is NOT is a recurring/one-time choice. There is no recurring
        giving on this platform and there will not be, so both options are
        one-time; the distinction is money or goods.
      */}
      {onModeChange ? (
        <div
          role="radiogroup"
          aria-label="How would you like to give?"
          className={cn(
            'border-border bg-surface-sunken flex rounded-lg border p-1',
            progress ? 'mt-5' : null,
          )}
        >
          {(
            [
              ['amount', 'One-time donation'],
              ['products', 'Support with products'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={mode === value}
              onClick={() => onModeChange(value)}
              className={cn(
                // `text-nowrap` with a tight tracking: "Support with products"
                // wrapped to two lines and made the control twice as tall as
                // the design's single row. Below 360px it may wrap: the card is
                // in the page there, and a label that cannot wrap pushed the
                // page 2px wider than a 320px screen.
                'focus-visible:outline-ring touch-target text-caption relative min-h-7 flex-1 text-nowrap rounded-md px-2 font-semibold tracking-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 max-[359px]:text-wrap max-[359px]:py-1 max-[359px]:leading-tight',
                mode === value
                  ? // The selected segment: the brand tint and ink (above 4.5:1).
                    'bg-surface text-primary shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}

      {/* Selected items ------------------------------------------------- */}
      {/*
        SHOWN ONCE THERE IS SOMETHING IN IT. An empty "Selected Items (0)" row
        was a line of nothing on arrival, in a card that has to fit a laptop
        screen whole. With nothing chosen at all, the hint takes its place —
        which is also when the Donate button is off, so it doubles as the reason.
      */}
      {productLines.length > 0 ? (
        <div className="mt-5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-body-sm font-semibold">
              Selected Items{' '}
              <span data-numeric="" className="font-semibold">
                ({itemCount})
              </span>
            </p>
            {!isEmpty ? (
              <button
                type="button"
                onClick={onClearAll}
                className="text-caption text-muted-foreground hover:text-foreground focus-visible:outline-ring rounded-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                Clear all
              </button>
            ) : null}
          </div>
          <ul className="mt-2 space-y-2">
            {productLines.map(({ product, quantity }) => (
              <SummaryLine
                key={product.id}
                product={product}
                quantity={quantity}
                onQuantityChange={(next) => onQuantityChange(product.id, next)}
                onRemove={() => onRemoveProduct(product.id)}
              />
            ))}
          </ul>
        </div>
      ) : customPaise === 0 ? (
        <p className="text-body-sm text-muted-foreground mt-5">
          {/* No way-of-giving switch means no products to choose from. */}
          {onModeChange
            ? 'Choose an item above, or pick an amount below.'
            : 'Pick an amount below.'}
        </p>
      ) : null}

      {/* Amount presets ------------------------------------------------- */}
      {/*
        PRESETS, NOT A TYPED FIELD.

        A row of round amounts is quicker than typing one, and on a phone it
        avoids the keyboard altogether. Pressing one adds it to the donation —
        beside any products, never instead of them — and pressing it again takes
        it off. Toggle buttons with `aria-pressed`, in a group named by the
        heading: one or none can be on, which a radio group cannot express.
      */}
      <div className="mt-5">
        {/* No figure beside the label: the chosen chip and the Donate button say it. */}
        <p id={amountLabelId} className="text-body-sm font-semibold">
          Add an amount
        </p>
        {(() => {
          const presets =
            presetAmounts && presetAmounts.length > 0 ? presetAmounts : PRESET_AMOUNTS;
          return (
            <div
              role="group"
              aria-labelledby={amountLabelId}
              // A grid: room to read and to tap, rather than five squeezed
              // into one row. Three across, or two when there are two or four,
              // so no chip is left alone on a row.
              className={cn(
                'mt-2 grid gap-2',
                presets.length % 3 !== 0 && presets.length % 2 === 0
                  ? 'grid-cols-2'
                  : 'grid-cols-3',
              )}
            >
              {presets.map((rupees, index) => {
                const pressed = customPaise === rupees * 100;
                return (
                  <button
                    key={rupees}
                    ref={index === 0 ? amountRef : undefined}
                    type="button"
                    aria-pressed={pressed}
                    disabled={customDisabled}
                    onClick={() => onCustomAmountChange(pressed ? '' : String(rupees))}
                    data-numeric=""
                    className={cn(
                      'text-body-sm touch-target duration-(--duration-fast) relative inline-flex h-11 items-center justify-center gap-1 rounded-lg border font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 disabled:cursor-not-allowed disabled:opacity-60',
                      // One selected style everywhere (visual polish Phase 3):
                      // brand border, brand tint, a check. Hover is a border
                      // change only. Selected is not success: no teal here.
                      pressed
                        ? 'border-primary bg-accent text-accent-foreground'
                        : 'border-border bg-surface hover:border-border-strong',
                    )}
                  >
                    {pressed ? <Check className="size-3.5 shrink-0" aria-hidden="true" /> : null}
                    {formatCurrency(rupees * 100)}
                  </button>
                );
              })}
            </div>
          );
        })()}
      </div>

      {/* Total ---------------------------------------------------------- */}
      {/*
        Only when products are in the basket: then the total is items plus any
        amount, and differs from the chosen chip. With an amount alone it would
        repeat the chip, and the Donate button already carries it.
      */}
      {productLines.length > 0 ? (
        <div className="border-border mt-4 flex items-baseline justify-between gap-3 border-t pt-3">
          <span className="text-body font-semibold">Total amount</span>
          <span
            data-numeric=""
            className="text-h4 text-foreground font-semibold tabular-nums leading-tight"
          >
            {formatCurrency(total)}
          </span>
        </div>
      ) : null}

      {belowMinimum ? (
        <p role="alert" className="text-caption text-destructive mt-2">
          The smallest donation we can process is {formatCurrency(minimum)}.
        </p>
      ) : null}

      <Button
        type="button"
        size="lg"
        fullWidth
        variant="action"
        disabled={!canContinue}
        onClick={onContinue}
        className="mt-5 h-12 rounded-lg text-base"
      >
        {/* The amount is IN the button, so what is about to be asked for is
            the last thing read before pressing it. */}
        {total > 0 ? `Donate ${formatCurrency(total)}` : 'Donate'}
        <ArrowRight className="size-4" aria-hidden="true" />
      </Button>

      {/* Under the button: the assurance, the methods, then sharing. */}
      <PaymentAssurance />

      {/*
        WhatsApp, Facebook and Instagram in place of the "Share campaign" pill
        (owner, 2026-12-02). Omitted where the card is shown with no campaign.
      */}
      {share ? <CampaignShare title={share.title} url={share.url} className="mt-4" /> : null}

      {assurances ? <div className="mt-4">{assurances}</div> : null}
    </Card>
  );
}

/**
 * One product in the basket: what it is, what it adds, and how many.
 *
 * The stepper here is quieter than the card's — the card is where somebody
 * first decides, this is where they adjust — but its buttons are 28px, above
 * the 24px WCAG 2.5.8 floor, and named for the product so a list of them is
 * usable out of context. The names differ from the card's ("Add one School
 * Kit") so a screen-reader user can tell which control they are on.
 */
function SummaryLine({
  product,
  quantity,
  onQuantityChange,
  onRemove,
}: {
  product: CampaignProduct;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
}) {
  const max = Math.max(1, product.maxPerDonation || 99);

  return (
    <li className="flex items-center gap-3">
      <span className="border-border size-10 shrink-0 overflow-hidden rounded-lg border">
        <MediaFrame
          media={{ ...product.image, alt: '' }}
          aspect="square"
          rounded={false}
          sizes="40px"
        />
      </span>

      <span className="min-w-0 flex-1">
        <span className="text-body-sm block truncate font-semibold">{product.name}</span>
        {/* The LINE amount — what this row adds to the total. */}
        <span data-numeric="" className="text-body-sm block font-semibold tabular-nums">
          {formatCurrency(product.unitAmount * quantity)}
        </span>
      </span>

      <span
        role="group"
        aria-label={`Quantity of ${product.name} in your donation`}
        className="flex shrink-0 items-center"
      >
        <MiniStep
          label={`Decrease ${product.name} quantity`}
          icon={Minus}
          disabled={quantity <= 0}
          onClick={() => onQuantityChange(quantity - 1)}
        />
        <span data-numeric="" className="text-body-sm w-6 text-center font-semibold tabular-nums">
          {quantity}
        </span>
        <MiniStep
          label={`Increase ${product.name} quantity`}
          icon={Plus}
          disabled={quantity >= max}
          onClick={() => onQuantityChange(Math.min(quantity + 1, max))}
        />
      </span>

      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${product.name} from your donation`}
        className="text-destructive hover:bg-destructive/10 focus-visible:outline-ring touch-target relative grid size-8 shrink-0 place-items-center rounded-md transition-colors focus-visible:outline-2"
      >
        <Trash2 className="size-4" aria-hidden="true" />
      </button>
    </li>
  );
}

function MiniStep({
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
      className="text-foreground/80 hover:bg-muted hover:text-foreground focus-visible:outline-ring touch-target relative grid size-7 place-items-center rounded-full transition-colors focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <Icon className="size-3.5" aria-hidden="true" />
    </button>
  );
}

/**
 * Raised, donors, the bar and the goal.
 *
 * ALL OF IT FROM THE RECORD. `raised` moves only on a captured payment
 * (decision A6), and the donor count is withheld below five — a campaign with
 * two donors reads as a failing one, and five is the floor the listing cards
 * already use.
 *
 * `role="img"` with a sentence for a label, not a `progressbar`: a progress bar
 * announces an operation in flight, and this is a static figure.
 */
export function CampaignProgressBlock({
  figures,
  className,
}: {
  figures: CampaignProgressFigures;
  className?: string;
}) {
  const { raised, goal, percent, donorCount } = figures;
  const width = Math.min(100, Math.max(percent, raised > 0 ? 2 : 0));

  /*
    ONE FIGURE LEADS (2026-12-02, "Clean and focused"): what has been raised,
    then "of ₹… goal", the bar, and one muted line — donors (from five up) and
    the percentage. Before, the raised amount and the donor count were two big
    numbers side by side, competing.
  */
  /*
    ONE ROW ON EVERY DEVICE (owner, 2026-12-04, of "₹4,94,500 raised" over
    "of ₹7,20,000 goal": "this is should be in single row … in any device").
    The figures block is a size container, and both parts scale with the
    card's width: the raised figure from 18px up to its heading size (it
    reaches it wherever the card has room), "raised of ₹… goal" from 12px to
    14px — sized so the line fits a 320px phone's card (246px) and the
    1024px side column (310px) with room to spare. It wraps only if amounts
    far longer than any so far (crores on both sides) still could not fit.
  */
  return (
    <div className={cn('@container', className)}>
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span
          data-numeric=""
          className="text-foreground text-[clamp(1.125rem,calc(20.5cqi_-_2.5rem),var(--text-h2))] font-semibold tabular-nums leading-none"
        >
          {formatCurrency(raised)}
        </span>{' '}
        <span className="text-muted-foreground whitespace-nowrap text-[clamp(0.75rem,4.8cqi,0.875rem)] font-medium">
          raised
          {goal > 0 ? (
            <>
              {' '}
              of <span data-numeric="">{formatCurrency(goal)}</span> goal
            </>
          ) : null}
        </span>
      </p>
      {goal > 0 ? (
        <>
          <div
            role="img"
            aria-label={`${percent}% of the ${formatCurrency(goal)} goal raised`}
            className="bg-muted mt-3 h-2.5 overflow-hidden rounded-full"
          >
            <span
              aria-hidden="true"
              className="bg-highlight block h-full rounded-full"
              style={{ width: `${width}%` }}
            />
          </div>
        </>
      ) : null}
      {/*
        The donors at the bar's start, the percentage at its end (owner,
        2026-12-04, of "313 donors · 69% complete": "69% complete … should be
        in the another corner of the status bar"). With no donor count shown
        (under five), the percentage still sits at the end.
      */}
      {/* In ink, not grey, so it reads as part of the figures (owner, 2026-12-04:
          "make the text color bold because its not highlited"): the words at
          500, the numbers at 600. */}
      <p className="text-caption text-foreground mt-2 flex items-center justify-between gap-3 font-medium">
        {donorCount >= 5 ? (
          <span>
            <span data-numeric="" className="text-foreground font-semibold">
              {formatNumber(donorCount)}
            </span>{' '}
            donors
          </span>
        ) : null}{' '}
        {goal > 0 ? (
          <span data-numeric="" className="ml-auto whitespace-nowrap">
            <span className="font-semibold">{percent}%</span> complete
          </span>
        ) : null}
      </p>
    </div>
  );
}

/**
 * One quiet line under the Donate button (2026-12-02, "Clean and focused"),
 * and the accepted methods in their own colours (the owner kept them colourful
 * the same day: "it should be look like same clourful").
 */
export function PaymentAssurance() {
  return (
    <>
      <p className="text-caption text-muted-foreground mt-3 flex items-center justify-center gap-1.5 font-medium">
        <Lock className="size-3.5" aria-hidden="true" />
        Secure payment via Razorpay
      </p>
      <PaymentLogos className="mt-2" />
    </>
  );
}
