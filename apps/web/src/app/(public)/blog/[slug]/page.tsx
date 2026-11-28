import { notFound, permanentRedirect } from 'next/navigation';
import type { Metadata } from 'next';

import { ArticleView } from '@/components/blog/article-view';
import { buildMetadata } from '@/lib/seo/metadata';
import { blogPostingSchema, jsonLd } from '@/lib/seo/structured-data';
import { plainTextFrom } from '@/lib/blog/markdown';
import { getBlogPost, type BlogPostDetail } from '@/lib/content';

/*
  ══════════════════════════════════════════════════════════════════════════
  NO `generateStaticParams`, AND THAT IS DELIBERATE.

  The previous version listed all eight mock posts and pre-rendered them. This
  route is now dynamic, for two reasons:

  1. DRAFTS MUST NOT LEAK THROUGH THE BUILD. Pre-rendering means asking the API
     for a list of slugs at build time and trusting it. The public list only
     ever contains published posts, so it would be correct today — but a route
     whose safety depends on a build-time snapshot fails silently the moment
     something is unpublished, because the old HTML stays on disk.

  2. UNPUBLISHING MUST TAKE EFFECT. An archived article has to stop being
     readable immediately, not at the next deployment.

  The cost is a request per view rather than a file, which `publicCache` in the
  content layer absorbs with a 300-second revalidate and a `blog` tag that the
  admin actions invalidate on every publish.
  ══════════════════════════════════════════════════════════════════════════
*/

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const result = await getBlogPost((await params).slug);

  if (!result || 'redirectTo' in result) {
    return buildMetadata({ title: 'Article not found', path: '/blog', noIndex: true });
  }

  /*
    THE `noIndex` IS GONE. It was there because the posts were invented; every
    post reaching this page is now a published row somebody wrote.

    The SEO fields fall back rather than being required: an editor who writes
    neither still gets a sensible title and a description drawn from the
    summary, or from the opening of the article itself.
  */
  return buildMetadata({
    title: result.metaTitle ?? result.title,
    description:
      result.metaDescription ?? result.excerpt ?? (plainTextFrom(result.content) || undefined),
    path: `/blog/${result.slug}`,
    type: 'article',
    ...(result.publishedAt ? { publishedAt: result.publishedAt } : {}),
    modifiedAt: result.updatedAt,
    ...(result.featuredImageUrl
      ? { image: { url: result.featuredImageUrl, alt: result.featuredImageAlt ?? result.title } }
      : {}),
    /*
      An article first published elsewhere points at the original. Left null —
      which is the normal case — `buildMetadata` makes the page its own
      canonical, which is the honest default.
    */
    ...(result.canonicalUrl ? { canonicalOverride: result.canonicalUrl } : {}),
  });
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getBlogPost(slug);

  if (!result) notFound();

  /*
    A renamed article 301s to its current address rather than 404ing. The API
    resolves the retired slug through `slug_history`, which is the same
    mechanism campaigns and programmes already use.
  */
  if ('redirectTo' in result) permanentRedirect(`/blog/${result.redirectTo}`);

  const post: BlogPostDetail = result;
  const schema = blogPostingSchema({
    title: post.title,
    slug: post.slug,
    description: post.metaDescription ?? post.excerpt,
    imageUrl: post.featuredImageUrl,
    authorName: post.authorName,
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
  });

  return (
    <>
      {schema ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(schema)} />
      ) : null}

      {/*
        The article itself — one centred reading column (owner, 2026-11-27;
        AGENTS.md §11 item 32). `ArticleView` is shared with the development
        preview, so the markup checked there is the markup that ships.
      */}
      <ArticleView post={post} />
    </>
  );
}
