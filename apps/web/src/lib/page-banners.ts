/**
 * The interior pages that carry a photo banner (owner, 2026-12-05: "i want
 * this type desigin my whole website hero section image"; "All pages except
 * Home"; "Admin uploads per page").
 *
 * The same list as the API's and the database's (`BANNER_PAGES` in
 * `@sailent/database`, the CHECK in migration 0046). Shared by the admin
 * screen and the public pages, so it carries no server-only import.
 */
export const BANNER_PAGES = [
  'campaigns',
  'programs',
  'stories',
  'events',
  'about',
  'team',
  'blog',
  'contact',
] as const;

export type BannerPage = (typeof BANNER_PAGES)[number];

/**
 * A page's hero shows one photo (owner, 2026-12-05: "instead of two image it
 * should be one"). The API refuses a second.
 */
export const MAX_BANNER_PHOTOS = 1;

/** Each page's name and address, as the admin lists them. */
export const BANNER_PAGE_INFO: Record<BannerPage, { label: string; href: string }> = {
  campaigns: { label: 'Campaigns', href: '/campaigns' },
  programs: { label: 'Programs', href: '/programs' },
  stories: { label: 'Stories', href: '/stories' },
  events: { label: 'Events', href: '/events' },
  about: { label: 'About', href: '/about' },
  team: { label: 'Team', href: '/team' },
  blog: { label: 'Blog', href: '/blog' },
  contact: { label: 'Contact', href: '/contact' },
};

export function isBannerPage(value: string): value is BannerPage {
  return (BANNER_PAGES as readonly string[]).includes(value);
}

/** One banner photo as the public site uses it. */
export interface BannerPhoto {
  url: string;
  width: number | null;
  height: number | null;
}
