import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  PageHeader,
  Alert,
  formatCurrency,
} from '@sailent/ui';
import { FileSpreadsheet, HeartHandshake, Flag } from 'lucide-react';
import {
  EXPORT_DATASETS,
  EXPORT_DATASET_KEYS,
  datasetPermission,
  type ExportDataset,
} from '@sailent/validation';

import { ExportDownload } from '@/components/admin/export-download';
import { ExportLinks, RangePicker, Stat } from '@/components/admin/report-controls';
import { ReauthPanel } from '@/components/admin/reauth-panel';
import { AdminApiError, campaignReport, donationReport } from '@/lib/admin/api';
import { can, currentActor } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

/** The last 30 days, when nobody has said otherwise. */
function defaultRange(): { from: string; to: string } {
  const today = new Date();
  const start = new Date(today.getTime() - 29 * 86_400_000);
  const iso = (date: Date) => date.toISOString().slice(0, 10);
  return { from: iso(start), to: iso(today) };
}

/**
 * Reports.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * EVERY FIGURE HERE IS ADMINISTRATIVE, AND SAYS SO.
 *
 * A14 governs what the public site may claim; this screen is not the public
 * site. It shows pending money, failed payments and applications that were
 * turned down — the things a public "impact" page must never imply. Keeping
 * them apart is why the reports module has no public controller.
 *
 * NO "IMPACT METRICS" SECTION (owner, 2026-11-29: "remove this from reports
 * page"). It summed the impact updates dated in the range, which no admin page
 * creates, so it was always empty; the API's `admin/reports/impact` and the
 * impact CSV export are unchanged.
 * ══════════════════════════════════════════════════════════════════════════
 */
export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string;
    to?: string;
    exportError?: string;
    exportMessage?: string;
    /** The export that was refused for a password (set by the export route). */
    dataset?: string;
    /** The export to start now that the password is confirmed. */
    download?: string;
  }>;
}) {
  const params = await searchParams;
  const fallback = defaultRange();
  const range = { from: params.from || fallback.from, to: params.to || fallback.to };
  const actor = await currentActor();
  const rangeQuery = `from=${encodeURIComponent(range.from)}&to=${encodeURIComponent(range.to)}`;

  const exportable = EXPORT_DATASET_KEYS.filter((dataset: ExportDataset) => {
    const extra = datasetPermission(dataset);
    return can(actor, 'reports.export') && (!extra || can(actor, extra));
  });
  const asked = (value: string | undefined) =>
    exportable.find((dataset) => dataset === value) ?? null;

  /*
    A failed download comes back here as a flag, because a download cannot
    render a password prompt. Once the password is confirmed the panel goes to
    `returnTo` — this page WITHOUT the flag, so it does not ask again, and with
    the export that was asked for, which is then started (`ExportDownload`).
    It used to come back to the flagged address and ask again, for ever
    (2026-11-29, owner: "fix them these are not working").
  */
  if (params.exportError === 'REAUTH_REQUIRED') {
    const dataset = asked(params.dataset);
    return (
      <ReauthPanel
        returnTo={`/admin/reports?${rangeQuery}${dataset ? `&download=${dataset}` : ''}`}
        what="An export is a file of real records leaving the platform."
      />
    );
  }
  const download = asked(params.download);

  let donations;
  let campaigns;
  let failure: string | null = null;

  try {
    [donations, campaigns] = await Promise.all([donationReport(range), campaignReport(range)]);
  } catch (error) {
    if (error instanceof AdminApiError && error.code === 'REAUTH_REQUIRED') {
      return <ReauthPanel returnTo="/admin/reports" what="These are the platform's figures." />;
    }
    failure =
      error instanceof AdminApiError ? error.message : 'Could not build those reports just now.';
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Administrative reports"
        description="Donations and campaigns over the selected date range. Figures represent administrative ledger states including pending and reconciling items."
      />

      <Card>
        <CardContent className="p-4">
          <RangePicker from={range.from} to={range.to} />
        </CardContent>
      </Card>

      {params.exportError ? (
        <Alert variant="destructive">
          {params.exportMessage ?? 'That export could not be produced.'}
        </Alert>
      ) : null}

      {failure ? <Alert variant="destructive">{failure}</Alert> : null}

      {download ? (
        <ExportDownload
          href={`/api/reports/export?dataset=${download}&${rangeQuery}`}
          label={EXPORT_DATASETS[download].label}
          cleanUrl={`/admin/reports?${rangeQuery}`}
        />
      ) : null}

      {donations ? (
        <section aria-labelledby="donations-report" className="space-y-4">
          <div className="flex items-center gap-2">
            <HeartHandshake className="text-primary h-5 w-5" />
            <h2 id="donations-report" className="text-foreground text-lg font-medium">
              Donation summary
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Stat
              label="Captured funds"
              value={formatCurrency(donations.totals.capturedPaise)}
              hint="Successful payments only"
            />
            <Stat
              label="Total donations"
              value={donations.totals.donations}
              hint="Across all transaction states"
            />
            <Stat label="Distinct donors" value={donations.totals.distinctDonors} />
          </div>

          <Card className="overflow-hidden">
            <CardHeader className="border-border bg-muted/20 border-b px-5 py-3">
              <CardTitle className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
                Payment state breakdown
              </CardTitle>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[32rem] text-left text-sm">
                <thead className="border-border bg-muted/40 text-muted-foreground border-b text-xs font-semibold uppercase tracking-wider">
                  <tr>
                    <th scope="col" className="px-5 py-3">
                      Payment state
                    </th>
                    <th scope="col" className="px-5 py-3">
                      Transactions
                    </th>
                    <th scope="col" className="px-5 py-3">
                      Total amount
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {donations.byStatus.map((row) => (
                    <tr key={row.status} className="hover:bg-muted/30 transition-colors">
                      <td className="text-foreground px-5 py-3 text-xs font-semibold uppercase">
                        {row.status}
                      </td>
                      <td className="text-foreground px-5 py-3 tabular-nums">{row.count}</td>
                      <td className="text-foreground px-5 py-3 font-semibold tabular-nums">
                        {formatCurrency(row.amountPaise)}
                      </td>
                    </tr>
                  ))}
                  {donations.byStatus.length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="text-muted-foreground px-5 py-6 text-center text-xs"
                      >
                        No donation records found in the selected date range.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </Card>
        </section>
      ) : null}

      {campaigns ? (
        <section aria-labelledby="campaigns-report" className="space-y-4">
          <div className="flex items-center gap-2">
            <Flag className="text-primary h-5 w-5" />
            <h2 id="campaigns-report" className="text-foreground text-lg font-medium">
              Campaign performance
            </h2>
          </div>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <thead className="border-border bg-muted/40 text-muted-foreground border-b text-xs font-semibold uppercase tracking-wider">
                  <tr>
                    <th scope="col" className="px-5 py-3">
                      Campaign title
                    </th>
                    <th scope="col" className="px-5 py-3">
                      Raised in range
                    </th>
                    <th scope="col" className="px-5 py-3">
                      Donations in range
                    </th>
                    <th scope="col" className="px-5 py-3">
                      Lifetime raised
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {campaigns.items.slice(0, 15).map((row) => (
                    <tr key={row.id} className="hover:bg-muted/30 transition-colors">
                      <td className="text-foreground px-5 py-3 font-medium">{row.title}</td>
                      <td className="text-foreground px-5 py-3 font-semibold tabular-nums">
                        {formatCurrency(row.inRangePaise)}
                      </td>
                      <td className="text-foreground px-5 py-3 tabular-nums">
                        {row.inRangeDonations}
                      </td>
                      <td className="text-muted-foreground px-5 py-3 tabular-nums">
                        {formatCurrency(row.lifetimePaise)}
                      </td>
                    </tr>
                  ))}
                  {campaigns.items.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="text-muted-foreground px-5 py-6 text-center text-xs"
                      >
                        No campaign activity found in the selected date range.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </Card>
        </section>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileSpreadsheet className="text-primary h-4 w-4" />
            Statutory & operational data exports
          </CardTitle>
          <CardDescription>
            Download verifiable CSV records for reconciliation and compliance reporting.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ExportLinks from={range.from} to={range.to} allowed={exportable} />
        </CardContent>
      </Card>
    </div>
  );
}
