import Link from 'next/link';
import type { Metadata } from 'next';

import { LEGAL_LINK, LegalCardsPage, WriteToUs } from '@/components/sections/legal-page';
import { getOrganisationRecords } from '@/lib/content/organisation';
import { buildMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildMetadata({
  title: 'Terms of use',
  description:
    'How donations, payments, receipts, 80G claims and refunds work on this website, and what we are each responsible for.',
  path: '/terms',
});

/*
  ══════════════════════════════════════════════════════════════════════════
  THE TERMS OF USE (owner, 2026-12-01, pasting a peer NGO's terms: "i want it
  also kindly tweak the content it should align with our website ... the
  design should be like privacy policy page"; AGENTS.md §11 item 44).

  THE STRUCTURE IS THE OWNER'S: an opening line and fourteen numbered
  sections. THE WORDS ARE THIS SITE'S, checked against the code that day, as
  the privacy policy's were (item 43):

    • TAKEN OUT, because this site does not do it: other NGOs, campaign
      requests and "NGO partners" (the foundation runs its own programmes and
      campaigns); volunteers (programme removed, item 24); suggested amounts
      (presets deleted in Phase 13); WhatsApp tools, logistics partners and
      analytics services; the source organisation's name and contacts.
    • CHANGED for AGENTS.md §10: "Your 80G certificate" became "Your 80G
      claim" — a receipt is not an 80G certificate; Form 10BE follows the
      annual statement (the Donation policy's wording).
    • REFUNDS (section 7) are the owner's own terms, given with this text:
      §10's "no refund terms until the owner provides them" is met. One true
      line is added: a paid event that cannot give a place is refunded
      (item 35).
    • THE OLD PAGE'S FALSE LINE IS GONE: it promised a waitlist for events;
      there is none.

  WHO TO WRITE TO comes from Admin → Settings only, as on the privacy policy.

  APPROVED BY THE OWNER on 1 December 2026 ("remove this", of the draft
  notice), so the page shows no draft notice. A change to what it states needs
  the owner's approval again. The page shows no "Last updated" date (owner,
  2026-12-01: "remove this from both page").
  ══════════════════════════════════════════════════════════════════════════
*/
export default async function TermsPage() {
  const organisation = await getOrganisationRecords();

  return (
    <LegalCardsPage
      title="Terms of use"
      path="/terms"
      // Owner, 2026-12-01: "remove this", of the draft notice — the terms are approved.
      approved
      heading="Simple, honest terms for giving."
      intro="They cover how donations work, what happens with payments and receipts, how 80G claims are recorded, and what we are each responsible for."
      sections={[
        {
          heading: '1. Acceptance of terms',
          paragraphs: [
            <>
              By using the {organisation.name} website or its services, you agree to these terms and
              to our{' '}
              <Link href="/privacy-policy" className={LEGAL_LINK}>
                privacy policy
              </Link>
              . If you do not agree, please do not use the website or donate through it.
            </>,
            `“${organisation.name}”, “we”, “us” and “our” mean the organisation that runs this website. “You” means anyone who visits it, donates, registers for an event, writes to us or otherwise uses it.`,
          ],
        },
        {
          heading: '2. What this website does',
          paragraphs: [
            `${organisation.name} runs its own programmes and campaigns. This website lets you give to them, register for our events and follow the work. A campaign page may show a goal, the items it needs, its progress, recent supporters, photographs, stories and updates, to help you decide.`,
            'We keep this information accurate, but circumstances change: what beneficiaries need, prices, availability, logistics and compliance requirements.',
          ],
        },
        {
          heading: '3. Making a donation',
          list: [
            'A donation is a voluntary, one-time gift to the campaign you choose. We do not take monthly or recurring payments.',
            'You can give an amount of your choice, or choose specific items where a campaign lists them. A campaign may set a smallest amount, and a limit on how many of an item one donation can fund.',
            'Item names, pictures, quantities and prices show what your gift pays for. Buying and delivering the items depends on availability, need, price and logistics.',
            'If an item you chose becomes unavailable, impractical, fully funded or no longer needed, we may use your donation responsibly for a similar item or another need of the same campaign.',
            'A donation is complete only when we have confirmed the payment with the payment gateway, not when your browser shows success. Until then it is shown as pending.',
            'A campaign page lists recent supporters by name and amount. If you give anonymously, your name is not shown.',
          ],
          after: [
            <>
              What we can accept, and how donated funds are allocated, are set out in our{' '}
              <Link href="/donation-policy" className={LEGAL_LINK}>
                donation policy
              </Link>
              .
            </>,
          ],
        },
        {
          heading: '4. Payments and confirmations',
          paragraphs: [
            'Payments are processed by our payment gateway, Razorpay. By donating, you also agree to its terms and privacy practices. We are not responsible for gateway downtime, bank or UPI failures and delays, declined cards, or other problems on the payment provider’s side.',
            'When the payment is confirmed, we issue a donation receipt and email it to the address you gave; you can also download it from your donation’s page. Please check your name, email address and phone number before you pay.',
          ],
        },
        {
          heading: '5. Your 80G claim',
          paragraphs: [
            'Where we can accept a claim, you can tell us at checkout, or later from your donation’s page, that you want to claim relief under Section 80G, and give the details the claim needs: your PAN, your name as it appears on the PAN, and your postal address, with city, state and PIN code.',
          ],
          list: [
            'Wrong or incomplete details can delay or prevent your claim.',
            'We may contact you to check or correct them.',
            'Your donation receipt is not an 80G certificate. We report donations to the Income Tax Department in our annual statement (Form 10BD); the certificate, Form 10BE, follows that filing, by 31 May after the end of the financial year.',
            'Whether a claim is available, and in what form, depends on Indian tax law, our registration status and our donation records.',
            'We do not give personal tax advice. Please ask your tax adviser about claiming a deduction or filing your return.',
          ],
        },
        {
          heading: '6. Our campaigns',
          paragraphs: [
            'Our campaigns, with their stories, photographs, budgets, items and updates, are prepared by our programme team. Impact work happens in the real world, and plans can change with it.',
            'We may pause, edit, close or remove a campaign where its information has become incomplete, outdated or inaccurate, where it can no longer be delivered as described, or where continuing would be unlawful or inconsistent with our mission.',
          ],
        },
        {
          heading: '7. Refunds and failed payments',
          paragraphs: [
            'Donations are generally final once the payment is confirmed, because the money may already be committed to the campaign: buying items, delivery, or the needs of beneficiaries. We will review a request for a refund in cases such as a duplicate payment, a technical error, a wrong amount, or a payment that failed but was still debited from your account.',
          ],
          list: [
            'Write to us with the payment reference shown on your receipt, your name, email address and phone number, the amount and the reason.',
            'Bank or gateway charges, and the payment provider’s processing times, may apply.',
            'A failed or pending payment is not a completed donation until our records or the payment gateway confirm it.',
            'We may decline a refund once the donation has been substantially used, receipted for tax purposes, or committed to the campaign.',
            'If you pay for an event and we cannot give you a place, we refund that payment.',
          ],
        },
        {
          heading: '8. Your responsibilities',
          paragraphs: [
            'When you use the website, you agree to give accurate information and not to misuse it.',
          ],
          list: [
            'Do not give false details, a false PAN, or someone else’s information.',
            'Do not interfere with the website’s security, payments, accounts or records, or try to reach accounts or data that are not yours.',
            'Do not use the website for anything unlawful, fraudulent, defamatory, hateful or harmful, or to send spam or abuse through its forms.',
            'Do not copy, scrape, reproduce or commercially use the website’s content, campaign stories, photographs, donor information or design without our permission.',
          ],
        },
        {
          heading: '9. Campaign content and updates',
          paragraphs: [
            'Photographs, stories, videos and updates show the purpose and progress of our work. Some images may be representative, or changed to protect people’s privacy, dignity or safety. Photographs of identifiable people may not be reused without our permission. We may remove or change content at our discretion.',
          ],
        },
        {
          heading: '10. Third-party services',
          paragraphs: [
            'The website links to, and works with, services run by others, such as our payment gateway and social media. We are not responsible for their content, availability, policies, actions or data practices.',
          ],
        },
        {
          heading: '11. Our liability',
          paragraphs: [
            `To the fullest extent the law allows, ${organisation.name} is not liable for indirect, incidental, special, consequential or punitive loss arising from use of the website, payment gateway failures, third-party services, changes to campaigns, delayed updates, mistakes in details you submitted, or circumstances beyond our reasonable control.`,
            'Nothing in these terms excludes liability that cannot be excluded by law.',
          ],
        },
        {
          heading: '12. Changes to these terms',
          paragraphs: [
            'We may update these terms. The new version will be posted on this page with a revised “Last updated” date. If you keep using the website after an update, the revised terms apply.',
          ],
        },
        {
          heading: '13. Governing law',
          paragraphs: [
            'These terms are governed by the laws of India. Subject to the law, disputes will be handled by the competent courts and authorities in India.',
          ],
        },
        {
          heading: '14. Contact us',
          paragraphs: [
            <WriteToUs
              key="write"
              about="For help with a payment, a donation receipt, an 80G claim, a question about a campaign, or anything in these terms"
              name={organisation.name}
              email={organisation.email}
            />,
          ],
        },
      ]}
    />
  );
}
