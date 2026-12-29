'use client';

import * as React from 'react';
import { Gift } from 'lucide-react';
import { Banner, Input, cn, percentOf } from '@sailent/ui';
import { summariseDonation, type DonationSummary } from '@sailent/validation';

import {
  CampaignDonationSummary,
  PRESET_AMOUNTS,
  type CampaignProgressFigures,
} from '@/components/donations/campaign-donation-summary';
import { SectionPanel } from '@/components/campaigns/section-panel';
import { CampaignClosedCard, type ClosedState } from '@/components/donations/campaign-closed-card';
import { CampaignProductCard } from '@/components/donations/campaign-product-card';
import { DonationCheckout } from '@/components/donations/donation-checkout';
import { donationColumns } from '@/components/donations/donation-layout';
import { MobileDonateBar, bringCardIntoView } from '@/components/donations/mobile-donate-bar';
import { StickyRail } from '@/components/donations/sticky-rail';
import type { Campaign } from '@/lib/mock/types';
import { siteConfig } from '@/lib/site-config';

/**
 * Donation builder — the signature interaction of this platform.
 *
 * UI ONLY in Phase 2. No payment provider, no order creation, no persistence.
 *
 * Three design decisions carried from Phase 0 §6.3:
 *
 *   1. There is no "mode" to choose. A donor who wants to give ₹500 never
 *      touches a product; a donor who wants two kits never types an amount.
 *      The hybrid is what happens naturally when someone does both, not a
 *      third path they have to select.
 *   2. Continue is disabled at zero with the REASON stated. A dead control
 *      with no explanation is one of the most common conversion killers in
 *      checkout.
 *   3. The running total is announced to assistive technology, so a screen
 *      reader user hears the amount change when they adjust a quantity.
 *
 * Note what this component does NOT do: compute a total the server will trust.
 * The request carries campaign-product ids and quantities only — never a price,
 * never a total. The figures here are for the donor's benefit; the server
 * recomputes everything from the database before it creates a payment order.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE ARITHMETIC IS NOT WRITTEN HERE. `summariseDonation` comes from
 * `@sailent/validation`, the same function the API calls before it charges
 * anybody. Two implementations of a total is not duplication — it is two
 * answers to "what am I paying", and the donor only ever sees one of them.
 *
 * THERE IS NO MONTHLY OPTION, and its absence is deliberate rather than
 * pending. A donation in this system is a single act: no subscriptions, no
 * auto-debit, no mandate. Nothing here should acquire a recurring toggle
 * without the tables, the cancellation path and the mandate handling that a
 * real one needs.
 * ══════════════════════════════════════════════════════════════════════════
 */

/*
  PRESET AMOUNTS LIVE IN THE DONATION CARD.

  ₹500 to ₹10,000, as toggle buttons beside the total (see
  `CampaignDonationSummary`). A typed field remains only in the optional panel
  under the products, which /donate shows and the campaign page does not.
*/
const MINIMUM_AMOUNT = 1_000; // ₹10

export interface DonationBuilderProps {
  campaign: Campaign;
  /** Renders the sticky rail; off when embedded somewhere that supplies its own. */
  showSummary?: boolean;
  /**
   * What sits ABOVE the products in the main column — on a campaign page, the
   * photograph, the title and the section links.
   *
   * ══════════════════════════════════════════════════════════════════════════
   * WHY THE PAGE HANDS ITS CONTENT TO THE BUILDER.
   *
   * The donation card has to stay beside the whole page, from the photograph
   * down to the FAQs, and it has to share one basket with the product grid. A
   * sticky element only travels inside its own grid row, so the card, the
   * grid and everything around them have to be in the same two-column layout —
   * and the basket is client state, so that layout lives here. The page's own
   * sections stay server-rendered; they arrive as already-rendered slots.
   *
   * All three slots are optional. The /donate page passes none of them and
   * gets the builder on its own, as before.
   * ══════════════════════════════════════════════════════════════════════════
   */
  lead?: React.ReactNode;
  /** What follows the ways of giving in the main column. */
  children?: React.ReactNode;
  /**
   * The assurances (80G, secure payments, trusted), at the foot of the
   * donation card — in the side column on a desktop, in the page on a phone.
   */
  assurances?: React.ReactNode;
  /**
   * The custom-amount panel under the products ("Other ways to support").
   *
   * On by default. Under products it is "Other ways to support" — any amount,
   * typed, beside the card's presets and writing to the same amount; without
   * products it is the only field in the main column. Off only where a page has
   * nowhere for it.
   */
  showCustomAmountSection?: boolean;
  /**
   * Start with the smallest amount preset already chosen, so the card opens
   * on "Donate ₹500" rather than on a disabled button. The campaign page turns
   * it on; /donate, where somebody has just picked a campaign and may well
   * want only products, leaves it off. Never applied to a campaign that is not
   * taking donations.
   */
  preselectSmallestAmount?: boolean;
  /** Checkout may offer "I want to claim 80G tax relief" (`offers80GNow`). */
  offers80G?: boolean;
  className?: string;
}

export function DonationBuilder({
  campaign,
  showSummary = true,
  lead,
  children,
  assurances,
  showCustomAmountSection = true,
  preselectSmallestAmount = false,
  offers80G = false,
  className,
}: DonationBuilderProps) {
  const [quantities, setQuantities] = React.useState<Record<string, number>>({});
  const effectivePresets =
    campaign.presetAmounts && campaign.presetAmounts.length > 0
      ? campaign.presetAmounts
      : PRESET_AMOUNTS;
  const [customAmount, setCustomAmount] = React.useState(() =>
    preselectSmallestAmount && campaign.status === 'active' ? String(effectivePresets[0]) : '',
  );
  /**
   * The checkout is a DIALOG over this card (owner, 2026-11-27, AGENTS.md §11
   * item 30), not a route and no longer a second stage that replaced the card:
   * the basket stays here, on screen behind it, and "Change" simply closes it.
   *
   * Mounted on the first "Donate" and kept mounted after, so what the donor
   * typed survives closing and reopening in this visit — and so its check of
   * an earlier attempt runs when checkout is reached, never on page load.
   */
  const [checkoutOpen, setCheckoutOpen] = React.useState(false);
  const [checkoutMounted, setCheckoutMounted] = React.useState(false);
  /*
    The Donate button that opened the checkout, so closing it puts the donor
    back there. Safari does not focus a button when it is clicked, so the
    dialog cannot learn it from `document.activeElement` (found by the WebKit
    e2e run, 2026-11-28: Escape left focus nowhere).
  */
  const checkoutTrigger = React.useRef<HTMLElement | null>(null);
  const openCheckout = React.useCallback((event?: React.MouseEvent<HTMLElement>) => {
    if (event?.currentTarget) checkoutTrigger.current = event.currentTarget;
    setCheckoutMounted(true);
    setCheckoutOpen(true);
  }, []);
  /*
    "Change" in the checkout. Opened from the card, focus simply goes back to
    the card's Donate. Opened from the phone's Donate bar (owner, 2026-12-03),
    the card is further up the page: it is brought into view with focus on its
    amounts, where the gift is changed.
  */
  const changeGift = React.useCallback(() => {
    const card = inlineCardRef.current;
    if (!card || !checkoutTrigger.current?.closest('[data-donate-bar]')) return false;
    bringCardIntoView(card, inlineAmountRef.current);
    return true;
  }, []);

  /**
   * Which way of giving the donor last chose to work in.
   *
   * ══════════════════════════════════════════════════════════════════════════
   * IT DOES NOT HIDE EITHER PANEL, AND THAT IS THE DESIGN.
   *
   * The approved layout shows "One-time donation" selected with the product
   * grid still on screen and products already in the basket — so the control
   * cannot be a filter. It is a JUMP: pressing a segment scrolls to that way of
   * giving and puts the cursor in it.
   *
   * That is also the only reading that leaves a hybrid donation reachable. A
   * filter would mean giving both products and an amount required finding a
   * toggle first, and most people would never discover they could.
   * ══════════════════════════════════════════════════════════════════════════
   */
  const [mode, setMode] = React.useState<'amount' | 'products'>('amount');
  const customInputId = React.useId();
  const productsRef = React.useRef<HTMLElement>(null);
  // The donation card renders twice — the desktop rail and, below `lg`, in the
  // page itself — so the first amount preset in each copy gets its own ref.
  const railAmountRef = React.useRef<HTMLButtonElement>(null);
  const inlineAmountRef = React.useRef<HTMLButtonElement>(null);
  // The in-page card below `lg`, watched by the phone's Donate bar.
  const inlineCardRef = React.useRef<HTMLDivElement>(null);

  const chooseMode = (next: 'amount' | 'products') => {
    setMode(next);

    if (next === 'products') {
      productsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    /*
      The panel's field when there is one (for campaigns without products);
      otherwise the first amount preset in whichever copy of the card is on screen.
      `offsetParent` is null for the copy inside a `display: none` rail, which is how
      the phone and desktop copies are told apart without asking for the viewport width.
    */
    const hasCustomPanel = showCustomAmountSection && campaign.products.length === 0;
    const field = hasCustomPanel
      ? document.getElementById(customInputId)
      : ([railAmountRef.current, inlineAmountRef.current].find(
          (preset) => preset !== null && preset.offsetParent !== null,
        ) ?? null);

    // `nearest` for the card's presets: they are already beside the reader, and
    // centring it would scroll the page away from what they were reading.
    field?.scrollIntoView({
      behavior: 'smooth',
      block: hasCustomPanel ? 'center' : 'nearest',
    });
    // Focused after the scroll, so the browser does not fight its own animation.
    window.setTimeout(() => field?.focus(), 350);
  };

  // Past its end date counts as finished: the checkout refuses it, so the
  // controls must not invite it. So does a campaign stopped at its goal
  // (2026-12-01: it said "still accepting donations" while the checkout
  // refused).
  const isEnded =
    campaign.status === 'completed' ||
    campaign.status === 'archived' ||
    campaign.donation?.state === 'ended';
  const closedState: ClosedState | null = isEnded
    ? 'ended'
    : campaign.donation?.state === 'goal-met'
      ? 'goal-met'
      : campaign.status === 'paused'
        ? 'paused'
        : null;
  const isPaused = closedState === 'paused';
  const isClosed = closedState === 'ended' || closedState === 'goal-met';

  const setQuantity = (productId: string, quantity: number) => {
    setQuantities((current) => ({ ...current, [productId]: Math.max(0, quantity) }));
  };

  /**
   * Raised, goal and donors, straight from the API's own computation when it
   * sent one, derived from the same two figures when it did not (the fixture
   * fallback carries no `progress`).
   */
  const progress: CampaignProgressFigures = React.useMemo(() => {
    const goal = campaign.progress?.goal ?? campaign.goalAmount;
    const raised = campaign.progress?.raised ?? campaign.amountRaised;
    return {
      goal,
      raised,
      percent: campaign.progress?.rawPercent ?? percentOf(raised, goal),
      donorCount: campaign.donorCount,
    };
  }, [campaign.progress, campaign.goalAmount, campaign.amountRaised, campaign.donorCount]);

  // From the record only (decision A6: `raised` moves on captured payments).
  const goalReached = !closedState && progress.goal > 0 && progress.raised >= progress.goal;

  const customPaise = React.useMemo(() => {
    const parsed = Number.parseFloat(customAmount);
    if (Number.isNaN(parsed) || parsed <= 0) return 0;
    return Math.round(parsed * 100);
  }, [customAmount]);

  const productLines = React.useMemo(
    () =>
      campaign.products
        .map((product) => ({ product, quantity: quantities[product.id] ?? 0 }))
        .filter((line) => line.quantity > 0),
    [campaign.products, quantities],
  );

  /**
   * The one implementation, shared with the server.
   *
   * `summary.type` is DERIVED from what is in the basket — 'custom', 'product'
   * or 'hybrid' — and is never something the donor picks. There is no mode
   * selector on this page because there is no mode: somebody who wants two kits
   * never types an amount, somebody who wants to give ₹500 never touches a
   * product, and the hybrid is what happens when they do both.
   */
  const summaryTotals: DonationSummary = React.useMemo(
    () =>
      summariseDonation(
        productLines.map((line) => ({
          campaignProductId: line.product.id,
          productId: line.product.id,
          productName: line.product.name,
          unitPrice: line.product.unitAmount,
          quantity: line.quantity,
        })),
        customPaise,
      ),
    [productLines, customPaise],
  );

  const total = summaryTotals.total;

  const belowMinimum = total > 0 && total < MINIMUM_AMOUNT;
  const canContinue = total > 0 && !belowMinimum && !isPaused && !isClosed;

  const checkoutSelection = React.useMemo(
    () => ({
      campaignSlug: campaign.slug,
      campaignTitle: campaign.title,
      items: productLines.map((line) => ({
        campaignProductId: line.product.id,
        quantity: line.quantity,
      })),
      customAmount: customPaise,
      // DISPLAY ONLY. The server recomputes this from database prices and its
      // figure is the one charged.
      displayTotal: total,
      // Display only, for the checkout's summary; never sent.
      lines: productLines.map((line) => ({
        name: line.product.name,
        quantity: line.quantity,
        amount: line.product.unitAmount * line.quantity,
      })),
      campaignImage: campaign.cover,
    }),
    [campaign.slug, campaign.title, campaign.cover, productLines, customPaise, total],
  );

  /*
    What the share buttons send: the campaign's title and its public address
    on this site (`siteConfig.url`), never the address bar's, so a shared link
    carries no query string or hash.
  */
  const share = React.useMemo(
    () => ({
      title: campaign.title,
      url: new URL(`/campaigns/${campaign.slug}`, siteConfig.url).toString(),
    }),
    [campaign.title, campaign.slug],
  );

  /*
    The same card in both places, progress and assurances included: on a phone
    it is the whole donation area, so it carries everything the rail does.
  */
  const renderSummary = (amountRef: React.Ref<HTMLButtonElement>) => (
    <CampaignDonationSummary
      amountRef={amountRef}
      productLines={productLines}
      customPaise={customPaise}
      onCustomAmountChange={setCustomAmount}
      customDisabled={isPaused || isClosed}
      total={total}
      minimum={MINIMUM_AMOUNT}
      belowMinimum={belowMinimum}
      canContinue={canContinue}
      onContinue={openCheckout}
      onQuantityChange={setQuantity}
      onRemoveProduct={(id) => setQuantity(id, 0)}
      onClearAll={() => {
        setQuantities({});
        setCustomAmount('');
      }}
      mode={mode}
      {...(campaign.products.length > 0 ? { onModeChange: chooseMode } : {})}
      progress={progress}
      presetAmounts={campaign.presetAmounts ?? undefined}
      {...(assurances ? { assurances } : {})}
      share={share}
    />
  );

  /*
    BELOW `lg`, THE CARD IS PART OF THE PAGE, and it scrolls away like
    everything else. Once it has scrolled out of view the phone's Donate bar
    (`MobileDonateBar`) offers the way back to it; the bar steps aside whenever
    any of the card is on screen, so it never covers the card or a field being
    typed in (the reason an always-on bar was removed before).

    WHERE IT SITS (owner, 2026-12-04, with a screenshot of the products above
    the card: "the place of the donation card should be first then product
    card"): with products, FIRST — the card, then the products, inside the
    `#give` anchor, so a "Donate now" link lands on the card on a phone (and,
    the card being hidden there, on the products from `lg`). Without products,
    after the "Choose an amount" panel, as before: that panel's field comes
    before the card's Donate button.
  */
  const cardFirst = campaign.products.length > 0;
  const renderInlineCard = (className: string) =>
    showSummary && !closedState ? (
      <>
        <div ref={inlineCardRef} className={cn(className, 'lg:hidden')}>
          {renderSummary(inlineAmountRef)}
        </div>
        <MobileDonateBar
          target={inlineCardRef}
          focusTarget={inlineAmountRef}
          total={total}
          // The card's own rule: an amount it would accept opens the checkout.
          onDonate={canContinue ? openCheckout : undefined}
        />
      </>
    ) : null;

  return (
    <div className={cn(donationColumns, className)}>
      <div className="min-w-0">
        {lead}

        {/*
          NOT TAKING DONATIONS: the reason, where the donation card would be
          (owner, 2026-11-19). Here in the page below `lg`; in the rail above it.
        */}
        {closedState ? (
          <CampaignClosedCard
            state={closedState}
            progress={progress}
            className={cn('mt-6 first:mt-0', showSummary && 'lg:hidden')}
          />
        ) : null}

        {goalReached ? (
          <Banner tone="success" title="Goal reached" className="mt-6 first:mt-0">
            Thank you to everyone who gave. This campaign is still accepting donations.
          </Banner>
        ) : null}

        {cardFirst ? (
          /*
            `id="give"` IS THE PAGE'S DONATE ANCHOR. Campaign cards, programme
            pages and receipts all link to `/campaigns/…#give`, and this is
            where they should land — on the way to give: the donation card on
            a phone (it comes first, above), the products from `lg`.
          */
          <div id="give" className="mt-6 scroll-mt-32 first:mt-0">
            {renderInlineCard('mb-6')}
            <section ref={productsRef} aria-labelledby="choose-products" className="scroll-mt-32">
              {/*
              NO VISIBLE TITLE (owner, 2026-12-04: the line under it first —
              "remove this text", choosing the sentence only — then "remove
              this text Choose how you want to help"). The products open the
              section. The heading stays for screen readers only, so the
              section (`#give`, the page's Donate anchor) keeps its name in the
              page's outline.
            */}
              <h2 id="choose-products" className="sr-only">
                Choose how you want to help
              </h2>

              {/*
              Two across only where two FIT. Each card lays its picture beside
              its facts, so it needs about 400px; beside the rail at `lg` the
              column is about 600px, and two cards there would crush the price
              into the stepper. Full width at `md`, with no rail, has room for
              two again.
            */}
              {/*
                ONE PARENT PANEL FOR THE PRODUCTS (owner, 2026-12-04, with a
                screenshot of the cards loose on the page: "products cards
                shpud be under the parrent card make the design good and align
                with design"). The panel of "Recent supporters" and the FAQs
                (AGENTS.md §11 items 57, 58): the surface, a hairline, 24px
                corners, a soft shadow, a marigold glow in its top corner. The
                cards sit inside it, 12px apart, with a little less padding on a
                phone so each keeps its room. The same `SectionPanel` since
                2026-12-04 (owner, of this panel beside the supporters': "make
                the same for here also"), its faint grid included.
              */}
              <SectionPanel className="p-3 sm:p-4 xl:p-5">
                <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  {campaign.products.map((product, index) => (
                    <li key={product.id}>
                      <CampaignProductCard
                        product={product}
                        quantity={quantities[product.id] ?? 0}
                        onQuantityChange={(next: number) => setQuantity(product.id, next)}
                        disabled={isPaused || isClosed}
                        /*
                      "Most needed" marks cards explicitly flagged as `isMostNeeded`.
                      If none are explicitly flagged, it defaults to the first product (index === 0).
                    */
                        featured={
                          campaign.products.some((p) => p.isMostNeeded)
                            ? Boolean(product.isMostNeeded)
                            : index === 0
                        }
                      />
                    </li>
                  ))}
                </ul>
              </SectionPanel>
            </section>
          </div>
        ) : null}

        {/* Other ways to support (only when campaign has no products) --------- */}
        {/* Not on a campaign that is not taking donations: a disabled field is no way to give. */}
        {showCustomAmountSection && campaign.products.length === 0 && !closedState ? (
          /*
            WITHOUT PRODUCTS, THIS IS THE PAGE'S DONATE ANCHOR. The cards'
            "Donate now", the programme pages and the section links all point
            at `#give` — the product grid when there is one, this panel when
            there is not — so a campaign with nothing to pick from still lands
            on the ask. It also takes the grid's place as where the page
            returns to from the checkout.
          */
          <section
            id={campaign.products.length === 0 ? 'give' : undefined}
            ref={campaign.products.length === 0 ? productsRef : undefined}
            aria-labelledby="custom-amount"
            className="card-standard mt-6 scroll-mt-32 rounded-xl p-4 first:mt-0 md:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <span aria-hidden="true" className="text-muted-foreground mt-0.5 shrink-0">
                  <Gift className="size-5" />
                </span>
                <div className="min-w-0">
                  <h2 id="custom-amount" className="text-body font-medium">
                    {campaign.products.length > 0 ? 'Other ways to support' : 'Choose an amount'}
                  </h2>
                  <p className="text-body-sm text-muted-foreground mt-0.5">
                    {campaign.products.length > 0
                      ? 'Can’t find what you need? Give any amount you choose and we’ll use it where it’s needed most.'
                      : 'Give any amount you choose to support this campaign.'}
                  </p>
                </div>
              </div>

              <div className="relative w-full sm:w-64">
                <label htmlFor={customInputId} className="sr-only">
                  Custom donation amount in rupees
                </label>
                <Input
                  prefix="₹"
                  id={customInputId}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  placeholder={
                    campaign.products.length > 0 ? 'Enter amount (optional)' : 'Enter amount'
                  }
                  value={customAmount}
                  disabled={isPaused || isClosed}
                  onChange={(event) => setCustomAmount(event.target.value)}
                  data-numeric=""
                />
              </div>
            </div>
          </section>
        ) : null}

        {/* Without products, the card follows the amount panel (see `renderInlineCard`). */}
        {cardFirst ? null : renderInlineCard('mt-6')}

        {children}
      </div>

      {showSummary ? (
        /* Desktop only: the card, sticky with everything in this column. */
        <StickyRail className="hidden lg:flex">
          {closedState ? (
            <CampaignClosedCard state={closedState} progress={progress} />
          ) : (
            renderSummary(railAmountRef)
          )}
        </StickyRail>
      ) : null}

      {checkoutMounted ? (
        <DonationCheckout
          selection={checkoutSelection}
          open={checkoutOpen}
          onOpenChange={setCheckoutOpen}
          offers80G={offers80G}
          returnFocusTo={checkoutTrigger}
          onChangeGift={changeGift}
        />
      ) : null}
    </div>
  );
}
