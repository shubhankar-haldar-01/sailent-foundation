import * as React from 'react';

import { cn } from '@sailent/ui';

/**
 * The campaign page's panel for a section of cards — "Recent supporters" and
 * the FAQs, one design for both (owner, 2026-12-04, of the FAQs: "the Recent
 * supporters crads … design should be in faq section also same").
 *
 * The surface with a hairline, 24px corners and a soft shadow; behind the
 * content, a faint grid that fades down the panel and a marigold glow in its
 * top corner (decoration, `aria-hidden`). Each card inside takes `PANEL_CARD`.
 * Shared here so the two sections cannot drift apart again.
 */
export function SectionPanel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'border-border bg-surface relative isolate overflow-hidden rounded-[1.5rem] border p-4 shadow-sm sm:p-6',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-50 [background-image:linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:linear-gradient(to_bottom,black,transparent_75%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_100%_0%,var(--highlight-soft),transparent_45%)]"
      />
      {children}
    </div>
  );
}

/**
 * A card inside the panel: a hairline, 16px corners, the surface fading to the
 * warm surface, a small shadow. A supporter's row and a FAQ question.
 */
export const PANEL_CARD =
  'border-border/80 from-surface to-surface-warm shadow-xs rounded-2xl border bg-gradient-to-br';
