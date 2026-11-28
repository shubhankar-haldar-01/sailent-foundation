import { Fragment } from 'react';
import Link from 'next/link';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  cn,
} from '@sailent/ui';

import { breadcrumbSchema, jsonLd, type BreadcrumbEntry } from '@/lib/seo/structured-data';

/**
 * Breadcrumbs, rendered visibly and as BreadcrumbList structured data from the
 * SAME array — markup that disagrees with the visible page is a search
 * guidelines violation, so they cannot drift apart.
 *
 * NOTE ON STRUCTURE: the separator is a SIBLING of the item, never a child.
 * `BreadcrumbSeparator` renders an `<li>`, and an `<li>` inside an `<li>` is
 * invalid HTML — the browser silently repairs it, which makes the client tree
 * differ from the server tree and produces a hydration failure on every page
 * carrying breadcrumbs. It cost a while to find because the symptom (a minified
 * React #418) looks nothing like the cause.
 *
 * `endsAtParent` (2026-11-27, the blog article): the trail stops at the page's
 * parent and does not repeat the title the page shows right under it, so every
 * entry is a link and none is the current page. Off by default: every other
 * page is unchanged.
 *
 * On touch screens each link gets an invisible 44×44 hit area (`touch-target`),
 * which the gap between crumbs leaves room for.
 */
export function Breadcrumbs({
  entries,
  className,
  endsAtParent = false,
}: {
  entries: BreadcrumbEntry[];
  className?: string;
  endsAtParent?: boolean;
}) {
  return (
    <>
      <Breadcrumb className={cn('mb-6', className)}>
        <BreadcrumbList>
          {entries.map((entry, index) => {
            const isLast = index === entries.length - 1;
            return (
              <Fragment key={entry.path}>
                <BreadcrumbItem>
                  {isLast && !endsAtParent ? (
                    <BreadcrumbPage>{entry.name}</BreadcrumbPage>
                  ) : (
                    <Link
                      href={entry.path}
                      className="hover:text-foreground focus-visible:outline-ring pointer-coarse:relative pointer-coarse:touch-target rounded-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      {entry.name}
                    </Link>
                  )}
                </BreadcrumbItem>
                {!isLast ? <BreadcrumbSeparator /> : null}
              </Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(breadcrumbSchema(entries))}
      />
    </>
  );
}
