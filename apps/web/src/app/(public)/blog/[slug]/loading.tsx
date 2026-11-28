import { PageShell } from '@/components/layout/page-shell';
import { BlogArticleSkeleton } from '@/components/sections/skeletons';

/** Shaped and spaced like `ArticleView`, so nothing moves when the article arrives. */
export default function Loading() {
  return (
    <div className="pb-16 pt-10 md:pb-24 md:pt-14">
      <PageShell>
        <BlogArticleSkeleton />
      </PageShell>
    </div>
  );
}
