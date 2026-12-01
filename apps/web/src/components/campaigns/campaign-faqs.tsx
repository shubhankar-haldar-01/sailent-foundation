import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@sailent/ui';

import type { Campaign } from '@/lib/mock/types';
import { SectionHeading } from '@/components/sections/section-heading';

/**
 * The campaign's own questions, as separate rows.
 *
 * The design-system accordion does the work — Radix's disclosure wiring,
 * `aria-expanded`, Enter and Space, the rotating chevron — in its `list`
 * frame: one bordered card with a hairline between the questions (the FAQ
 * pattern, never a box per question), so the section reads as a stack of
 * things to open. The hairlines were missing until 2026-11-29 (owner: "faq
 * design are not seprated they are merge"; see the `list` variant).
 *
 * Renders nothing when the campaign has no questions.
 *
 * No "View all FAQs" link: the general FAQ page it opened was removed (owner,
 * 2026-12-01: "dont want that faq page remove"; AGENTS.md §11 item 42). These
 * questions are the campaign's own and stay.
 */
export function CampaignFaqs({ faqs }: { faqs: Campaign['faqs'] }) {
  if (faqs.length === 0) return null;

  return (
    <section id="campaign-faqs" aria-labelledby="faqs-heading" className="mt-12 scroll-mt-32">
      <SectionHeading
        id="faqs-heading"
        size="md"
        title="FAQs"
        lead="Find answers to common questions about this campaign."
      />

      <Accordion type="single" collapsible variant="list" className="mt-4">
        {faqs.map((faq, index) => (
          <AccordionItem key={faq.question} value={`faq-${index}`}>
            <AccordionTrigger className="text-body font-semibold">{faq.question}</AccordionTrigger>
            <AccordionContent className="text-body text-muted-foreground-strong leading-relaxed">
              {faq.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
