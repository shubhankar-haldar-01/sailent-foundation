import { Alert, Card, CardContent, PageHeader } from '@sailent/ui';
import { ShieldAlert } from 'lucide-react';

import { PageBannersForm } from '@/components/admin/page-banners-form';
import { AdminApiError, getPageBanners, listMedia } from '@/lib/admin/api';
import { can, currentActor } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

const TITLE = 'Page banners';
const DESCRIPTION =
  'The photos at the top of the Campaigns, Programs, Stories, Events, About, Team, Blog and Contact pages. One per page, from the media library, shown beside the page’s title. Every change is recorded in the audit log.';

/**
 * The photo banners of the interior pages (owner, 2026-12-05). Opens with
 * `page.read`, as the API's list; saving needs `page.update`, and a reader
 * sees the photos without the picker.
 */
export default async function AdminPageBannersPage() {
  const actor = await currentActor();

  if (!can(actor, 'page.read')) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center p-12 text-center">
          <ShieldAlert className="text-muted-foreground/40 mb-3 h-10 w-10" aria-hidden="true" />
          <p className="text-foreground text-sm font-medium">Access restricted</p>
          <p className="text-muted-foreground mt-1 text-xs">
            You do not have permission to view the page banners.
          </p>
        </CardContent>
      </Card>
    );
  }

  const canEdit = can(actor, 'page.update');

  try {
    const [banners, media] = await Promise.all([
      getPageBanners(),
      canEdit && can(actor, 'media.read')
        ? listMedia({ visibility: 'public', limit: 100 })
            .then((page) => page.items)
            .catch(() => [])
        : Promise.resolve([]),
    ]);

    return (
      <div className="space-y-6">
        <PageHeader title={TITLE} description={DESCRIPTION} />
        <PageBannersForm banners={banners} media={media} canEdit={canEdit} />
      </div>
    );
  } catch (error) {
    return (
      <div className="space-y-4">
        <PageHeader title={TITLE} description={DESCRIPTION} />
        <Alert variant="destructive">
          {error instanceof AdminApiError ? error.message : 'Could not load the banners just now.'}
        </Alert>
      </div>
    );
  }
}
