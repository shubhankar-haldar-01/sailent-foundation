import Image from 'next/image';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@sailent/ui';

import { PageShell } from '@/components/layout/page-shell';
import { BreadcrumbData } from '@/components/sections/breadcrumb-data';
import { HighlightStroke } from '@/components/sections/highlight-stroke';
import type { BannerPhoto } from '@/lib/page-banners';
import type { BreadcrumbEntry } from '@/lib/seo/structured-data';

interface PageBannerProps {
  /** The `id` of the h1, for `aria-labelledby`. */
  id: string;
  /** The page's place in the site, for search engines only (`BreadcrumbData`). */
  breadcrumbs: BreadcrumbEntry[];
  /** The tag above the headline: a few words, set in capitals, with its icon. */
  eyebrow: string;
  eyebrowIcon: LucideIcon;
  /**
   * The page's h1 as its two lines: the first in ink, the second in the
   * brand violet with the hand-drawn underline under its last word.
   */
  title: readonly [string, string];
  /** One short sentence about the page. */
  lead: React.ReactNode;
  /** The page's next steps: one main button and, at most, one outline button. */
  actions?: React.ReactNode;
  /** The photo (`getBannerPhotos`); only the first is shown. */
  photos: readonly BannerPhoto[];
  /**
   * A route's `loading.tsx`, before the photo is known: the words keep their
   * column and the photo's side stays plain ground, so nothing moves when the
   * page arrives.
   */
  photosLoading?: boolean;
  className?: string;
}

/**
 * The hero's buttons: pills, as the reference draws them: 48px from 1280px,
 * 40px from 1024px, 32px with 12px words below that; on a phone 28px with
 * 10px words and no icon (owner, 2026-12-05: "the buttons are little higher
 * size … make the smaller and also make sure the design of the button should
 * be align"), both the column's width, one under the other, their edges on
 * the headline's. From 640px until they fit side by side (1280px) they stay
 * one under the other at one width, the wider one's, so their edges line
 * up. 44px to touch on a touch screen. Pass it as each button's class.
 */
export const BANNER_BUTTON = [
  'rounded-full max-xl:h-10 max-xl:px-4 max-xl:text-sm',
  'max-lg:h-8 max-lg:gap-1.5 max-lg:px-3 max-lg:text-xs max-lg:[&_svg]:size-3.5',
  'max-sm:h-7 max-sm:w-full max-sm:px-2.5 max-sm:text-[0.625rem] max-sm:leading-none max-sm:[&_svg]:hidden',
  'pointer-coarse:max-lg:relative pointer-coarse:max-lg:touch-target',
].join(' ');

/** Each step of the entrance, so the words arrive in reading order. */
const rise = (delay: number) => ({ '--rise-delay': `${delay}ms` }) as React.CSSProperties;

/**
 * THE HERO OF THE INTERIOR PAGES, AS THE OWNER'S REFERENCE (owner, 2026-12-05,
 * with a reference banner: "except the hompage hero section i want the hero
 * section design like type so kindly implimentd"; chose "Bold like the
 * reference" and "Site colours"). Campaigns, Programs, Stories, Events, About,
 * Team, Blog and Contact; the homepage keeps its campaign slides.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE PHOTO IS THE WHOLE HERO; THE WORDS ARE ON IT (owner, 2026-12-05:
 * "remove the white background from hero section it should only the image
 * in full width"; chose "No shade at all" and "Inside the margins").
 *
 *   the photo    one, filling the hero — the full width of the page's
 *                content, 24px corners (16px on a phone) — with a black
 *                shade over its left side and bottom-left corner, behind
 *                the words, fading out to the right (owner, the same day,
 *                with a screenshot: "add these black shade in corner like
 *                this"); no fade or tint of the photo itself;
 *   the words    on its left side, in white: a marigold tag pill in
 *                capitals with an icon; the h1 in two lines, HEAVY (Poppins
 *                700 — these heroes only; every other title on the site
 *                stays at 400), both lines white, a marigold hand-drawn
 *                stroke under the last word (marigold letters did not hold
 *                on bright photos); one short
 *                sentence; the main button (violet) and one outline button
 *                (white). The letters keep a light shadow of their own.
 *
 * THE SHADE MAKES THE WORDS READ ON ANY PHOTO: the owner first chose no
 * shade ("No shade at all"), then asked for it, the same day.
 *
 * THE WORDS COVER 40% OF THE PHOTO, AT EVERY WIDTH (owner, 2026-12-05:
 * "its cover the hero section image almost 70 percent wide so make them in
 * 40 and text should less"). The words' column is 40% of the hero; on a
 * phone never under 152px, so a button's label still fits on a 320px
 * screen.
 * THE HEADLINE IS TWO ROWS, ALWAYS (owner, the same day: "this text from
 * the hero section should be in two rows only complete"): each of its two
 * lines is kept on one row (`whitespace-nowrap`) and the size follows the
 * column (`9.4cqi`, which fits the longest line), so on a phone it is about
 * 12–14px, 20px at 640px, 30px at 1024px, 44px at 1440px.
 * LESS TEXT ON A PHONE: the sentence is not shown below 640px (the tag, the
 * headline and the buttons are); from 640px it is 12px, 16px from 1024px,
 * 18px from 1280px.
 *
 * THE PHOTO IS DECORATION: `alt=""`, `aria-hidden`. The headline is one h1
 * whose two lines read as one sentence.
 * ══════════════════════════════════════════════════════════════════════════
 */
export function PageBanner({
  id,
  breadcrumbs,
  eyebrow,
  eyebrowIcon: EyebrowIcon,
  title,
  lead,
  actions,
  photos,
  className,
}: PageBannerProps) {
  const photo = photos[0];
  const [first, second] = title;
  // The stroke goes under the second line's last word.
  const cut = second.lastIndexOf(' ');
  const secondStart = cut === -1 ? '' : second.slice(0, cut + 1);
  const secondEnd = cut === -1 ? second : second.slice(cut + 1);

  return (
    <section aria-labelledby={id} data-page-banner="" className={cn('pt-4 sm:pt-6', className)}>
      <BreadcrumbData entries={breadcrumbs} />
      <PageShell>
        <div
          data-banner-card=""
          className={cn(
            // The photo is the whole hero (owner, 2026-12-05: "remove the white
            // background from hero section it should only the image in full
            // width"; chose "Inside the margins"), a black shade on its left.
            'relative isolate flex items-center overflow-hidden rounded-2xl sm:rounded-3xl',
            'min-h-[14rem] sm:min-h-[17rem] lg:min-h-[26rem] xl:min-h-[28rem]',
            // Until the photo arrives (a route's `loading.tsx`): a dark ground,
            // so the white words read the same.
            !photo && 'bg-[oklch(0.3_0.03_290)]',
          )}
        >
          {photo ? (
            <div
              aria-hidden="true"
              data-banner-photo=""
              className="pointer-events-none absolute inset-0 -z-10"
            >
              <Image
                src={photo.url}
                alt=""
                fill
                sizes="(min-width: 1400px) 1320px, 100vw"
                className="object-cover"
                priority
                fetchPriority="high"
              />
            </div>
          ) : null}

          {photo ? (
            /*
              The black shade (owner, 2026-12-05, with a screenshot: "add these
              black shade in corner like this … on every hero section image
              except homepage"): darkest at the left, behind the words, and
              gone by the right third, so the photo there stays as it is. A
              second, softer layer darkens the bottom-left corner under the
              buttons. On a phone the words run the hero's whole width, so the
              shade reaches further across.
            */
            <div
              aria-hidden="true"
              data-banner-shade=""
              className={cn(
                'pointer-events-none absolute inset-0 -z-10',
                'bg-[radial-gradient(ellipse_70%_80%_at_0%_100%,rgb(0_0_0/0.35),transparent_70%),linear-gradient(90deg,rgb(0_0_0/0.72)_0%,rgb(0_0_0/0.55)_45%,rgb(0_0_0/0.3)_80%,rgb(0_0_0/0.15)_100%)]',
                'sm:bg-[radial-gradient(ellipse_60%_80%_at_0%_100%,rgb(0_0_0/0.35),transparent_70%),linear-gradient(90deg,rgb(0_0_0/0.7)_0%,rgb(0_0_0/0.5)_35%,rgb(0_0_0/0.18)_62%,transparent_82%)]',
              )}
            />
          ) : null}

          <div
            data-banner-words=""
            className={cn(
              '@container w-[40%] min-w-[9.5rem] py-5 pl-4 pr-1 sm:min-w-0 sm:py-8 sm:pl-7 sm:pr-2 lg:py-12 lg:pl-12 lg:pr-4 xl:pl-14',
              // White words on the shaded side of the photo, with a light
              // shadow under the letters.
              'text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.45),0_2px_12px_rgb(0_0_0/0.3)]',
            )}
          >
            <p className="bg-highlight text-highlight-foreground rise-in lg:tracking-(--text-overline--letter-spacing) lg:text-overline inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.625rem] font-semibold uppercase leading-tight tracking-[0.06em] [text-shadow:none] lg:gap-2 lg:px-3.5 lg:py-1.5">
              <EyebrowIcon
                aria-hidden="true"
                className="size-3 shrink-0 lg:size-4"
                strokeWidth={2.25}
              />
              {eyebrow}
            </p>

            <h1
              id={id}
              className="font-product rise-in mt-2 text-[clamp(0.75rem,9.4cqi,3rem)] font-bold leading-[1.1] tracking-[-0.02em] sm:mt-3 sm:leading-[1.08] lg:mt-4"
              style={rise(60)}
            >
              <span className="block whitespace-nowrap">{first}</span>{' '}
              <span className="block whitespace-nowrap">
                {secondStart}
                <span className="relative inline-block">
                  {secondEnd}
                  <HighlightStroke strokeClassName="stroke-[2.5px] sm:stroke-[4px]" />
                </span>
              </span>
            </h1>

            <p
              className="lg:text-body rise-in xl:text-body-lg mt-3 hidden text-pretty text-xs font-medium leading-snug text-white/95 sm:block lg:mt-4 lg:leading-relaxed"
              style={rise(120)}
            >
              {lead}
            </p>

            {actions ? (
              <div
                className="rise-in mt-3.5 grid grid-cols-1 gap-1.5 [text-shadow:none] sm:mt-4 sm:w-max sm:gap-2 lg:mt-6 xl:flex xl:w-auto xl:flex-row xl:items-center xl:gap-3"
                style={rise(180)}
              >
                {actions}
              </div>
            ) : null}
          </div>
        </div>
      </PageShell>
    </section>
  );
}
