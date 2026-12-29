import Image from 'next/image';
import Link from 'next/link';
import { Mail, MapPin, Phone } from 'lucide-react';

import { cn } from '@sailent/ui';

import { getOrganisation } from '@/lib/content/organisation';
import { footerNav, legalNav, siteConfig } from '@/lib/site-config';

import { FOOTER_HEADING, footerAddressLine, HeadingBar, MobileFooter } from './mobile-footer';
import { SOCIAL_ICONS } from './social-icons';

/**
 * Site footer, simplified (visual polish Phase 3, owner 2026-11-21).
 *
 * A clean column grid on the page surface: the brand column (logo, mission
 * line, a quiet tagline, social links), the two link columns (`footerNav`:
 * Explore, Information), Contact us, and the legal row. Neutral headings with
 * no bars, muted links that turn brand on hover, plain contact icons, 40px
 * neutral social circles. The botanical corners, the handwritten tagline and
 * the coloured icon badges are gone.
 *
 * Kept from `AGENTS.md` §11 item 13: the columns and links, the legal row, and
 * no "Donate now" button (owner, 2026-10-16).
 *
 * THE TYPE AND PLACEMENT OF THE OWNER'S REFERENCE (2026-12-20, with a
 * screenshot of another footer beside this one: "make sure our footer have the
 * same kind of font appearance like boldness weight etc only and also
 * alignment placement of the text dont copy the design"). Measured on both at
 * about 1460px, and only what differed was changed: the three headings from
 * 14px, 500 to the phone footer's heading — 18px, 600, the title ink
 * (`FOOTER_HEADING`) — and more room under them; the link rows
 * 32px apart; Explore, Information and Contact us spread as the reference's
 * (starting a third, about 55% and about 75% of the way across, from 1024px);
 * the contact rows level with the link rows; more room under the logo and the
 * mission line in two lines where there is room; the address in one line, as
 * on a phone. The text sizes (14px), the colours, the icons and everything
 * else are this site's, unchanged — none of the reference's design was taken.
 * Then the marigold bar under each heading, as on a phone (owner, 2026-12-21,
 * with a screenshot of the three: "add yellow underline").
 */
export async function SiteFooter() {
  const year = new Date().getFullYear();
  const organisation = await getOrganisation();
  const addressText = footerAddressLine(organisation.address);

  return (
    <footer className="border-border bg-surface text-muted-foreground relative mt-auto border-t print:hidden">
      {/* Mobile view (< md) */}
      <MobileFooter organisation={organisation} year={year} />

      {/* Desktop view (>= md) */}
      <div className="container-page relative z-10 py-7 max-md:hidden lg:py-8">
        {/*
          From 1024px four columns — the brand, Explore, Information, Contact
          us — in the reference's proportions (4 : 2.4 : 2.4 : 3.2): the link
          columns start a third, about 55% and about 75% of the way across,
          evenly spaced. From 768px the brand beside the two link columns, with
          Contact us under them.
        */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-[4fr_2.4fr_2.4fr_3.2fr] lg:gap-8">
          {/* Column 1: Brand & Mission */}
          <div>
            <Link href="/" className="inline-flex items-center">
              <Image
                src="/images/sailent-logo.png"
                alt="Sailent Foundation"
                width={1743}
                height={453}
                // Shown at most ~220px wide: without `sizes` the browser fetched the
                // 3840px rendition (44 KB) of the 1743px PNG (visual polish Phase 5).
                sizes="220px"
                className="h-[43.2px] w-auto object-contain md:h-[50.4px]"
              />
            </Link>

            {/* 28px under the logo (12px before), and up to 416px wide: two lines where the column allows (from 1440px; it needs 405px for its first line). */}
            <p className="text-muted-foreground mt-7 max-w-[26rem] text-sm leading-6">
              Empowering communities through education, healthcare, and sustainable opportunities
              for a brighter tomorrow.
            </p>
            <p className="text-caption text-muted-foreground mt-3">
              People · Purpose · Possibilities
            </p>

            <ul className="mt-4 flex flex-wrap gap-2.5">
              {organisation.social.map((link) => {
                const Icon = SOCIAL_ICONS[link.label];
                return (
                  <li key={link.label}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${siteConfig.name} on ${link.label}`}
                      className="border-border text-muted-foreground sweep-fill flex size-10 items-center justify-center rounded-full border transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
                    >
                      {Icon ? (
                        <Icon className="size-4" aria-hidden="true" />
                      ) : (
                        <span aria-hidden="true" className="text-caption font-semibold">
                          {link.label.slice(0, 1)}
                        </span>
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          {/*
            Columns 2 and 3: the link groups (Explore, Information — `footerNav`),
            side by side from 768px and, from 1024px, columns of the footer's own
            grid (`lg:contents`), so the three gaps are equal. Each heading is
            the phone footer's (18px, 600, the title ink) on a 24px line, 20px
            above the links, whose rows are 32px apart.
          */}
          <div className="grid grid-cols-2 gap-6 lg:contents">
            {footerNav.map((group) => {
              const id = `footer-${group.label.replace(/\s+/g, '-').toLowerCase()}`;
              return (
                <nav key={group.label} aria-labelledby={id}>
                  <h2 id={id} className={cn(FOOTER_HEADING, 'leading-6')}>
                    {group.label}
                  </h2>
                  <HeadingBar className="mb-5" />
                  <ul className="space-y-2 text-sm">
                    {group.items.map((item) => (
                      <li key={item.label}>
                        <Link
                          href={item.href}
                          className="focus-visible:outline-ring hover:text-primary text-muted-foreground block py-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              );
            })}
          </div>

          {/*
            Column 4: Contact us. Its heading as the link columns'; its rows as
            the link rows (24px each, 32px apart), so the address, the phone and
            the email sit level with the first three links. The address is one
            line (two balanced lines where the column is too narrow for it).
          */}
          <div>
            <div>
              <h2 id="footer-contact" className={cn(FOOTER_HEADING, 'leading-6')}>
                Contact us
              </h2>
              <HeadingBar className="mb-5" />
              <address
                aria-labelledby="footer-contact"
                className="text-muted-foreground space-y-2 text-sm not-italic"
              >
                {addressText ? (
                  <div className="flex items-start gap-2.5 py-0.5">
                    <span className="text-muted-foreground flex size-5 shrink-0 items-center justify-center">
                      <MapPin className="size-4" aria-hidden="true" />
                    </span>
                    <span data-footer-address="" className="text-balance leading-5">
                      {addressText}
                    </span>
                  </div>
                ) : null}

                {organisation.phoneDisplay && organisation.phoneHref ? (
                  <div className="flex items-start gap-2.5 py-0.5">
                    <span className="text-muted-foreground flex size-5 shrink-0 items-center justify-center">
                      <Phone className="size-4" aria-hidden="true" />
                    </span>
                    <a
                      href={`tel:${organisation.phoneHref}`}
                      className="focus-visible:outline-ring hover:text-primary leading-5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      {organisation.phoneDisplay}
                    </a>
                  </div>
                ) : null}

                {organisation.email ? (
                  <div className="flex items-start gap-2.5 py-0.5">
                    <span className="text-muted-foreground flex size-5 shrink-0 items-center justify-center">
                      <Mail className="size-4" aria-hidden="true" />
                    </span>
                    <a
                      href={`mailto:${organisation.email}`}
                      className="focus-visible:outline-ring hover:text-primary break-words leading-5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      {organisation.email}
                    </a>
                  </div>
                ) : null}
                {/* Nothing configured yet: the contact form, rather than invented details. */}
                {!addressText &&
                !(organisation.phoneDisplay && organisation.phoneHref) &&
                !organisation.email ? (
                  <Link
                    href="/contact"
                    className="hover:text-primary underline underline-offset-4 transition-colors"
                  >
                    Send us a message
                  </Link>
                ) : null}
              </address>
            </div>
          </div>
        </div>

        {/* Bottom Sub-footer */}
        <div className="border-border text-muted-foreground mt-8 flex flex-col items-center justify-between gap-3 border-t pt-3.5 text-xs sm:flex-row">
          <p>
            © {year} <span className="text-foreground font-semibold">{siteConfig.name}</span>. All
            rights reserved.
          </p>

          <ul className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {legalNav.map((item, index) => (
              <li key={item.href} className="inline-flex items-center">
                {index > 0 && (
                  <span className="text-border-strong mx-2" aria-hidden="true">
                    ·
                  </span>
                )}
                <Link
                  href={item.href}
                  className="hover:text-foreground rounded-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
