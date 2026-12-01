import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { Button } from '@sailent/ui';

import { MediaFrame } from '@/components/media/media-frame';
import { PageShell } from '@/components/layout/page-shell';
import { publicAssetExists } from '@/lib/media/public-asset';

/**
 * Supplied hero banner creatives for desktop and mobile viewports.
 *
 * Resolved at module load via `publicAssetExists`. If unavailable, falls back
 * to a deterministic placeholder.
 */
const HERO_PHOTO_DESKTOP = '/images/hero-banner-desktop.webp';
const HERO_PHOTO_MOBILE = '/images/hero-banner-mobile.webp';

const hasHeroDesktop = publicAssetExists(HERO_PHOTO_DESKTOP);
const hasHeroMobile = publicAssetExists(HERO_PHOTO_MOBILE);

/**
 * Homepage hero: the photograph beside one clear message and one main action
 * (visual polish Phase 4, owner 2026-11-21).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE HEADLINE IS LIVE TEXT NOW.
 *
 * The supplied banners have the headline drawn into the picture (orange
 * words on a navy wash), so it could not follow the type, the colours, dark
 * mode or a translation. There is no clean version of the photograph, so the
 * frame CROPS to the photograph's side of the banner (`object-left` in a
 * narrower frame) and the words are set beside it in Inter: the headline, one
 * supporting line, and one orange "Donate now" — the page's single primary
 * call to action (§11 item 12). On a phone the photograph sits above them.
 *
 * No strip under it (owner, 2026-11-29: "remove this section"): the line of
 * four supporter photographs and "N lives already impacted across India" is
 * gone. The figure is still on the page, in "Our impact" (`ImpactStats`).
 * ══════════════════════════════════════════════════════════════════════════
 */
export function HeroSection() {
  const photo = hasHeroDesktop ? HERO_PHOTO_DESKTOP : hasHeroMobile ? HERO_PHOTO_MOBILE : null;

  return (
    <section aria-labelledby="hero-title" className="relative pt-4 sm:pt-6">
      <PageShell>
        <div className="bg-brand-900 shadow-elevated grid overflow-hidden rounded-[1.25rem] md:grid-cols-2">
          {/* The photograph, cropped to its own side of the banner. */}
          {/*
            4:3 at every width: the banner is about 2.2:1 with its baked
            headline in the right third, so a 4:3 frame cropped from the left
            shows only the photograph.
          */}
          <div className="relative aspect-[4/3]">
            {photo ? (
              <Image
                src={photo}
                alt=""
                fill
                priority
                fetchPriority="high"
                sizes="(max-width: 767px) 100vw, 50vw"
                className="object-cover object-left"
              />
            ) : (
              <MediaFrame
                media={{ seed: 'home-hero', alt: '' }}
                aspect="photo"
                rounded={false}
                priority
                className="size-full [&>svg]:size-full"
              />
            )}
          </div>

          {/*
            THE DEEP VIOLET PANEL (owner, 2026-12-01: "violet leads"; yellow and
            orange beside it). White heading, a light violet lead, the marigold
            name above it and the orange Donate button: the brand's three
            colours in the first view. The same violet in light and dark mode.
          */}
          <div className="flex flex-col justify-center gap-5 p-6 sm:p-8 lg:p-12">
            <p className="text-overline tracking-(--text-overline--letter-spacing) text-highlight font-semibold uppercase">
              Sailent Foundation
            </p>
            <h1
              id="hero-title"
              className="text-display-hero tracking-(--text-display-hero--letter-spacing) text-balance font-semibold text-white"
            >
              Every child deserves a brighter future
            </h1>
            <p className="text-body-lg text-brand-100 max-w-md leading-relaxed">
              Together, we can create safer spaces to learn, grow and thrive.
            </p>
            <div>
              <Button asChild variant="action" size="lg">
                <Link href="/campaigns">
                  Donate now
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </PageShell>
    </section>
  );
}
