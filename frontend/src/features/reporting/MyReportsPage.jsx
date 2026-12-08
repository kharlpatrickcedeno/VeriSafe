// Owner: Hermosada
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/core/components/StatusBadge'
import { useMyReports } from './api'
import { formatReportId, relativeTime } from '@/lib/format'

export function MyReportsPage() {
  const reports = useMyReports()

  return (
    <div className="flex flex-col gap-4 p-4 md:mx-auto md:w-full md:max-w-7xl md:gap-8 md:px-8 md:py-10 lg:px-12">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold md:text-3xl">My reports</h1>
          <p className="text-sm text-muted-foreground md:text-base">Updates on incidents you submitted.</p>
        </div>
        <Button asChild size="sm" className="md:h-10 md:px-4 md:text-sm"><Link to="/app/report">New report</Link></Button>
      </header>
      {reports.isPending ? (
        <p className="text-sm text-muted-foreground" role="status">Loading your reports…</p>
      ) : reports.isError ? (
        <p className="text-sm text-destructive" role="alert">Couldn't load your reports: {reports.error.message}</p>
      ) : reports.data.length === 0 ? (
        <p className="text-sm text-muted-foreground">You haven't submitted any reports.</p>
      ) : (
        <ul className="flex flex-col gap-2 md:gap-3">
          {reports.data.map((report) => (
            <li key={report.reportId}>
              <Link
                to={`/app/reports/${report.reportId}`}
                className="flex items-center justify-between gap-3 rounded-lg border p-3 outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring md:gap-4 md:rounded-xl md:px-5 md:py-4"
              >
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="font-medium md:text-base">{report.category.name}</span>
                  <span className="text-xs text-muted-foreground md:text-sm">
                    {formatReportId(report.reportId)} · {relativeTime(report.createdAt)}
                  </span>
                </span>
                <StatusBadge status={report.status} className="shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
