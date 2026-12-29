import { cn } from '@sailent/ui';

import { StrokedText } from '@/components/sections/highlight-stroke';

export const SECTION_TITLE_CLASS =
  'font-display text-section tracking-(--text-section--letter-spacing) text-title-ink text-balance pb-[0.2em] font-semibold';

/**
 * THE LINE UNDER A SECTION TITLE, ONE SIZE EVERYWHERE (owner, 2026-12-06, of
 * "Stories from the ground" and its line on a phone: "the co header content
 * are look same size font it should lesser size … it should look good in
 * mobile and desktop or any device"): 14px on a phone and a tablet, 16px from
 * 1024px, so the title is always clearly the larger (18 over 14 on a phone,
 * 21 over 14 at 768px, 23–28 over 16 on a laptop). Size only: the colour is
 * the caller's.
 */
export const SECTION_LEAD_SIZE = 'text-body-sm lg:text-body';

/** Thinner than the hero's stroke, as the title is smaller (18–28px). */
export const SECTION_STROKE_CLASS = 'stroke-[2px] lg:stroke-[2.5px]';

/**
 * THE SECTION TITLE, ONE LOOK ON EVERY PAGE (owner, 2026-12-06: "the section
 * heading should be look good and modern becuse curently its basic … make them
 * moodern adn align with website design"; chose "Echo the hero" and
 * "Semibold 600"; `AGENTS.md` §11 item 60).
 *
 *   - Poppins 600 at the section size (`text-section`, 18px on a phone to
 *     28px; 26–34px until the owner's reference of the same day: "too bold
 *     and the font size is little bigger" — at the smaller size the 600
 *     matches the reference's stroke), tight tracking — a step under the
 *     interior heroes' 700. It replaces the regular (400) weight of 2026-12-04.
 *   - The marigold hand-drawn stroke under the last word (the last two when
 *     the last is short), the same mark as the heroes' headline.
 *   - In `--title-ink`, #303030 (owner, 2026-12-06: "#303030 use this color
 *     code for the header and co header"; the foreground in dark mode), no
 *     second colour: the stroke is the one accent.
 *   - The stroke hangs below the last line, so the title keeps a little room
 *     under it (`pb-[0.2em]`) and nothing that follows touches it.
 *
 * Every section title is this, or `SectionHeading` / the homepage's
 * `SectionHead`, which use it. The colour is the title ink unless the caller
 * sets another (`text-white` on a violet band).
 */
export function SectionTitle({
  id,
  children,
  className,
  as: Tag = 'h2',
}: {
  id?: string;
  /** The words, as plain text: the stroke goes under the last of them. */
  children: string;
  className?: string;
  /** `p` only for a loading placeholder that stands in for the real heading. */
  as?: 'h1' | 'h2' | 'h3' | 'p';
}) {
  return (
    <Tag id={id} className={cn(SECTION_TITLE_CLASS, className)}>
      <StrokedText text={children} strokeClassName={SECTION_STROKE_CLASS} />
    </Tag>
  );
}
