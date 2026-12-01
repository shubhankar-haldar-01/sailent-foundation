import { cn } from '@sailent/ui';

import { PageShell } from '@/components/layout/page-shell';
import type { Program } from '@/lib/mock/types';

/**
 * "About this program": the programme's description, and the challenge and
 * the approach beside it.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * EVERY WORD IS THE RECORD'S (owner, 2026-11-29, the unslop audit). The text
 * used to be typed in here for Education and invented for any other programme
 * whose fields were empty ("Our … program focuses on ensuring that communities
 * have access to quality opportunities…"). Now each part is the admin's own
 * field — `description`, `problem`, `approach` — and a part with no text is
 * left out (decision A14); with none at all, so is the section.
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
  if (!about && !challenge && !approach) return null;

  const sides = Boolean(challenge || approach);
  const both = Boolean(about) && sides;

  return (
    <section aria-labelledby="program-about-heading">
      {/* No top padding: the header's own bottom padding is the gap above. */}
      <PageShell className="pb-8 sm:pb-10 lg:pb-12">
        <div
          className={cn(
            'border-border bg-surface grid gap-8 rounded-2xl border p-6 sm:p-8 lg:p-10',
            both && 'lg:grid-cols-2 lg:gap-0',
          )}
        >
          <div className={cn(both && 'lg:border-border lg:border-r lg:pr-10')}>
            <h2 id="program-about-heading" className="text-h3 text-foreground font-semibold">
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
