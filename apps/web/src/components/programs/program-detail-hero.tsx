import Link from 'next/link';
import { ArrowDown, MapPin } from 'lucide-react';
import { Button } from '@sailent/ui';

import { PageShell } from '@/components/layout/page-shell';
import { MediaFrame } from '@/components/media/media-frame';
import { accentIcon } from '@/components/programs/program-icon';
import type { Program } from '@/lib/mock/types';

/**
 * A programme's header: what it is, where it works, and the way to its
 * campaigns, beside its own photograph.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * UNSLOPPED (owner, 2026-11-29: "yes" to the audit and direction — plain,
 * grounded, accountable; a government classroom on the site's paper-white and
 * green). In the inside pages' own language (`InteriorHero`): the small
 * "Program" badge, the display heading at 600, one line under it, one action.
 *   - No colour wash and no blurred blobs behind it, and no resting shadow on
 *     the photograph: the photograph is the one bright thing here.
 *   - EVERY WORD IS THE RECORD'S. The line under the title is the programme's
 *     tagline (or its short description); nothing is typed in here for one
 *     programme, and nothing is invented for another (decision A14).
 *   - THE SIGNATURE: the districts the programme works in, from its record, as
 *     one quiet line. Left out when the record names none.
 *   - "Explore campaigns" only when there are campaigns to scroll to.
 * ══════════════════════════════════════════════════════════════════════════
 */
export function ProgramDetailHero({
  program,
  hasCampaigns,
}: {
  program: Program;
  hasCampaigns: boolean;
}) {
  const line = program.tagline.trim() || program.shortDescription.trim();
  const places = program.locations
    .map((place) => [place.district, place.state].filter(Boolean).join(', '))
    .filter(Boolean);
  const Icon = accentIcon(program.accentIcon);

  return (
    <section aria-labelledby="program-title">
      <PageShell className="py-10 sm:py-12 lg:py-16">
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
          <div className="max-w-xl">
            <p className="bg-accent text-primary inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
              <Icon aria-hidden="true" className="size-3.5" />
              Program
            </p>
            <h1
              id="program-title"
              className="font-display text-display text-foreground mt-4 text-balance font-semibold"
            >
              {program.name}
            </h1>
            {line ? (
              <p className="text-body sm:text-body-lg text-muted-foreground mt-4 text-pretty leading-relaxed">
                {line}
              </p>
            ) : null}
            {places.length > 0 ? (
              <div className="text-body-sm text-muted-foreground mt-5 flex items-start gap-2">
                <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {/* One place a line on a phone, so a wrapped line never starts
                    with a separator; one line with dots between from `sm`. */}
                <ul
                  aria-label="Where it works"
                  className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:gap-x-2"
                >
                  {places.map((place, index) => (
                    <li key={place} className="whitespace-nowrap">
                      {index > 0 ? (
                        <span aria-hidden="true" className="mr-2 hidden sm:inline">
                          ·
                        </span>
                      ) : null}
                      {place}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {hasCampaigns ? (
              <div className="mt-8">
                <Button asChild variant="outline">
                  <Link href="#campaigns">
                    Explore campaigns
                    <ArrowDown aria-hidden="true" className="size-4" />
                  </Link>
                </Button>
              </div>
            ) : null}
          </div>

          <div className="border-border overflow-hidden rounded-2xl border">
            <MediaFrame
              media={program.cover}
              aspect="hero"
              priority
              rounded={false}
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="aspect-[4/3] w-full object-cover sm:aspect-[16/10]"
            />
          </div>
        </div>
      </PageShell>
    </section>
  );
}
