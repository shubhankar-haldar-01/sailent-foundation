import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { ArticleEditor } from '@/components/admin/article-editor';
import { ArticleView } from '@/components/blog/article-view';
import { samplePost } from '@/lib/blog/sample-article';

export const metadata: Metadata = {
  title: 'Article preview (development)',
  robots: { index: false, follow: false },
};

/**
 * The blog article with a sample post (2026-11-27): every construct the
 * renderer draws, for design review and the e2e parity checks. Not part of the
 * product: production answers 404, as for the other /dev pages.
 *
 *   ?variant=short   one heading and two paragraphs, like most real posts
 *   ?variant=bare    no summary, photograph, author, tags or next reads
 *   ?view=editor     the same post in the admin editor, to compare with the page
 */
export default async function ArticlePreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ variant?: string; view?: string }>;
}) {
  if (process.env.APP_ENV === 'production') notFound();

  const { variant, view } = await searchParams;
  const post = samplePost(variant);

  if (view === 'editor') {
    return (
      <main id="main-content" data-surface="admin" className="bg-background min-h-dvh px-4 py-10">
        <div className="mx-auto max-w-[46.625rem]">
          <p id="preview-editor-label" className="text-body-sm text-muted-foreground mb-3">
            The sample article in the admin editor, at the blog form&rsquo;s width.
          </p>
          <ArticleEditor
            name="content"
            labelId="preview-editor-label"
            initialMarkdown={post.content ?? ''}
            media={[]}
          />
        </div>
      </main>
    );
  }

  return (
    <main id="main-content">
      <ArticleView post={post} />
    </main>
  );
}
