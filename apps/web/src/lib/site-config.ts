/**
 * Site configuration.
 *
 * Single source of truth for navigation and site identity, so the header,
 * footer, sitemap and breadcrumbs cannot disagree about what exists.
 *
 * Navigation follows the Phase 0 information architecture
 * (docs/information-architecture.md §2.1): seven primary items is the practical
 * ceiling before a nav becomes a menu nobody reads. Stories, Events, Team,
 * Contact and FAQ live in the footer and in contextual links — a nav of
 * thirteen items serves nobody.
 */

export interface NavItem {
  label: string;
  href: string;
  description?: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const siteConfig = {
  name: 'Sailent Foundation',
  /**
   * Lockup tagline, shown under the wordmark in the header and footer.
   *
   * PLACEHOLDER. A tagline is a brand decision the organization makes, not one
   * the build makes for it — this is a plain, defensible line that occupies the
   * right amount of space so the lockup can be judged. Replace it.
   */
  tagline: 'People • Progress • Possibilities',
  /**
   * Default meta description. Placeholder copy, replaced with the
   * organization's own wording before launch.
   */
  description:
    'Sailent Foundation works alongside government schools, health centres and village committees across six districts — supporting education, healthcare, child welfare and livelihoods where the barrier is cost rather than willingness.',
  url: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
  locale: 'en_IN',
} as const;

/**
 * Primary navigation.
 *
 * Eight plain links, no menus (see the Home and Team notes below). Phase 0
 * capped the nav at seven because beyond that it stops being navigation and
 * becomes a menu nobody reads. Blog is a plain link: the Resources menu
 * it sat in was taken off at the owner's request (2026-10-16), once FAQ had
 * left it and Blog was its only item.
 */
export interface NavEntry extends NavItem {
  children?: NavItem[];
  /**
   * The group's links in the phone menu, where they differ from the desktop
   * dropdown — the owner's mobile menu design (2026-10-07) lists its own.
   * Falls back to `children`.
   */
  mobileChildren?: NavItem[];
}

export const primaryNav: NavEntry[] = [
  /*
    NO "HOME" ITEM, AND THIS ORDER (owner, 2026-11-29: "remove the home button
    from the navbar and then re arrange the button campaigns, programs, team,
    stories, events, about"; then "about should be in last"). The logo is the
    link home, as it always was. Blog, which the request did not name, stays,
    before About.
  */
  { label: 'Campaigns', href: '/campaigns' },
  { label: 'Programs', href: '/programs' },
  // Team (owner, 2026-11-22): its own top-level link to /team.
  { label: 'Team', href: '/team' },
  /*
    No "Impact" item: removed from navigation and routes at the client's request.
  */
  { label: 'Stories', href: '/stories' },
  /*
    EVENTS, A PLAIN LINK. It was "Get involved" (Volunteer, Events); the
    volunteer programme was removed on 2026-11-22 (owner: the field work is
    done by staff), which left Events on its own.
  */
  { label: 'Events', href: '/events' },
  /*
    BLOG, NOT A "RESOURCES" MENU (owner, 2026-10-16). No FAQ item either, on
    a desktop or in the phone menu: /faq still exists and the footer's
    Information column links to it.
  */
  { label: 'Blog', href: '/blog' },
  { label: 'About', href: '/about' },
];

/**
 * The single primary call to action. Present at every breakpoint. To the
 * campaigns: a gift starts from a campaign's own page (owner, 2026-11-29: the
 * /donate page removed, "kindly remove the donate page i dont want it").
 */
export const primaryCta: NavItem = { label: 'Donate now', href: '/campaigns' };

/**
 * Footer navigation — two short link columns, plus the contact block the
 * footer renders itself (owner decision, 2026-10-15: "like the reference").
 *
 * EVERY LINK IS A REAL, DISTINCT PAGE. The earlier sixteen links included
 * ones that were dead or misleading, and they were removed rather than kept
 * for their labels:
 *   • "Our Impact" — `AGENTS.md` §11 item 5 says no Impact link in the footer;
 *   • "Transparency" — `/about#transparency`, an anchor that does not exist;
 *   • "Careers" and "Partner With Us" — no such pages, both opened Contact;
 *   • the seven area links — campaign filters, two of them ("Food Security",
 *     "Livelihood") for areas no programme has; Programs is one link now;
 *   • "Donate" — the footer's Donate now button stood beside it; that button
 *     was itself taken out on 2026-10-16 (owner), so the footer has no donate
 *     action — the pages' own buttons and the phone menu's carry it;
 *   • "Your Account" — the header carries Login / Sign up on every page.
 */
export const footerNav: NavGroup[] = [
  {
    label: 'Explore',
    items: [
      { label: 'Programs', href: '/programs' },
      { label: 'Campaigns', href: '/campaigns' },
      { label: 'Stories', href: '/stories' },
      { label: 'Events', href: '/events' },
    ],
  },
  {
    label: 'Information',
    items: [
      { label: 'About us', href: '/about' },
      // Owner, 2026-12-01: "add blogs button link here make sure the order should
      // after about page". Labelled as in the header's navigation.
      { label: 'Blog', href: '/blog' },
      // No "FAQ": the page was removed (owner, 2026-12-01; AGENTS.md §11 item 42).
      { label: 'Contact us', href: '/contact' },
      // Owner, 2026-12-01: "in footer here add that privacy policy page link".
      // It is also in the legal row under the footer (`legalNav`), as before.
      { label: 'Privacy policy', href: '/privacy-policy' },
    ],
  },
];

/**
 * The mobile footer's "Campaigns" group.
 *
 * The phone design adds this fifth group; the desktop footer's column grid has
 * no slot for it, so it is kept apart from `footerNav`. Each link is a real
 * view of the campaign listing — its status filter — not a page of its own.
 */
export const footerCampaignsGroup: NavGroup = {
  label: 'Campaigns',
  items: [
    { label: 'All campaigns', href: '/campaigns' },
    { label: 'Closed campaigns', href: '/campaigns?status=closed' },
    { label: 'Completed campaigns', href: '/campaigns?status=completed' },
  ],
};

/**
 * The footer's legal row.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THERE IS NO REFUND POLICY LINK, AND THIS IS A DELIBERATE INSTRUCTION RATHER
 * THAN AN OVERSIGHT (Phase 9 §59).
 *
 * The page and the link were both removed in Phase 9: the platform implements
 * no refunds, and the instruction is that it must not display refund policy,
 * links, information or terms.
 *
 * WHAT THAT LEAVES OPEN, recorded here because it is the kind of thing that is
 * discovered at the worst moment: Razorpay's merchant terms require every
 * merchant to publish a visible refund and cancellation policy. "Donations are
 * final" is one, and it now lives nowhere on this site. If Razorpay asks for
 * it during onboarding or a review, it needs hosting somewhere — and this note
 * exists so that whoever is asked knows why it is absent rather than assuming
 * it was forgotten.
 *
 * Since 2026-12-01 the terms of use carry the owner's refund terms (§7), so
 * that gap is closed there.
 *
 * NO DONATION POLICY either (owner, 2026-12-02: "remove this page
 * donation-policy"). The page is gone and `/donation-policy` redirects to the
 * terms of use (`next.config.ts`); how gifts are taken, receipted and claimed
 * under 80G is in the terms (§3–§5).
 * ══════════════════════════════════════════════════════════════════════════
 */
export const legalNav: NavItem[] = [
  { label: 'Privacy policy', href: '/privacy-policy' },
  { label: 'Terms of use', href: '/terms' },
];
