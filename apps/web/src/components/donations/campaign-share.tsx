'use client';

import * as React from 'react';
import { Instagram } from 'lucide-react';
import { cn, toast } from '@sailent/ui';

import { FacebookGlyph, WhatsAppLogo } from '@/components/layout/social-icons';

/**
 * Share this campaign: WhatsApp, Facebook and Instagram, as round buttons
 * (owner, 2026-12-02, with a screenshot of the donation card: "instead of the
 * Share campaign it should be the icon for share campaign whatsapp, facebook,
 * insta"). It replaces the single "Share campaign" pill.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * WHATSAPP AND FACEBOOK ARE PLAIN LINKS to each network's own share page,
 * opened in a new tab, as on the blog's share bar (`share-article.tsx`): no
 * third-party script, frame or counter is loaded, and they work without
 * JavaScript. The link shared is the campaign's public address.
 *
 * INSTAGRAM HAS NO SHARE LINK. Instagram offers websites no way to post a
 * link for someone, so its button does what can be done: on a phone, it opens
 * the phone's own share sheet, which lists Instagram when the app is
 * installed; elsewhere (or if that sheet is unavailable) it copies the link
 * and says to paste it into Instagram.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * The icons are the brand colour on the surface, never the networks' own
 * colours, and the brand fill sweeps in from the left under the pointer
 * (`sweep-fill`), as on every bordered button. 44px targets.
 */
const ROUND =
  'bg-surface text-primary border-border flex size-11 items-center justify-center rounded-full border shadow-sm ' +
  'sweep-fill transition-all duration-300 ease-(--ease-out-soft) motion-reduce:transition-none ' +
  'hover:shadow-md motion-safe:hover:-translate-y-0.5 ' +
  'focus-visible:outline-ring focus-visible:outline-2 focus-visible:outline-offset-2';

export function campaignShareLinks(title: string, url: string) {
  const t = encodeURIComponent(title);
  const u = encodeURIComponent(url);
  return {
    // The title and the address as one message, as the blog and event cards send it.
    whatsapp: `https://api.whatsapp.com/send?text=${t}%20${u}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
  };
}

export function CampaignShare({
  title,
  url,
  className,
}: {
  /** The campaign's title, sent with the link on WhatsApp. */
  title: string;
  /** The campaign's public address. */
  url: string;
  className?: string;
}) {
  const labelId = React.useId();
  const links = campaignShareLinks(title, url);

  const shareToInstagram = async () => {
    const phone = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    if (phone && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url });
      } catch {
        // Closing the share sheet rejects; that is not an error to report.
      }
      return;
    }

    try {
      await navigator.clipboard.writeText(url);
      toast.success('Campaign link copied', {
        description: 'Open Instagram and paste it into a story, post or message.',
      });
    } catch {
      // The clipboard is blocked: show the link itself to copy by hand.
      toast.info('Copy this link to share on Instagram', { description: url, duration: 10_000 });
    }
  };

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      data-campaign-share=""
      className={cn('flex items-center justify-center gap-3', className)}
    >
      {/* "Share" on screen (2026-12-02, "Clean and focused"); the full name for screen readers. */}
      <p id={labelId} className="text-body-sm text-foreground/85 font-semibold">
        Share<span className="sr-only"> this campaign</span>
      </p>
      <ul className="flex items-center gap-2">
        <li>
          <a
            href={links.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Share on WhatsApp (opens in a new tab)"
            className={ROUND}
          >
            <WhatsAppLogo className="size-[1.125rem]" />
          </a>
        </li>
        <li>
          <a
            href={links.facebook}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Share on Facebook (opens in a new tab)"
            className={ROUND}
          >
            <FacebookGlyph className="size-[1.125rem]" />
          </a>
        </li>
        <li>
          <button
            type="button"
            aria-label="Share on Instagram"
            onClick={() => void shareToInstagram()}
            className={ROUND}
          >
            <Instagram aria-hidden="true" className="size-[1.125rem]" strokeWidth={2} />
          </button>
        </li>
      </ul>
    </div>
  );
}
