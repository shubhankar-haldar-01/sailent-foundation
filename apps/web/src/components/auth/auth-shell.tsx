import * as React from 'react';

import { cn } from '@sailent/ui';

import { PageShell } from '@/components/layout/page-shell';
import { siteConfig } from '@/lib/site-config';

/**
 * The donor sign-in and sign-up pages' frame (owner, 2026-11-23: "remove the
 * image and make the login page modern and elegant"; the owner chose the
 * two-step card from three layouts).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * NO PICTURES. The welcome line and the tagline — the two things the owner
 * kept from the old welcome panel — and a single card; the card holds the
 * task, and a line under it offers the other page. The photograph, the
 * leaves and the waves are gone (no photo or illustration, at the owner's
 * word).
 *
 * NO LOGO, A DESIGNED WELCOME (owner, 2026-12-01, later the same day:
 * "remove the logo from the both page design this text"; chose "Big heading
 * + 3 pills"). The round mark added that morning is gone (the header carries
 * the logo). "Welcome to" is small and grey, "Sailent Foundation" large and
 * bold — two lines from `lg` — and the tagline is three soft pills, each led
 * by a dot: the system's shape for tags. Since the 2026-12-01 palette ("violet
 * leads", with yellow and orange) the name is set in the heading face and the
 * pills are violet, marigold and orange, one each.
 *
 * ONE SCREEN, NO SCROLLING (owner, 2026-12-01: "both login and signup screen
 * should be in same screen dont need to scroll"). Stacked, sign-up's three
 * fields could not fit a laptop window under the site header, so from `lg`
 * the welcome stands BESIDE the card instead of above it, both centred on
 * one line; on a phone it is the centred column it was, smaller. Every gap
 * is sized so that both pages, at both steps, end inside a 1280×720 window
 * (`apps/web/e2e/dashboard.spec.ts` measures it).
 *
 * The welcome is one phrase read as one, in two tones: "Welcome to" in the
 * muted ink, "Sailent Foundation" in the foreground.
 * ══════════════════════════════════════════════════════════════════════════
 */
export function AuthShell({
  children,
  footer,
}: {
  children: React.ReactNode;
  /** The line under the card: the way to the other page. */
  footer?: React.ReactNode;
}) {
  return (
    <PageShell className="py-4 sm:py-5 lg:py-4">
      <div className="mx-auto grid w-full max-w-[28.75rem] gap-5 lg:max-w-[62rem] lg:grid-cols-[minmax(0,1fr)_28.75rem] lg:items-center lg:gap-16">
        <AuthWelcome />
        <div>
          <div className="border-border/70 bg-surface shadow-elevated rounded-2xl border px-5 py-5 sm:px-8">
            {children}
          </div>
          {footer ? (
            <div className="text-muted-foreground mt-2.5 text-center text-[0.9375rem]">
              {footer}
            </div>
          ) : null}
        </div>
      </div>
    </PageShell>
  );
}

function AuthWelcome() {
  const words = siteConfig.tagline.split('•').map((word) => word.trim());
  // Tint, ink and dot per pill: the brand's three colours, in turn.
  const tones = [
    'bg-accent text-primary border-primary/15 [--dot:var(--color-primary)]',
    'bg-highlight-soft text-highlight-ink border-highlight/40 [--dot:var(--color-highlight-ink)]',
    'bg-action-soft text-action-ink border-action/25 [--dot:var(--color-action-ink)]',
  ];
  const [first, ...rest] = siteConfig.name.split(' ');

  return (
    <div className="text-center lg:text-left">
      <p className="tracking-[-0.03em]">
        <span className="text-muted-foreground block text-[1.0625rem] font-normal tracking-normal lg:text-[1.375rem]">
          Welcome to
        </span>
        {/* One line on a phone; from `lg` the two words stand one above the other. */}
        <span className="font-display text-foreground mt-1 block text-[clamp(1.875rem,1.4rem+1.6vw,2.25rem)] font-bold leading-[1.05] lg:mt-2 lg:text-[3.5rem]">
          <span className="lg:block">{first}</span>{' '}
          <span className="lg:block">{rest.join(' ')}</span>
        </span>
      </p>
      {/* The tagline as three soft pills, each led by a dot (owner, 2026-12-01). */}
      <ul className="mt-3 flex flex-wrap items-center justify-center gap-2 lg:mt-6 lg:justify-start">
        {words.map((word, index) => (
          <li
            key={word}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[0.8125rem] font-medium lg:px-3.5 lg:py-1.5 lg:text-[0.9375rem]',
              tones[index % tones.length],
            )}
          >
            <span aria-hidden="true" className="bg-(--dot) size-1.5 rounded-full" />
            {word}
          </li>
        ))}
      </ul>
    </div>
  );
}
