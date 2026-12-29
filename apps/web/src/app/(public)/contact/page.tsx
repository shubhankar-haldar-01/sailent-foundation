import Image from 'next/image';
import type { Metadata } from 'next';
import {
  ArrowDown,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  type LucideIcon,
} from 'lucide-react';
import { Button, Card } from '@sailent/ui';

import { PageShell } from '@/components/layout/page-shell';
import { SOCIAL_ICONS } from '@/components/layout/social-icons';
import { BANNER_BUTTON, PageBanner } from '@/components/sections/page-banner';
import { ContactForm } from '@/components/forms/contact-form';
import { getBannerPhotos } from '@/lib/content';
import { getOrganisation } from '@/lib/content/organisation';
import { buildMetadata } from '@/lib/seo/metadata';
import { siteConfig } from '@/lib/site-config';

export const metadata: Metadata = buildMetadata({
  title: 'Contact us',
  description: 'How to reach the team — for donations, partnerships or documents.',
  path: '/contact',
});

/**
 * The email and the phone number: brand green and semibold, with a full-size
 * tap area. No underline at rest (owner, 2026-12-01: "remove the underline
 * from the email and mobile"); it appears under the pointer. They are not
 * links inside running text: each stands in its own labelled panel, beside its
 * icon, so the green and the weight mark them.
 */
const VALUE_LINK =
  'text-primary touch-target focus-visible:outline-ring relative rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2';

/** A soft brand panel inside the details card: the foundation's name, and "Follow the work". */
const TINT_PANEL = 'bg-accent/60 border-primary/15 rounded-xl border';

/** One detail in its own panel: a round icon, what it is, and the detail. */
function Detail({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <li className="border-border flex items-center gap-3.5 rounded-xl border px-4 py-2.5">
      <span
        aria-hidden="true"
        className="bg-accent text-primary grid size-10 shrink-0 place-items-center rounded-full"
      >
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-caption text-muted-foreground font-medium">{label}</p>
        {/* The detail and its note share a line when there is room, and wrap when not. */}
        <div className="text-body text-foreground flex flex-wrap items-baseline gap-x-2.5 font-semibold">
          {children}
        </div>
      </div>
    </li>
  );
}

/*
  ══════════════════════════════════════════════════════════════════════════
  THE CONTACT PAGE (owner, 2026-12-01, with a reference image of a peer's
  contact page: "i want of the contatc page design layout like this";
  AGENTS.md §11 item 41). It replaces the "Split" layout of 2026-11-30.

  THE REFERENCE'S LAYOUT: a centred heading; under it two cards of one height.
  On the left the foundation's name in a soft panel, each contact detail in a
  panel of its own with a round icon, and "Follow the work" in a soft panel.
  On the right the message form.

  IN THIS SITE'S OWN DRESS, as the owner's earlier references were adapted
  (items 30 and 32): the brand green where the reference is purple and amber,
  the site's one typeface, sentence case, no glow or grid behind the page. The panels inside
  the details card and its icon discs are THIS PAGE'S OWN, from the
  reference; they are not a pattern for other pages (item 38 and `DESIGN.md`
  keep cards un-nested and icons plain elsewhere).

  THE OWNER'S THREE CHANGES (2026-12-01, on seeing it: "the header text
  design … should be more something also the crads height make 20 percent
  less in height also make the card more upfront"):
    • the heading is one two-tone line at the large display size, its second
      sentence in the brand green as on About and Programs;
    • both cards are about a fifth shorter: tighter panels, a detail and its
      note on one line where there is room, 44px fields, a shorter message box;
    • both cards carry the elevated shadow at rest, as the sign-in card does
      (item 27): this page's own, not a pattern for cards in a page's flow.

  AND THREE MORE (owner, the same day): the form asks for a phone number where
  it offered "What is this about?"; the line to the FAQ under the details is
  gone; and the two cards are a fifth narrower.

  IN THE PAGE, THE ORDER IS: heading, form, details. A phone shows them in
  that order, so the form follows the heading; from `lg` the details card
  takes the left column and the form the right.

  NO MAP (owner, 2026-11-30): the drawn "Illustrative map" stays removed.

  Only the organisation's contact details are published. Individual staff
  emails and phone numbers are deliberately absent (Phase 2: no private
  personal information is exposed).
  ══════════════════════════════════════════════════════════════════════════
*/
export default async function ContactPage() {
  const [organisation, bannerPhotos] = await Promise.all([
    getOrganisation(),
    getBannerPhotos('contact'),
  ]);
  const { address } = organisation;
  // One line that wraps where the card is narrow.
  const addressLine = [
    address.line1,
    address.line2,
    [address.city, address.postalCode].filter(Boolean).join(' '),
    address.state,
    address.country,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <>
      {/*
        The hero, as the owner's reference (2026-12-05; AGENTS.md §11 item 59),
        then the form and the details. The facts are what the page itself
        promises; the action writes to the organisation's address when one is
        set in Admin → Settings.
      */}
      <PageBanner
        id="contact-title"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Contact', path: '/contact' },
        ]}
        eyebrow="Write to us"
        eyebrowIcon={MessageCircle}
        title={['Get in touch.', 'We’re here to help.']}
        lead="We answer every message within three working days."
        actions={
          <>
            <Button asChild size="lg" className={BANNER_BUTTON}>
              <a href="#contact-form">
                Send a message
                <ArrowDown aria-hidden="true" className="size-4" />
              </a>
            </Button>
            {organisation.email ? (
              <Button asChild size="lg" variant="outline" className={BANNER_BUTTON}>
                <a href={`mailto:${organisation.email}`}>
                  <Mail aria-hidden="true" className="size-4" />
                  Email us
                </a>
              </Button>
            ) : null}
          </>
        }
        photos={bannerPhotos}
      />

      <PageShell className="pb-16 pt-8 sm:pt-10 md:pb-24">
        {/* A fifth narrower than the page from `lg` (owner, 2026-12-01: "20 percent
            less width of both card"), but never under 52rem, where an email
            address would no longer fit its panel. */}
        <div className="grid gap-6 lg:mx-auto lg:w-[max(80%,52rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div id="contact-form" className="grid scroll-mt-24 lg:col-start-2 lg:row-start-1">
            <ContactForm />
          </div>

          <Card
            variant="elevated"
            className="flex flex-col gap-2.5 p-4 lg:col-start-1 lg:row-start-1 lg:p-5"
          >
            <div className={`${TINT_PANEL} flex items-center gap-4 px-4 py-3.5`}>
              {/* White in both themes: the mark's own file has a white ground. */}
              <span className="border-border grid size-12 shrink-0 place-items-center overflow-hidden rounded-full border bg-white p-2">
                {/* Beside the name in words, the mark is decoration. */}
                <Image
                  src="/images/sailent-icon.png"
                  alt=""
                  width={500}
                  height={500}
                  sizes="48px"
                  className="size-full object-contain"
                />
              </span>
              <div className="min-w-0">
                <h2 className="text-h4 text-foreground font-medium">{organisation.name}</h2>
                {/* The footer's line about the foundation. */}
                <p className="text-body-sm text-muted-foreground mt-1">
                  Empowering communities through education, healthcare, and sustainable
                  opportunities for a brighter tomorrow.
                </p>
              </div>
            </div>

            <address className="not-italic">
              <ul className="flex flex-col gap-2.5">
                {addressLine ? (
                  <Detail icon={MapPin} label="Registered office">
                    <span>{addressLine}</span>
                  </Detail>
                ) : null}

                {organisation.phoneDisplay && organisation.phoneHref ? (
                  <Detail icon={Phone} label="Phone">
                    <a
                      href={`tel:${organisation.phoneHref}`}
                      data-numeric=""
                      className={`${VALUE_LINK} tabular-nums`}
                    >
                      {organisation.phoneDisplay}
                    </a>
                    {organisation.officeHours ? (
                      <span className="text-body-sm text-muted-foreground font-normal">
                        {organisation.officeHours}
                      </span>
                    ) : null}
                  </Detail>
                ) : null}

                {organisation.email ? (
                  <Detail icon={Mail} label="Email">
                    <a
                      href={`mailto:${organisation.email}`}
                      className={`${VALUE_LINK} [overflow-wrap:anywhere]`}
                    >
                      {organisation.email}
                    </a>
                  </Detail>
                ) : null}

                <Detail icon={Clock} label="Response time">
                  <span>Three working days.</span>
                  <span className="text-body-sm text-muted-foreground font-normal">
                    Field teams may take longer during distribution weeks.
                  </span>
                </Detail>
              </ul>
            </address>

            {organisation.social.length > 0 ? (
              <div
                className={`${TINT_PANEL} flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3`}
              >
                <h3 className="text-body text-foreground font-medium">Follow the work</h3>
                <ul className="flex flex-wrap gap-2">
                  {organisation.social.map((link) => {
                    const Icon = SOCIAL_ICONS[link.label];
                    return (
                      <li key={link.label}>
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${siteConfig.name} on ${link.label} (opens in a new tab)`}
                          className="border-border bg-surface text-primary focus-visible:outline-ring sweep-fill flex size-11 items-center justify-center rounded-full border transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
                        >
                          {Icon ? (
                            <Icon className="size-[1.125rem]" aria-hidden="true" />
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
            ) : null}
          </Card>
        </div>
      </PageShell>
    </>
  );
}
