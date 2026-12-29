import { Skeleton } from '@sailent/ui';

import { PageShell } from '@/components/layout/page-shell';

/**
 * Arriving at a story. The same shape as `page.tsx` — the wide photograph
 * first, the centred title and facts under it, a hairline, then the chapters
 * beside the sidebar (2026-12-08) — so nothing moves when the real page
 * replaces this.
 */
export default function Loading() {
  return (
    <div aria-busy="true">
      <p role="status" className="sr-only">
        Loading story…
      </p>
      <PageShell className="pt-6 lg:pt-8">
        <Skeleton className="aspect-[1000/567] w-full rounded-xl lg:aspect-[2.2/1]" />
        <Skeleton className="mx-auto mt-8 h-8 w-3/4 max-w-[32rem] lg:mt-10 lg:h-9" />
        <Skeleton className="mx-auto mt-5 h-10 w-full max-w-[28rem]" />
        <div className="border-border mt-8 border-t lg:mt-10" />
      </PageShell>
      <PageShell className="pb-14 pt-10 lg:pt-12">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:gap-x-14 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:gap-x-20">
          <div className="space-y-10">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="grid grid-cols-[4rem_minmax(0,1fr)] gap-x-5 sm:gap-x-7">
                <Skeleton className="size-16 rounded-full" />
                <div>
                  <Skeleton className="h-7 w-48" />
                  <Skeleton className="mt-4 h-4 w-full" />
                  <Skeleton className="mt-2 h-4 w-11/12" />
                  <Skeleton className="mt-2 h-4 w-4/5" />
                </div>
              </div>
            ))}
          </div>
          <Skeleton className="h-[28rem] rounded-2xl" />
        </div>
      </PageShell>
    </div>
  );
}
