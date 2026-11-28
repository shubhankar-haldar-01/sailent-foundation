import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { formatDate } from '@sailent/ui';

import type { BlogPostSummary } from '@/lib/content/blog';

/**
 * The next reads under an article: the three newest OTHER posts (the API's
 * `related`), labelled for what they are — never "Related", which they are not.
 *
 * Plain text rows on the page ground (owner, 2026-11-27; AGENTS.md §11 item 32):
 * no cards, thumbnails or excerpts — a post without a photograph would show a
 * generated illustration, and text keeps the end of the page quiet. The whole
 * row is the link; the title is never clamped. Rows are `li`, never `article`,
 * so the page keeps exactly one `<article>`.
 */
export function LatestArticles({ posts }: { posts: BlogPostSummary[] }) {
  if (posts.length === 0) return null;

  return (
    <nav aria-labelledby="latest-articles" className="mt-16 md:mt-20">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 id="latest-articles" className="text-h4 text-foreground">
          Latest articles
        </h2>
        <Link
          href="/blog"
          className="text-primary text-body-sm inline-flex min-h-11 items-center gap-1.5 font-medium underline-offset-[0.18em] hover:underline"
        >
          All articles
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <ul className="border-border mt-2 border-t">
        {posts.map((item) => (
          <li key={item.slug} className="border-border group relative border-b py-5">
            <h3 className="text-body-lg text-foreground leading-snug">
              <Link
                href={`/blog/${item.slug}`}
                className="focus-visible:after:outline-ring group-hover:text-primary decoration-1 underline-offset-[0.18em] after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 group-hover:underline"
              >
                {item.title}
              </Link>
            </h3>
            {item.publishedAt ? (
              <p className="text-body-sm text-muted-foreground mt-1 tabular-nums">
                <time dateTime={item.publishedAt}>{formatDate(item.publishedAt)}</time>
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </nav>
  );
}
