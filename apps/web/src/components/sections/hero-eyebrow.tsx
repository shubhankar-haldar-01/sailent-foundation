import type { LucideIcon } from 'lucide-react';

import { cn } from '@sailent/ui';

/**
 * The inside pages' badge: a small green-tint pill with an icon and a word or
 * two (AGENTS.md §11 item 25). `InteriorHero` sets it above every inside
 * page's heading; the contact form sets it above its own.
 *
 * In a file of its own so a client component can use it without importing the
 * hero and everything the hero imports.
 */
export function HeroEyebrow({
  label,
  icon: Icon,
  onPhoto = false,
}: {
  label: string;
  icon?: LucideIcon;
  /** Over the photograph (the `overlay` hero from `lg`). */
  onPhoto?: boolean;
}) {
  return (
    <p
      className={cn(
        // Marigold, the highlight colour (owner, 2026-12-01).
        'bg-highlight-soft text-highlight-ink border-highlight/40 inline-flex w-fit items-center gap-1.5 self-start rounded-full border px-3 py-1 text-xs font-semibold',
        onPhoto && 'lg:bg-white/15 lg:text-white lg:ring-1 lg:ring-white/25 lg:backdrop-blur-sm',
      )}
    >
      {Icon ? <Icon aria-hidden="true" className="size-3.5" /> : null}
      {label}
    </p>
  );
}
