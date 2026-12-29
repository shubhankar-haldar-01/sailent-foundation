import { cn } from '@sailent/ui';

import { PageShell } from '@/components/layout/page-shell';
import { SectionTitle } from '@/components/sections/section-title';
import type { Program } from '@/lib/mock/types';

/**
 * "About this program": the programme's name at the top, then its description,
 * and the challenge and the approach beside it.
 *
 * THE NAME, CENTRED AT THE TOP OF THE CARD (owner, 2026-12-07, with a
 * screenshot of the card: "i want that program name in that card center top
 * with proper good design"): the site's section title — Poppins 600, the title
 * ink, the marigold stroke under the last word (`SectionTitle`, `AGENTS.md`
 * §11 item 60) — a step larger (`text-h2`, 24px on a phone to 30px), so it
 * leads "About this program" (24px) at every width; then a hairline across the
 * card, and the parts under it.
 *
 * THE THREE TITLES A STEP BOLDER (owner, 2026-12-07, with a screenshot of
 * them: "the titles About this program, The challenge, Our approach should be
 * little bolder"): "About this program" 400 → 500 at 24px, "The challenge" and
 * "Our approach" 500 → 600 at 20px — one step each, so the larger title stays
 * the lighter and the two read as one weight. The name above keeps the lead
 * by its stroke, its place and, from 640px, its size.
 *
 * IT IS THE PAGE'S H1 (`#program-title`): the same day the title above the
 * photograph was removed (owner: "remove the name from the top of the that
 * image"; `ProgramDetailHero`), so this is the only place the name is shown.
 * For the same reason the card is always drawn, with the name alone when the
 * record has none of the three parts — the page keeps its one h1.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * EVERY WORD IS THE RECORD'S (owner, 2026-11-29, the unslop audit). The text
 * used to be typed in here for Education and invented for any other programme
 * whose fields were empty ("Our … program focuses on ensuring that communities
 * have access to quality opportunities…"). Now each part is the admin's own
 * field — `description`, `problem`, `approach` — and a part with no text is
 * left out (decision A14); with none at all, the card holds the name alone
 * (it used to be left out entirely, before the name became the page's h1).
 *
 * One bordered card at rest, no shadow (DESIGN.md, "Only-What-Floats"), the
 * site's heading weight (600) and one reading size for all three texts. No icon
 * tiles: the two headings say what each part is.
 * ══════════════════════════════════════════════════════════════════════════
 */
export function ProgramAboutSection({ program }: { program: Program }) {
  const about = program.description?.trim() ?? '';
  const challenge = program.problem.trim();
  const approach = program.approach.trim();
  const sides = Boolean(challenge || approach);
  const both = Boolean(about) && sides;
  const parts = Boolean(about) || sides;

  return (
    <section aria-labelledby={parts ? 'program-about-heading' : 'program-title'}>
      {/* No top padding: the header's own bottom padding is the gap above. */}
      <PageShell className="pb-8 sm:pb-10 lg:pb-12">
        <div className="border-border bg-surface rounded-2xl border p-6 sm:p-8 lg:p-10">
          <SectionTitle as="h1" id="program-title" className="text-h2 wrap-break-word text-center">
            {program.name}
          </SectionTitle>

          {parts ? (
            <div
              data-program-about-body=""
              className={cn(
                'border-border mt-5 grid gap-8 border-t pt-6 sm:mt-6 sm:pt-8 lg:pt-10',
                both && 'lg:grid-cols-2 lg:gap-0',
              )}
            >
              <div className={cn(both && 'lg:border-border lg:border-r lg:pr-10')}>
                <h2 id="program-about-heading" className="text-h3 text-foreground font-medium">
                  About this program
                </h2>
                {about ? <Prose className="mt-4">{about}</Prose> : null}
                {!both && sides ? (
                  <div className="mt-6 space-y-6">
                    <Parts challenge={challenge} approach={approach} />
                  </div>
                ) : null}
              </div>

              {both ? (
                <div className="space-y-6 lg:pl-10">
                  <Parts challenge={challenge} approach={approach} />
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </PageShell>
    </section>
  );
}

function Parts({ challenge, approach }: { challenge: string; approach: string }) {
  return (
    <>
      {challenge ? (
        <div>
          <h3 className="text-h4 text-foreground font-semibold">The challenge</h3>
          <Prose className="mt-2">{challenge}</Prose>
        </div>
      ) : null}
      {approach ? (
        <div>
          <h3 className="text-h4 text-foreground font-semibold">Our approach</h3>
          <Prose className="mt-2">{approach}</Prose>
        </div>
      ) : null}
    </>
  );
}

/** The one reading size for all three texts, held to a reading measure. */
function Prose({ children, className }: { children: string; className?: string }) {
  return (
    <p
      className={cn(
        'text-body text-muted-foreground-strong max-w-[68ch] text-pretty leading-relaxed',
        className,
      )}
    >
      {children}
    </p>
  );
}
