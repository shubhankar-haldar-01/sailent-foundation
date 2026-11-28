import { Card, CardContent, CardHeader, CardTitle, PageHeader } from '@sailent/ui';

import { AdminBackButton } from '@/components/admin/admin-back-button';
import { EventForm } from '@/components/admin/event-form';
import { listMedia, type AdminMedia } from '@/lib/admin/api';
import { can, currentActor } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export default async function NewEventPage() {
  const actor = await currentActor();
  const mediaOptions = can(actor, 'media.read')
    ? await listMedia({ visibility: 'public', limit: 100 })
        .then((res) => res.items)
        .catch(() => [] as AdminMedia[])
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="New event"
        breadcrumb={<AdminBackButton href="/admin/events">Back to events</AdminBackButton>}
        description="Creates an event or workshop. Initially saved as a draft with registration closed. Publish and open registration when details are finalized."
      />

      <Card className="border-border max-w-3xl">
        <CardHeader className="border-border border-b pb-4">
          <CardTitle className="text-base font-semibold">Event setup & schedule</CardTitle>
          <p className="text-caption text-muted-foreground mt-1">
            Specify venue, seat capacity and registration deadlines.
          </p>
        </CardHeader>
        <CardContent className="p-6">
          <EventForm mediaOptions={mediaOptions} />
        </CardContent>
      </Card>
    </div>
  );
}
