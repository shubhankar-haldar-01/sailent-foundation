import { PageShell } from '@/components/layout/page-shell';
import { DetailPhoto } from '@/components/sections/detail-header';
import type { Program } from '@/lib/mock/types';

/**
 * A programme's header: its photograph across the page, and nothing above or
 * under it.
 *
 * NO TITLE ABOVE THE PHOTOGRAPH (owner, 2026-12-07, with a screenshot of
 * "Healthcare" over its photo: "remove the name from the top of the that
 * image"). The name is the h1 at the top of the About card under it
 * (`ProgramAboutSection`), centred, since the same day. THE PROGRAMME PAGE'S
 * EXCEPTION to `AGENTS.md` §11 item 63 (every detail page opening with its
 * title above the photo, owner, 2026-12-06): the campaign, story, event and
 * blog pages keep theirs. The photograph starts where the title did, 24px
 * under the site header (32px from 1024px).
 *
 * The photograph is the campaign page's (`DetailPhoto`, owner, 2026-12-06:
 * "just like campaign details page design … use whole widht"): the page's full
 * width, wider from 1024px as the page has no side column, rounded, with the
 * words written for it. Nothing under it: no tagline (owner, 2026-12-06) and no
 * "Explore campaigns" button (owner, 2026-12-07: "remove this button from the
 * programm detail page"); the campaigns are further down the page.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * UNSLOPPED (owner, 2026-11-29: "yes" to the audit and direction — plain,
 * grounded, accountable; a government classroom on the site's paper-white and
 * green).
 *   - No colour wash and no blurred blobs behind it, and no resting shadow on
 *     the photograph: the photograph is the one bright thing here.
 *   - EVERY WORD IS THE RECORD'S: nothing is typed in here for one programme,
 *     and nothing is invented for another (decision A14). The line that was the
 *     programme's tagline (or short description) is gone (owner, 2026-12-06).
 *   - NO LIST OF PLACES (owner, 2026-12-06, with a screenshot of the line
 *     "Bastar, Chhattisgarh · Ranchi, Jharkhand": "i dont want mention these
 *     data here in program details page its not necesarry"). The districts
 *     stay in the programme's record; the page does not show them.
 * ══════════════════════════════════════════════════════════════════════════
 */
export function ProgramDetailHero({ program }: { program: Program }) {
  return (
    <div data-program-photo="">
      <PageShell className="@container pb-8 pt-6 sm:pb-10 lg:pb-12 lg:pt-8">
        <DetailPhoto
          media={program.cover}
          wide
          sizes="(max-width: 1024px) 100vw, 1320px"
          // No title above it: the page's own top padding is the gap.
          className="mt-0"
        />
      </PageShell>
    </div>
  );
}
