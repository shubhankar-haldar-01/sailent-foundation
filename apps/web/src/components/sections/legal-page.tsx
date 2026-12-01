import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { Card, cn } from '@sailent/ui';

import { PageShell, Section } from '@/components/layout/page-shell';
import { PageHero } from '@/components/sections/page-hero';
import { BreadcrumbData } from '@/components/sections/breadcrumb-data';

/** One line of a list: plain, or led by a label ("Donor details: …") set in ink. */
export type LegalListItem = string | { label: string; text: React.ReactNode };

export interface LegalSection {
  heading: string;
  paragraphs?: React.ReactNode[];
  list?: LegalListItem[];
  /** Paragraphs that follow the list (a closing line, or who to write to). */
  after?: React.ReactNode[];
}

/**
 * A link inside the privacy policy's text: brand green and semibold, with no
 * underline at rest (owner, 2026-12-01: "remove the under line of contact
 * page", of the policy's "contact page" link); it appears under the pointer.
 * The weight, not the colour alone, marks it as a link: the green sits too
 * close to the grey text around it to be the only cue (WCAG 1.4.1).
 */
export const LEGAL_LINK =
  'text-primary focus-visible:outline-ring rounded-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2';

/**
 * Who to write to, for a legal page's last section: the organisation's name
 * and email from Admin → Settings (`getOrganisationRecords`, never a demo
 * value), and the contact page. Without an email, the contact page alone.
 */
export function WriteToUs({
  about,
  name,
  email,
}: {
  /** What people write about, ending before "write to …". */
  about: string;
  name: string;
  email: string | null;
}) {
  return (
    <>
      {about}, write to {name}
      {email ? (
        <>
          {' '}
          at{' '}
          <a href={`mailto:${email}`} className={LEGAL_LINK}>
            {email}
          </a>
          , or use the{' '}
        </>
      ) : (
        <> through the </>
      )}
      <Link href="/contact" className={LEGAL_LINK}>
        contact page
      </Link>
      .
    </>
  );
}

/**
 * Every legal page says it is a draft until the organisation approves it,
 * because a policy nobody has approved should not read as though they had.
 */
function DraftNotice({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        'border-warning/25 bg-warning-subtle text-body-sm text-warning-foreground rounded-lg border p-4',
        className,
      )}
    >
      <span className="font-semibold">Draft.</span> This describes how the platform is designed to
      work. Final wording is reviewed and approved by Sailent Foundation before launch.
    </p>
  );
}

/**
 * A section's paragraphs, list and closing paragraphs.
 *
 * `bulleted` is the plain pages' disc list. Without it (the card layout, from
 * the owner's reference) a list is an indented stack with no markers, each
 * labelled item led by its label in ink.
 */
function SectionBody({ section, bulleted }: { section: LegalSection; bulleted: boolean }) {
  return (
    <>
      {section.paragraphs?.map((paragraph, index) => (
        <p key={index} className="text-body text-muted-foreground mt-3 leading-relaxed">
          {paragraph}
        </p>
      ))}
      {section.list ? (
        <ul
          className={cn(
            'text-body text-muted-foreground mt-3 leading-relaxed',
            bulleted ? 'list-disc space-y-2 pl-5' : 'space-y-3 sm:pl-4',
          )}
        >
          {section.list.map((item) =>
            typeof item === 'string' ? (
              <li key={item}>{item}</li>
            ) : (
              <li key={item.label}>
                <span className="text-foreground font-semibold">{item.label}:</span> {item.text}
              </li>
            ),
          )}
        </ul>
      ) : null}
      {section.after?.map((paragraph, index) => (
        <p key={index} className="text-body text-muted-foreground mt-3 leading-relaxed">
          {paragraph}
        </p>
      ))}
    </>
  );
}

/**
 * Shared legal page template (Terms of use, Donation policy).
 *
 * The copy below each page supplies is a DRAFT describing how the platform is
 * designed to behave. Final legal text is reviewed and approved by the
 * organization before launch — the notice at the top says so on every page.
 */
export function LegalPage({
  title,
  lead,
  updated,
  sections,
  path,
}: {
  title: string;
  lead: string;
  updated: string;
  sections: LegalSection[];
  path: string;
}) {
  return (
    <>
      <PageHero eyebrow="Legal" title={title} lead={lead} />
      <Section>
        <PageShell width="content">
          {/* No visible trail (owner, 2026-11-29); its structured data stays. */}
          <BreadcrumbData
            entries={[
              { name: 'Home', path: '/' },
              { name: title, path },
            ]}
          />

          <DraftNotice />

          <p className="text-caption text-muted-foreground mt-6">Last updated: {updated}</p>

          <div className="mt-8 space-y-10">
            {sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-h2 font-bold">{section.heading}</h2>
                <SectionBody section={section} bulleted />
              </section>
            ))}
          </div>
        </PageShell>
      </Section>
    </>
  );
}

/**
 * A legal page as a stack of cards (the privacy policy; owner, 2026-12-01,
 * with a reference image: "like this design"; AGENTS.md §11 item 43).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE REFERENCE'S SHAPE, IN THIS SITE'S DRESS.
 *
 * At the top, one soft card, kept short (owner, the same day: "the content is
 * to much"): the page's name as a small badge with the date beside it, the
 * promise as the heading in one short line, and one sentence. Then every
 * numbered section in a card of its own, its heading in the brand green. The
 * reference is purple and amber, Title Case, on a gridded warm wash; here it
 * is the brand green on the page's own ground, in sentence case, with
 * hairline cards and no resting shadow, as on the contact page (item 41).
 *
 * THE H1 IS THE PROMISE, as in the reference; the page's name, "Privacy
 * policy", is the badge above it and the document title, so a visitor who
 * followed a "Privacy policy" link sees at once where they are.
 *
 * THE DRAFT NOTICE shows between the intro and the sections until the owner
 * approves the text; a page passes `approved` only on the owner's word.
 * ══════════════════════════════════════════════════════════════════════════
 */
export function LegalCardsPage({
  title,
  path,
  heading,
  intro,
  sections,
  approved = false,
}: {
  /** The page's name: the badge, the breadcrumb data and the document title. */
  title: string;
  path: string;
  /** The h1: the page's promise, in one short line. */
  heading: string;
  /** One sentence under the heading. */
  intro: React.ReactNode;
  sections: LegalSection[];
  /** The owner has approved this text: no draft notice. Set only on the owner's word. */
  approved?: boolean;
}) {
  return (
    <section aria-labelledby="legal-title">
      {/* A fifth wider than the reading width (owner, 2026-12-01: "privacy policy and
          term of use page card width 20 percent more"): 768px cards, against 640px. */}
      <PageShell className="max-w-[53rem] pb-16 pt-8 sm:pt-10 md:pb-24">
        {/* No visible trail (owner, 2026-11-29); its structured data stays. */}
        <BreadcrumbData
          entries={[
            { name: 'Home', path: '/' },
            { name: title, path },
          ]}
        />

        <div
          data-legal-intro=""
          className="bg-accent/60 border-primary/15 rounded-2xl border p-6 sm:p-8"
        >
          {/* No "Last updated" date (owner, 2026-12-01: "remove this from both page"). */}
          <p className="bg-surface text-primary border-primary/20 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold">
            <ShieldCheck aria-hidden="true" className="size-3.5" />
            {title}
          </p>
          <h1
            id="legal-title"
            className="font-display text-h1 text-foreground mt-5 text-balance font-semibold"
          >
            {heading}
          </h1>
          <p className="text-body sm:text-body-lg text-muted-foreground mt-3 max-w-xl text-pretty leading-relaxed">
            {intro}
          </p>
        </div>

        {approved ? null : <DraftNotice className="mt-4" />}

        <div className="mt-4 space-y-4">
          {sections.map((section) => (
            <Card key={section.heading} data-legal-section="" className="p-6 sm:p-8">
              <section aria-label={section.heading}>
                <h2 className="text-h4 text-primary font-semibold">{section.heading}</h2>
                <SectionBody section={section} bulleted={false} />
              </section>
            </Card>
          ))}
        </div>
      </PageShell>
    </section>
  );
}
