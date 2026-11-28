import * as React from 'react';

import { PageShell } from '@/components/layout/page-shell';
import { siteConfig } from '@/lib/site-config';

/**
 * The donor sign-in and sign-up pages' frame (owner, 2026-11-23: "remove the
 * image and make the login page modern and elegant"; the owner chose the
 * two-step card from three layouts).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * ONE CALM COLUMN, NO PICTURES. The welcome line and the tagline — the two
 * things the owner kept from the old welcome panel — sit above a single card;
 * the card holds the task, and a line under it offers the other page. The
 * photograph, the leaves and the waves are gone (no photo or illustration, at
 * the owner's word), and with them the logo block: the header already carries
 * the logo.
 *
 * The welcome is part of the display heading, in two tones, rather than a
 * small label above it: "Welcome to" in the muted ink, "Sailent Foundation"
 * in the foreground, one phrase read as one.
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
    <PageShell className="py-10 sm:py-12 lg:py-14">
      <div className="mx-auto w-full max-w-[28.75rem]">
        <AuthWelcome />
        <div className="border-border/70 bg-surface shadow-elevated mt-8 rounded-2xl border px-6 py-7 sm:px-10 sm:pb-9 sm:pt-8">
          {children}
        </div>
        {footer ? (
          <div className="text-muted-foreground mt-6 text-center text-[0.9375rem]">{footer}</div>
        ) : null}
      </div>
    </PageShell>
  );
}

function AuthWelcome() {
  const words = siteConfig.tagline.split('•').map((word) => word.trim());

  return (
    <div className="text-center">
      <p className="text-[clamp(1.875rem,1.5rem+1.25vw,2.375rem)] font-semibold leading-[1.1] tracking-[-0.03em]">
        <span className="text-muted-foreground block font-normal">Welcome to</span>
        <span className="text-foreground block">{siteConfig.name}</span>
      </p>
      <p className="text-muted-foreground mt-3 flex flex-wrap items-center justify-center gap-x-2 text-[0.9375rem]">
        {words.map((word, index) => (
          <React.Fragment key={word}>
            {index > 0 ? (
              <span aria-hidden="true" className="text-primary">
                •
              </span>
            ) : null}
            <span>{word}</span>
          </React.Fragment>
        ))}
      </p>
    </div>
  );
}
