import { Accordion, AccordionContent, AccordionItem, AccordionTrigger, cn } from '@sailent/ui';

import type { Campaign } from '@/lib/mock/types';
import { PANEL_CARD, SectionPanel } from '@/components/campaigns/section-panel';
import { SectionHeading } from '@/components/sections/section-heading';

/**
 * The campaign's own questions.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * A CARD PER QUESTION, IN ONE PANEL (owner, 2026-12-04, with a reference FAQ:
 * "faq section design i want this make sure the design should align"). It
 * replaces the single bordered list with a hairline between questions of
 * 2026-11-29 (owner: "faq design are not seprated they are merge"): the
 * questions are now plainly apart, each on its own card.
 *
 *   • The panel and the cards: `SectionPanel` and `PANEL_CARD`, the very same
 *     as "Recent supporters" (item 57) — the faint grid, the marigold glow,
 *     cards fading from the surface to the warm surface with a small shadow.
 *   • A closed question: a `PANEL_CARD` (a hairline, the surface fading to
 *     the warm surface, a small shadow), the question at 600 in ink, the chevron violet in a small
 *     marigold-tint disc. Under a pointer the card takes the marigold tint
 *     and the question deep violet.
 *   • The open question: its header a deep violet bar (`brand-600`, about
 *     6:1 with the white question in either theme) with the chevron, turned
 *     up, in a marigold disc; the answer under it on the plain surface.
 *
 * The design-system accordion still does the work — Radix's disclosure
 * wiring, `aria-expanded`, Enter and Space, one open at a time, the turning
 * chevron and the height animation; only its look is set here (its `list`
 * variant is unchanged for anything else that uses it).
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Renders nothing when the campaign has no questions. No "View all FAQs"
 * link: the general FAQ page it opened was removed (owner, 2026-12-01; AGENTS.md
 * §11 item 42). These questions are the campaign's own and stay.
 */
export function CampaignFaqs({ faqs }: { faqs: Campaign['faqs'] }) {
  if (faqs.length === 0) return null;

  return (
    <section id="campaign-faqs" aria-labelledby="faqs-heading" className="mt-12 scroll-mt-32">
      {/* The same panel and cards as "Recent supporters" (owner, 2026-12-04:
          "the Recent supporters crads … design should be in faq section also
          same"): `SectionPanel`, its faint grid included, and `PANEL_CARD`. */}
      <SectionPanel>
        <SectionHeading
          id="faqs-heading"
          title="FAQs"
          lead="Find answers to common questions about this campaign."
        />

        <Accordion type="single" collapsible className="mt-4 flex flex-col gap-2.5">
          {faqs.map((faq, index) => (
            <AccordionItem
              key={faq.question}
              value={`faq-${index}`}
              data-faq-card=""
              className={cn(
                PANEL_CARD,
                // Open, the answer sits on the plain surface under the violet bar.
                'data-[state=open]:bg-surface overflow-hidden transition-colors duration-200 data-[state=open]:bg-none motion-reduce:transition-none',
              )}
            >
              <AccordionTrigger
                className={cn(
                  // The bar: ink on the warm card, marigold under a pointer,
                  // deep violet with a white question when open.
                  'text-body text-foreground px-4 py-3 font-semibold sm:px-5',
                  'hover:bg-highlight-soft hover:text-brand-950 dark:hover:text-foreground',
                  'data-[state=open]:bg-brand-600 data-[state=open]:hover:bg-brand-600 data-[state=open]:text-white data-[state=open]:hover:text-white',
                  'focus-visible:outline-ring focus-visible:outline-offset-[-3px] data-[state=open]:focus-visible:outline-white',
                  // The chevron in its disc: violet on the marigold tint when
                  // closed; dark on marigold, turned up, when open.
                  '[&>svg]:bg-highlight-soft [&>svg]:text-primary [&>svg]:size-8 [&>svg]:rounded-full [&>svg]:p-1.5',
                  '[&[data-state=open]>svg]:bg-highlight [&[data-state=open]>svg]:text-brand-950',
                )}
              >
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-body text-muted-foreground-strong px-4 pb-4 pt-3 leading-relaxed sm:px-5">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </SectionPanel>
    </section>
  );
}
