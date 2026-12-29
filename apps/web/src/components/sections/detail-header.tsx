import { cn } from '@sailent/ui';

import { MediaFrame } from '@/components/media/media-frame';
import type { MediaRef } from '@/lib/mock/types';

/**
 * ══════════════════════════════════════════════════════════════════════════
 * THE HEADER OF EVERY DETAIL PAGE, AS THE CAMPAIGN PAGE'S (owner, 2026-12-06:
 * "just like campaign details page design like header fonts size and
 * placement like use whole widht etc same should be in every detail page";
 * chose programme, story, event and blog pages, and to remove the labels
 * above their titles).
 *
 *   1. The title first, nothing above it: Poppins 600 in the title ink,
 *      `clamp(18px, 5.4cqi, 32px)` of the column — 21.5px on a 430px phone,
 *      the owner's reference — each line taking every word that fits, lines
 *      1.25 apart on a phone and 1.1 from 1024px.
 *   2. The photograph across the column's whole width, INSIDE THE PAGE'S SIDE
 *      MARGINS AND ROUNDED ON A PHONE TOO, as on a laptop (owner, 2026-12-06:
 *      "in mobile view all the pages banner image design are not like desktop
 *      view the both side should free space desktop view like"; it ran edge
 *      to edge and square-cornered on a phone since 2026-12-05), the campaign's
 *      1000:567 shape; on a page without a side column, wider from 1024px
 *      (2.2:1), so a photograph the page's full width does not fill the screen.
 *   3. The facts under it, in a row: a muted icon, the value over its label;
 *      on a phone the first at the left edge and the last at the right.
 *
 * Wrap the three in an element with `@container`, so the title is sized to
 * the column. The campaign page (`campaign-hero.tsx`) uses the same parts.
 * ══════════════════════════════════════════════════════════════════════════
 */
export const DETAIL_TITLE_CLASS =
  'text-title-ink text-wrap text-[clamp(1.125rem,5.4cqi,2rem)] font-semibold leading-tight tracking-[-0.02em] lg:leading-[1.1]';

export function DetailTitle({
  id,
  children,
  className,
}: {
  id?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <h1 id={id} className={cn(DETAIL_TITLE_CLASS, className)}>
      {children}
    </h1>
  );
}

export function DetailPhoto({
  media,
  sizes,
  wide = false,
  decorative = false,
  focus,
  className,
}: {
  media: MediaRef;
  sizes: string;
  /** A page with no side column: wider from 1024px. */
  wide?: boolean;
  /**
   * The campaign's photo is decoration beside a title that says what it is
   * (`alt=""`); elsewhere the photo keeps the words written for it.
   */
  decorative?: boolean;
  focus?: string;
  className?: string;
}) {
  return (
    <MediaFrame
      media={decorative ? { ...media, alt: '' } : media}
      aspect="square"
      priority
      focus={focus}
      // Inside the page's side margins and rounded at every width, as on a laptop.
      className={cn('mt-5 aspect-[1000/567] rounded-xl', wide && 'lg:aspect-[2.2/1]', className)}
      sizes={sizes}
    />
  );
}

/**
 * The facts row. One row at every width; one that does not fit wraps under
 * the first. On a phone the facts take the corners (owner, 2026-12-06, of the
 * campaign page: "in mobile view this text should be in the corner").
 */
export function DetailFacts({
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLUListElement>) {
  return (
    <ul
      className={cn(
        'mt-5 flex flex-row flex-wrap items-center gap-x-3 gap-y-3 max-md:justify-between sm:gap-x-8 xl:gap-x-0',
        className,
      )}
      {...props}
    >
      {children}
    </ul>
  );
}

/**
 * One fact: a muted icon, then the value over its label. The rule between
 * facts appears from `xl`, the first width where a row always fits.
 */
export function DetailFact({
  icon: Icon,
  value,
  label,
}: {
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  value: React.ReactNode;
  label: React.ReactNode;
}) {
  return (
    <li className="xl:border-border flex items-center gap-3 xl:pr-8 xl:[&:not(:first-child)]:border-l xl:[&:not(:first-child)]:pl-8">
      <Icon className="text-muted-foreground size-5 shrink-0" aria-hidden={true} />
      <span className="min-w-0">
        <span data-numeric="" className="text-body-sm block font-semibold">
          {value}
        </span>
        <span className="text-caption text-muted-foreground block">{label}</span>
      </span>
    </li>
  );
}
