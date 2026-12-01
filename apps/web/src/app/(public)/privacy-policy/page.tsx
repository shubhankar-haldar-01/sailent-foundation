import type { Metadata } from 'next';

import { LegalCardsPage, WriteToUs } from '@/components/sections/legal-page';
import { getOrganisationRecords } from '@/lib/content/organisation';
import { buildMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildMetadata({
  title: 'Privacy policy',
  description:
    'What personal data we collect, why, who we share it with, how long we keep it, and what you can ask us to change or delete.',
  path: '/privacy-policy',
});

/*
  ══════════════════════════════════════════════════════════════════════════
  THE PRIVACY POLICY (owner, 2026-12-01: "this is the content a ngo use i want
  use that kindly tweak the contetnt if needed"; AGENTS.md §11 item 43).

  THE STRUCTURE IS THE OWNER'S, from a peer organisation's policy: an opening
  promise and eleven numbered sections. THE WORDS ARE THIS SITE'S, because a
  privacy policy is a statement of fact about what THIS platform does, and
  every line below was checked against the code on that date:

    • WHAT WAS TAKEN OUT, because this site does not do it: campaign requests
      from other NGOs and "NGO partners" (the foundation runs its own
      campaigns); a "platform support amount"; SMS and WhatsApp (messages go
      by email only); logistics providers; marketing and analytics cookies
      (there are none: one sign-in cookie and a saved theme choice).
    • WHAT WAS CHANGED, because the project's rules require it (AGENTS.md
      §10): the source promised to "send your 80G certificate". A receipt is
      not an 80G certificate; Form 10BE is issued by the Income Tax
      Department, and the site says only that. Refunds are not mentioned:
      there is no published refund policy.
    • WHAT WAS ADDED, because this site does it: sign-in by emailed code,
      event registrations and passes, the contact form (with the mobile
      number it has asked for since today), the newsletter, a donor's profile
      photograph, and past volunteer applications.

  NO PERIOD IS PROMISED THAT NOBODY HAS DECIDED. The page it replaces said
  eight years, three years, fourteen months and thirty days; none came from
  the organisation. The retention wording is the source's general one.

  WHO TO WRITE TO comes from Admin → Settings, and only from there
  (`getOrganisationRecords`): a policy must not print a demo address.

  APPROVED BY THE OWNER on 1 December 2026 ("remove this approve the privacy
  policy content", of the draft notice), so the page shows no draft notice.
  A change to what it states needs the owner's approval again. The page
  shows no "Last updated" date (owner, 2026-12-01: "remove this from both page").
  ══════════════════════════════════════════════════════════════════════════
*/
export default async function PrivacyPolicyPage() {
  const organisation = await getOrganisationRecords();

  // Who to write to, from Admin → Settings: the email address when one is entered.
  const whoToWriteTo = (
    <WriteToUs
      about="For a privacy request, a correction to your donor details, help with an 80G claim, or a question about this policy"
      name={organisation.name}
      email={organisation.email}
    />
  );

  return (
    <LegalCardsPage
      title="Privacy policy"
      path="/privacy-policy"
      // Owner, 2026-12-01: "approve the privacy policy content".
      approved
      // The owner's reference layout (2026-12-01: "like this design"): the promise
      // is the heading, in a soft intro card; each section is a card of its own.
      // Kept short the same day ("the content is to much"): what the long
      // heading listed is in sections 1 and 2.
      heading="We collect only what we need."
      intro="We never sell your data, and we share it only with those who need it to make your donation work."
      sections={[
        {
          heading: '1. What we collect',
          paragraphs: [
            'We collect information you give us directly, information created when you use the website, and information we need to process donations, receipts and tax records.',
          ],
          list: [
            {
              label: 'Donor details',
              text: 'your name, email address and mobile number; the amount you give, the campaign and any items you choose; the payment status and the receipt issued; and whether you asked to give anonymously.',
            },
            {
              label: '80G claim details',
              text: 'only if you tell us you want to claim relief under Section 80G: your PAN, your name as it appears on the PAN, and your postal address, with city, state and PIN code.',
            },
            {
              label: 'Your account',
              text: 'an account is opened when you sign up with your name, email address and mobile number, or with your first donation or event registration. You sign in with a six-digit code sent to your email address; there is no password. Your account holds your donations, receipts, saved campaigns and event passes, and a profile photograph if you add one.',
            },
            {
              label: 'Event registrations',
              text: 'your name, email address and mobile number, and the name of each person a pass is for.',
            },
            {
              label: 'Messages and newsletter',
              text: 'when you write to us through the contact form, your name, email address, mobile number and message; when you subscribe to the newsletter, your email address.',
            },
            {
              label: 'Payment and transaction details',
              text: 'the payment and order identifiers, the amount, the transaction status and the payment gateway’s response, including failed payments.',
            },
            {
              label: 'Technical information',
              text: 'your IP address and browser details, kept in security logs and with a message or newsletter subscription you send, to protect the website from misuse. Cookies are described in section 5.',
            },
          ],
        },
        {
          heading: '2. Why we use it',
          paragraphs: [
            'We use your information to take and account for donations, to run the website safely, to meet the law, and to stay in touch with you about what you gave.',
          ],
          list: [
            'To process donations of money and of campaign items, take payment, and send your donation confirmation and receipt.',
            'To record an 80G claim when you ask for one, and to report donations to the Income Tax Department as the law requires (Form 10BD). Relief under Section 80G is claimed through Form 10BE, which the Income Tax Department issues.',
            'To show a campaign’s progress and its recent supporters. If you give anonymously, your name is not shown publicly. Our finance team can still identify the donation, because statutory record-keeping requires it.',
            'To register you for events, issue your passes and admit you at the gate.',
            'To answer your questions, resolve payment problems, and correct duplicate or mistaken submissions.',
            'To send service messages: sign-in codes, receipts, event passes and replies to your messages. The newsletter goes only to addresses that subscribed and confirmed.',
            'To keep the website secure and reliable: preventing fraud and misuse, and finding and fixing faults.',
          ],
        },
        {
          heading: '3. Payments, receipts and 80G claims',
          paragraphs: [
            'Payments are processed by our payment gateway, Razorpay, and its banking partners. We never receive or store your card number, CVV or net-banking password. The payment provider handles those details under its own terms and privacy policy.',
            'For receipts and 80G claims we collect what is needed to produce accurate records. A wrong PAN, name, address or email address can delay or prevent a claim, so we may contact you to check or correct what you gave. Your PAN is stored encrypted and is shown back to you only in masked form.',
            'A donation receipt is not an 80G certificate. The certificate, Form 10BE, is issued by the Income Tax Department.',
          ],
        },
        {
          heading: '4. Who we share it with',
          paragraphs: [
            'We do not sell your personal information, and we do not share it with other organisations for their own marketing. We share limited information only where it is needed to provide the service, meet the law or prevent fraud.',
          ],
          list: [
            {
              label: 'Our payment gateway and banks',
              text: 'to process payments and to verify and reconcile transactions.',
            },
            {
              label: 'Our email delivery provider',
              text: 'to send sign-in codes, receipts, event passes, replies and, if you subscribed, the newsletter.',
            },
            {
              label: 'Auditors and legal or compliance advisers',
              text: 'only for their assigned work, and under confidentiality.',
            },
            {
              label: 'Government bodies, tax authorities, regulators, courts and law enforcement',
              text: 'where the law or a valid legal process requires it, including our statutory statement of donations to the Income Tax Department.',
            },
          ],
        },
        {
          heading: '5. Cookies and analytics',
          paragraphs: [
            'We use only what the website needs to work: a cookie that keeps you signed in, and a setting saved in your browser that remembers whether you chose the light or the dark theme.',
            'We do not use advertising cookies, and we do not run analytics that track you. If that changes, we will update this policy first and ask for your consent where the law requires it.',
            'You can block or delete cookies in your browser settings, but you will not be able to stay signed in without them.',
          ],
        },
        {
          heading: '6. Communication from us',
          paragraphs: [
            'We send messages that are part of the service: sign-in codes, donation receipts, event passes and replies to what you write to us.',
            'We send the newsletter only if you subscribed and confirmed your address, and every issue carries an unsubscribe link. Service messages may still be sent when they are needed, such as the receipt for a donation.',
          ],
        },
        {
          heading: '7. How long we keep your data, and how we protect it',
          paragraphs: [
            'We keep personal information for as long as it is needed for donation records, tax documentation, accounting, legal obligations, fraud prevention and resolving disputes. How long depends on the type of record and on what the law requires.',
            'Records of donations, payments and receipts have to be kept even if you ask us to delete your data. We will tell you exactly what must be retained, and why.',
            'Access to personal information is restricted by role. We use reasonable administrative, technical and organisational safeguards against unauthorised access, loss, misuse, alteration and disclosure. No website, payment system or internet transmission can be guaranteed to be completely secure.',
          ],
        },
        {
          heading: '8. Children and minors',
          paragraphs: [
            'Our services are not intended for anyone under 18 without the involvement of a parent or guardian. We do not knowingly collect personal information from children. If you believe a child has given us personal information without appropriate consent, please contact us.',
          ],
        },
        {
          heading: '9. Third-party links',
          paragraphs: [
            'The website links to other websites and services, such as the payment page and social media. We are not responsible for their privacy practices, content or security. Please read their policies before you share information with them.',
          ],
        },
        {
          heading: '10. Your rights',
          paragraphs: [
            'Subject to the law, you may ask us for access to the personal information we hold about you, to correct or update it, to delete it or restrict its use, and to withdraw a consent you have given. Some information has to be kept for legal, tax, accounting, security or donation-record purposes.',
            whoToWriteTo,
          ],
        },
        {
          heading: '11. Updates to this policy',
          paragraphs: [
            'We may update this policy when our services, technology, the law or our practices change. The new version will be posted on this page with a revised “Last updated” date. If you keep using the website after an update, the revised policy applies.',
          ],
        },
      ]}
    />
  );
}
