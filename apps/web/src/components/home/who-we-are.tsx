import Link from 'next/link';
import { ArrowRight, Cog, GraduationCap, Heart, PawPrint, Sprout, Users } from 'lucide-react';

import { cn } from '@sailent/ui';
import { MediaFrame } from '@/components/media/media-frame';
import { PageShell } from '@/components/layout/page-shell';
import { localMedia } from '@/lib/media/public-asset';

/**
 * 6 Impact program focus areas matching the approved design specification.
 */
/*
  The discs cycle the brand's three colours, violet, marigold and orange
  (owner, 2026-12-01: "yellow, voilet, orange"), each a soft tint with its
  ink-strength mark. They were blue, violet, green and near-black, which read
  as four unrelated colours.
*/
const IMPACT_PROGRAMS = [
  {
    icon: GraduationCap,
    text: 'Provide access to quality education',
    discClass: 'bg-accent text-primary',
  },
  {
    icon: Heart,
    text: 'Support healthcare and nutrition',
    discClass: 'bg-highlight-soft text-highlight-ink',
  },
  {
    icon: Sprout,
    text: 'Respond to natural disasters',
    discClass: 'bg-action-soft text-action-ink',
  },
  {
    icon: Users,
    text: 'Empower women and youth',
    discClass: 'bg-accent text-primary',
  },
  {
    icon: Cog,
    text: 'Promote sustainable livelihoods',
    discClass: 'bg-highlight-soft text-highlight-ink',
  },
  {
    icon: PawPrint,
    text: 'Care for animals and the environment',
    discClass: 'bg-action-soft text-action-ink',
  },
];

/**
 * Who we are & What we do section.
 *
 * 100% precision match to the approved visual reference:
 * - Prominent white rounded container card with gentle elevation.
 * - 3-column layout:
 *   1. Left: "ABOUT US ——" eyebrow, "Who we are" heading (with orange "Are"), description, and blue pill button.
 *   2. Center: Primary classroom photograph with top-right radiating orange sunburst rays.
 *   3. Right: "OUR IMPACT ——" eyebrow, "What we do" heading (with orange "Do"), description, 6 program focus items with tinted icon discs, and "Explore our programs →" link.
 */
export function WhoWeAre() {
  return (
    <section
      aria-labelledby="who-we-are-title"
      className="bg-background border-border dark:bg-background relative overflow-hidden border-b py-8 sm:py-10 lg:py-14"
    >
      <PageShell>
        {/* Main White Rounded Card Container */}
        <div className="border-border bg-surface dark:border-border dark:bg-surface shadow-elevated relative mx-auto w-full rounded-[28px] border p-6 sm:rounded-[36px] sm:p-8 md:p-10 lg:p-12">
          <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr_1.1fr] lg:items-center lg:gap-8 xl:gap-10">
            {/* ─────────────────────────────────────────────────────────────
                LEFT COLUMN: Who we are
                ───────────────────────────────────────────────────────────── */}
            <div className="flex flex-col items-start">
              {/* Eyebrow */}
              <div className="mb-2.5 flex items-center gap-2.5">
                <span className="text-primary text-xs font-extrabold uppercase tracking-[0.2em] sm:text-[13px]">
                  ABOUT US
                </span>
              </div>

              {/* Heading */}
              <h2
                id="who-we-are-title"
                className="font-display text-foreground text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-[38px] xl:text-[42px]"
              >
                Who we are
              </h2>

              {/* Description */}
              <p className="text-foreground mt-4 text-sm font-normal leading-relaxed sm:text-[15px] lg:text-base">
                Sailent Foundation is a non-profit organization working towards a kinder, fairer and
                more inclusive society. We collaborate with communities and partners to create
                sustainable change in education, healthcare, food, disaster relief, livelihoods and
                animal welfare.
              </p>

              {/* Blue Pill Action Button */}
              <Link
                href="/about"
                className="bg-primary text-primary-foreground hover:bg-primary-hover mt-7 inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-bold shadow-md transition-all duration-200 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 sm:text-base"
              >
                <span>Learn more about us</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>

            {/* ─────────────────────────────────────────────────────────────
                CENTER COLUMN: Photograph with Sunburst Rays
                ───────────────────────────────────────────────────────────── */}
            <div className="relative mx-auto w-full max-w-sm sm:max-w-md lg:max-w-none">
              {/* 3 Radiating Orange Sunburst Rays at Top-Right */}
              <div
                className="absolute -right-2 -top-4 z-10 flex items-end gap-1.5 sm:-right-3 sm:-top-5"
                aria-hidden="true"
              >
                <span className="bg-primary h-3.5 w-1.5 -rotate-[30deg] rounded-full" />
                <span className="bg-primary h-5 w-1.5 rounded-full" />
                <span className="bg-primary h-3.5 w-1.5 rotate-[30deg] rounded-full" />
              </div>

              {/* Clean Framed Photograph */}
              <div className="border-border shadow-elevated overflow-hidden rounded-2xl border sm:rounded-[26px]">
                <MediaFrame
                  media={localMedia(
                    'community-classroom',
                    'Students outside their classroom holding a slate',
                  )}
                  aspect="landscape"
                  rounded={false}
                  sizes="(max-width: 1024px) 90vw, 420px"
                />
              </div>
            </div>

            {/* ─────────────────────────────────────────────────────────────
                RIGHT COLUMN: What we do & Impact Focus Areas
                ───────────────────────────────────────────────────────────── */}
            <div className="flex flex-col items-start">
              {/* Eyebrow */}
              <div className="mb-2.5 flex items-center gap-2.5">
                <span className="text-primary text-xs font-extrabold uppercase tracking-[0.2em] sm:text-[13px]">
                  OUR IMPACT
                </span>
              </div>

              {/* Heading */}
              <h2 className="font-display text-foreground text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-[38px] xl:text-[42px]">
                What we do
              </h2>

              {/* Description */}
              <p className="text-foreground mt-4 text-sm font-normal leading-relaxed sm:text-[15px] lg:text-base">
                We design and implement impactful programs that address real needs on the ground.
              </p>

              {/* 6 Program Focus Areas with Colored Icon Discs */}
              <ul className="mt-5 space-y-3 sm:space-y-3.5" aria-label="Our impact programs">
                {IMPACT_PROGRAMS.map((item) => (
                  <li key={item.text} className="flex items-center gap-3.5">
                    <span
                      className={cn(
                        'grid size-8 shrink-0 place-items-center rounded-full sm:size-9',
                        item.discClass,
                      )}
                    >
                      <item.icon
                        className="sm:size-4.5 size-4"
                        strokeWidth={2.3}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="text-foreground text-sm font-semibold sm:text-[15px]">
                      {item.text}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Explore our programs Link */}
              <div className="mt-6">
                <Link
                  href="/programs"
                  className="text-primary hover:text-primary-hover group inline-flex items-center gap-2 text-sm font-bold transition-colors hover:underline sm:text-[15px]"
                >
                  <span>Explore our programs</span>
                  <ArrowRight
                    className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transform-none"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </PageShell>
    </section>
  );
}
