import { breadcrumbSchema, jsonLd, type BreadcrumbEntry } from '@/lib/seo/structured-data';

/**
 * A page's place in the site, for search engines only: BreadcrumbList
 * structured data, and NO visible trail.
 *
 * The owner removed the visible breadcrumb trail ("Home › Campaigns › …")
 * from the whole public website (2026-11-29: "i dont want this navigation in
 * public website"). The structured data stays, as it already did on the
 * campaigns and blog listing headers when their visible trails were taken out
 * (now the interior pages' `PageBanner`), so search results can still show where a page
 * sits. The entries are the page's real place in the site — nothing a visitor
 * would not find by following the header's own links.
 *
 * The admin's breadcrumbs (`components/admin/admin-breadcrumbs.tsx`) are
 * separate and unchanged.
 */
export function BreadcrumbData({ entries }: { entries: BreadcrumbEntry[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={jsonLd(breadcrumbSchema(entries))}
    />
  );
}
