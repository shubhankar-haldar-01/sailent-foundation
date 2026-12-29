'use client';

import * as React from 'react';
import { ArrowRight } from 'lucide-react';

import { Button, formatCurrency } from '@sailent/ui';

/**
 * The phone's Donate bar (visual polish Phase 4, 2026-11-21).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * IT SHOWS ONLY WHILE THE DONATION CARD IS OUT OF VIEW.
 *
 * A bar fixed to the foot of a phone screen was removed once because it
 * covered the content and the focused control under it, and hid the basket
 * behind a tap. This one never sits over the card: it watches the in-page
 * card (`target`) and steps aside the moment any of it is on screen, so the
 * amount chips, the total and the card's own Donate button are never under
 * it.
 *
 * ITS ONE ACTION OPENS THE CHECKOUT (owner, 2026-12-03: "in mobile view when
 * we click it should open the form smoothly for the info for donation like
 * modal"): with an amount chosen on the card that the card's own Donate would
 * accept (`onDonate`), it opens the details form at once, as a bottom sheet,
 * for that gift; the form's "Change" brings the card back to choose another.
 * With nothing to give yet — no amount, or one under the minimum — it brings
 * the card into view and puts focus in it, as it always did. The amount is
 * still only ever chosen on the card (AGENTS.md §11 item 30).
 *
 * Below `lg` only (from `lg` the card is in the sticky side column), and
 * never for a campaign that is closed or paused (the caller does not render
 * it then).
 * ══════════════════════════════════════════════════════════════════════════
 */
export function MobileDonateBar({
  target,
  focusTarget,
  total,
  onDonate,
}: {
  /** The in-page donation card. */
  target: React.RefObject<HTMLElement | null>;
  /** Where focus goes when the card arrives (its first amount chip). */
  focusTarget?: React.RefObject<HTMLElement | null>;
  /** The basket total, in paise. */
  total: number;
  /**
   * Opens the checkout for the card's gift; given only while the card's own
   * Donate would accept it. Without it the bar brings the card into view.
   */
  onDonate?: (event: React.MouseEvent<HTMLElement>) => void;
}) {
  const [cardVisible, setCardVisible] = React.useState(true);

  React.useEffect(() => {
    const card = target.current;
    if (!card || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setCardVisible(Boolean(entry?.isIntersecting)),
      { threshold: 0 },
    );
    observer.observe(card);
    return () => observer.disconnect();
  }, [target]);

  // Room at the foot of the PAGE (footer included) below `lg`, so the bar
  // never hides the last lines when it shows over them.
  React.useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const narrow = window.matchMedia('(max-width: 63.999rem)');
    const apply = () => {
      document.body.style.paddingBottom = narrow.matches
        ? 'calc(5rem + env(safe-area-inset-bottom))'
        : '';
    };
    apply();
    narrow.addEventListener('change', apply);
    return () => {
      narrow.removeEventListener('change', apply);
      document.body.style.paddingBottom = '';
    };
  }, []);

  const label = total > 0 ? `Donate ${formatCurrency(total)}` : 'Donate';

  const goToCard = () => {
    if (target.current) bringCardIntoView(target.current, focusTarget?.current);
  };

  return (
    <div
      data-testid="mobile-donate-bar"
      data-donate-bar=""
      data-visible={!cardVisible}
      hidden={cardVisible}
      className="border-border bg-surface/95 supports-[backdrop-filter]:bg-surface/85 z-(--z-sticky) fixed inset-x-0 bottom-0 border-t px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md lg:hidden"
    >
      <Button
        type="button"
        variant="action"
        size="lg"
        fullWidth
        onClick={(event) => (onDonate ? onDonate(event) : goToCard())}
        // Opening the checkout, it is what it says: "Donate ₹500". Otherwise
        // it says where it goes — to the card, not to a payment — and
        // contains the visible words (WCAG 2.5.3).
        aria-label={onDonate ? undefined : `Go to the donation card: ${label}`}
      >
        {label}
        <ArrowRight aria-hidden="true" />
      </Button>
    </div>
  );
}

/**
 * Scroll the in-page donation card into view, clear of the sticky header, and
 * put focus in it (its first amount chip): the bar's way back to the card, and
 * the checkout's "Change" when the bar opened it.
 */
export function bringCardIntoView(card: HTMLElement, focusTarget?: HTMLElement | null) {
  const reduce =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Clear of the sticky header (64px) with a little air.
  const top = card.getBoundingClientRect().top + window.scrollY - 80;
  window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
  (focusTarget ?? card).focus({ preventScroll: true });
}
