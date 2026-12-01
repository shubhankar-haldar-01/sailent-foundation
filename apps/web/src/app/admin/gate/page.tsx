import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

import { Badge } from '@sailent/ui';
import { GateHubLive, type GateHubData } from '@/components/admin/gate-hub-live';
import { adminFetch, type AdminEvent, type Paginated } from '@/lib/admin/api';
import { can, currentActor } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export default async function GateHubPage() {
  const actor = await currentActor();
  if (!actor) {
    redirect('/admin/login?next=/admin/gate');
  }

  if (!can(actor, 'event.attendance') && !can(actor, 'event.manage')) {
    redirect('/admin');
  }

  /*
    Published events only: a draft or archived event is never at the gate.
    The numbers are worked out by `gateHubSummary` (lib/admin/gate-hub.ts):
    today's and upcoming events, counted in PEOPLE booked and admitted (owner,
    2026-11-27). `GateHubLive` re-reads them every 10 seconds. A failed read
    here is passed on as null — the hub then says it could not load, rather
    than showing zeros, and tries again at once.
  */
  let initial: GateHubData | null = null;
  try {
    const res = await adminFetch<Paginated<AdminEvent>>('admin/events', {
      query: { status: 'published', limit: 100, sort: '-startDate' },
    });
    initial = { events: res.items, truncated: res.pagination.total > res.items.length };
  } catch {
    initial = null;
  }
  const renderedAt = new Date().toISOString();

  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col font-sans">
      {/* Top Header Bar */}
      <header className="border-border/80 bg-surface/95 sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b px-4 backdrop-blur-md sm:px-8">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/events"
            className="border-border bg-background text-foreground sweep-fill flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all duration-300 motion-reduce:transition-none"
          >
            <ArrowLeft className="size-3.5" />
            <span className="hidden sm:inline">Admin dashboard</span>
          </Link>
          <div className="bg-border h-4 w-px" />
          <div className="flex items-center gap-2">
            <span className="relative flex size-2.5">
              <span className="bg-success absolute inline-flex h-full w-full animate-ping rounded-full opacity-75" />
              <span className="bg-success relative inline-flex size-2.5 rounded-full" />
            </span>
            <span className="text-foreground text-sm font-bold tracking-tight">
              Sailent gate operations hub
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge
            variant="neutral"
            className="text-2xs border-border bg-muted text-foreground gap-1.5 font-mono"
          >
            <ShieldCheck className="text-success size-3.5" />
            Active session
          </Badge>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col p-4 sm:p-8 lg:p-10">
        <GateHubLive
          initial={initial}
          renderedAt={renderedAt}
          canManage={can(actor, 'event.manage')}
        />
      </main>
    </div>
  );
}
