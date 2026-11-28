'use client';

import { Share2 } from 'lucide-react';
import { Button } from '@sailent/ui';

import { shareLink } from '@/lib/feedback/share-link';

/**
 * One quiet Share at the end of an article (owner, 2026-11-27; AGENTS.md §11
 * item 32): the platform's sheet on a phone, else copy with the "Link copied"
 * pill. Never sticky, never counted, no network icons or third-party scripts.
 *
 * The URL is this page's origin and path only, so nothing in the query string
 * or hash travels with it.
 */
export function ShareArticle({ title, path }: { title: string; path: string }) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={() =>
        void shareLink({ title, url: new URL(path, window.location.origin).toString() })
      }
    >
      <Share2 aria-hidden="true" />
      Share
    </Button>
  );
}
