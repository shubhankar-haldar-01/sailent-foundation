import { cn } from '@sailent/ui';

/**
 * THE MARIGOLD HAND-DRAWN STROKE under a title's last word: the site's one
 * heading mark, drawn the same under the interior heroes' headline (owner,
 * 2026-12-05, `AGENTS.md` §11 item 59) and every section title (owner,
 * 2026-12-06, "Echo the hero", item 60).
 *
 * Place it inside a `relative inline-block` span around the word(s) it
 * underlines; it spans their width. Decoration only: hidden from assistive
 * technology, and the stroke keeps its thickness however wide it is stretched.
 */
export function HighlightStroke({ strokeClassName }: { strokeClassName: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 120 12"
      preserveAspectRatio="none"
      fill="none"
      className="text-highlight absolute -bottom-[0.16em] left-0 h-[0.18em] w-full"
    >
      <path
        d="M2 8.5C22 3 44 2.5 62 5c17 2.4 36 3 56-.5"
        stroke="currentColor"
        className={cn(strokeClassName)}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/**
 * A title with the stroke under its last word: under the last two when the
 * last is a short word ("Who runs it", "What we do"), so the mark is never a
 * dash under two letters. The words read exactly as given.
 */
export function StrokedText({ text, strokeClassName }: { text: string; strokeClassName: string }) {
  const words = text.trim().split(/\s+/);
  const last = words.at(-1) ?? '';
  const take = words.length > 1 && last.replace(/\W/g, '').length < 4 ? 2 : 1;
  const start = words.slice(0, -take).join(' ');
  const end = words.slice(-take).join(' ');

  return (
    <>
      {start ? `${start} ` : null}
      <span className="relative inline-block whitespace-nowrap">
        {end}
        <HighlightStroke strokeClassName={strokeClassName} />
      </span>
    </>
  );
}
