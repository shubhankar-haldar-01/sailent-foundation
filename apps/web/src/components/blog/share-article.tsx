'use client';

import { Link2 } from 'lucide-react';
import { toast } from '@sailent/ui';

import { FacebookGlyph, WhatsAppLogo, XLogo } from '@/components/layout/social-icons';

/**
 * The share bar at the end of an article (owner, 2026-11-29, with a reference
 * image: "make the share blog design like that"; AGENTS.md §11 item 32): a
 * rounded panel, "Share this article" on the left and round white buttons on
 * the right — Facebook, X, WhatsApp and Copy link (no LinkedIn: owner,
 * 2026-11-29, "remove the linkedin icon"). It replaces the
 * single quiet Share button of 2026-11-27.
 *
 * PLAIN LINKS, NO THIRD-PARTY SCRIPTS. Each network button is an ordinary link
 * to that network's own share page, opened in a new tab so the article stays
 * where it is; nothing is loaded from the networks and nothing is counted.
 * They work with JavaScript off. Only Copy link needs it.
 *
 * `url` is the article's canonical address (the server's `canonicalUrl`), so
 * what is shared is the public address with no query string or hash. Copy link
 * copies THIS page's own origin and path, as the Share button did, so it is
 * right on whichever host the reader is on.
 *
 * The icons are the brand green on the site's surface — not each network's own
 * colour — and fill green under the pointer. 44px targets.
 */
const ROUND =
  'bg-surface text-primary border-border flex size-11 items-center justify-center rounded-full border shadow-sm ' +
  'transition-[translate,box-shadow,background-color,border-color,color] duration-(--duration-base) ease-(--ease-out-soft) ' +
  'hover:bg-primary hover:text-primary-foreground hover:border-primary hover:shadow-md motion-safe:hover:-translate-y-0.5 ' +
  'focus-visible:outline-ring focus-visible:outline-2 focus-visible:outline-offset-2';

export function shareTargets(title: string, url: string) {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  return [
    {
      name: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
      Icon: FacebookGlyph,
    },
    { name: 'X', href: `https://x.com/intent/post?text=${t}&url=${u}`, Icon: XLogo },
    // The title and the address as one message, as the event card sends it.
    {
      name: 'WhatsApp',
      href: `https://api.whatsapp.com/send?text=${t}%20${u}`,
      Icon: WhatsAppLogo,
    },
  ] as const;
}

export function ShareArticle({ title, path, url }: { title: string; path: string; url: string }) {
  async function copy() {
    const own = new URL(path, window.location.origin).toString();
    try {
      await navigator.clipboard.writeText(own);
      toast.copied('Link copied');
    } catch {
      // The clipboard is blocked: show the link itself to copy by hand.
      toast.info('Copy this link to share', { description: own, duration: 10_000 });
    }
  }

  return (
    <div
      role="group"
      aria-labelledby="share-article"
      data-share-bar=""
      className="border-border bg-surface-sunken/70 flex flex-col gap-4 rounded-[1.25rem] border p-5 sm:flex-row sm:items-center sm:justify-between sm:py-4 sm:pl-6 sm:pr-4"
    >
      <p id="share-article" className="text-body-lg text-foreground font-semibold">
        Share this article
      </p>
      <ul className="flex flex-wrap items-center gap-2.5">
        {shareTargets(title, url).map(({ name, href, Icon }) => (
          <li key={name}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Share on ${name} (opens in a new tab)`}
              className={ROUND}
            >
              <Icon className="size-[1.125rem]" />
            </a>
          </li>
        ))}
        <li>
          <button
            type="button"
            aria-label="Copy link"
            onClick={() => void copy()}
            className={ROUND}
          >
            <Link2 aria-hidden="true" className="size-[1.125rem]" />
          </button>
        </li>
      </ul>
    </div>
  );
}
