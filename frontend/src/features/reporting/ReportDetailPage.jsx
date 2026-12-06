// Owner: Hermosada
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { MapView } from '@/core/components/MapView'
import { StatusBadge } from '@/core/components/StatusBadge'
import { formatCoords, formatReportId, relativeTime } from '@/lib/format'
import { ReportMediaGallery } from './components/ReportMediaGallery'
import { useReport } from './api'

export function ReportDetailPage() {
  const { id } = useParams()
  const reportQuery = useReport(id)

  if (reportQuery.isPending) {
    return <p className="p-4 text-sm text-muted-foreground" role="status">Loading report…</p>
  }
  if (reportQuery.isError) {
    return <p className="p-4 text-sm text-destructive" role="alert">Couldn't load the report: {reportQuery.error.message}</p>
  }
  const report = reportQuery.data
  const center = [report.latitude, report.longitude]
  const timeline = [
    { label: 'Submitted', time: report.createdAt },
    ...(report.pendingReviewAt ? [{ label: 'Prioritized for review', time: report.pendingReviewAt }] : []),
    ...(['CONFIRMED', 'DISMISSED'].includes(report.status)
      ? [{ label: report.status === 'CONFIRMED' ? 'Confirmed' : 'Dismissed', time: report.updatedAt }]
      : []),
  ]

  return (
    <div className="pb-4 md:mx-auto md:w-full md:max-w-7xl md:pb-10">
      <header className="sticky top-0 z-10 flex h-12 items-center gap-2 border-b bg-background px-4 md:top-4 md:mx-8 md:mt-6 md:h-auto md:gap-4 md:rounded-xl md:border md:bg-background/90 md:px-5 md:py-4 md:shadow-sm md:backdrop-blur lg:mx-12">
        <Link
          to="/app/reports"
          aria-label="Back to my reports"
          className="flex shrink-0 items-center justify-center rounded-sm p-1 outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring md:h-10 md:gap-2 md:rounded-lg md:border md:bg-muted/60 md:px-3 md:hover:bg-muted"
        >
          <ArrowLeft aria-hidden className="size-5" />
          <span className="hidden text-sm font-medium md:inline">Back to reports</span>
        </Link>
        <div className="min-w-0">
          <p className="hidden text-xs font-medium uppercase tracking-wider text-muted-foreground md:block">Incident report</p>
          <h1 className="truncate text-base font-semibold md:text-2xl md:tracking-tight">{formatReportId(report.reportId)}</h1>
        </div>
      </header>
      <div className="grid gap-5 p-4 md:grid-cols-2 md:gap-8 md:px-8 md:py-10 lg:px-12">
        <section className="flex flex-wrap items-center justify-between gap-3 md:col-span-2">
          <h2 className="text-base font-semibold">{report.category.name}</h2>
          <StatusBadge status={report.status} />
        </section>

        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">Status updates</h3>
            <ol className="flex flex-col gap-3 border-l pl-4">
              {timeline.map((item) => (
                <li key={`${item.label}-${item.time}`} className="relative flex flex-col gap-0.5 text-sm">
                  <span aria-hidden className="absolute -left-[1.32rem] top-1.5 size-2 rounded-full bg-primary" />
                  <span>{item.label}</span>
                  <time dateTime={item.time} className="text-xs text-muted-foreground">{relativeTime(item.time)}</time>
                </li>
              ))}
            </ol>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">Description</h3>
            <p className="whitespace-pre-line text-sm">{report.description}</p>
          </section>
        </div>

        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">Photos</h3>
            <ReportMediaGallery media={report.media} />
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">Incident location</h3>
            <p className="text-xs text-muted-foreground">{formatCoords(report.latitude, report.longitude)}</p>
            <MapView
              center={center}
              zoom={17}
              markers={[{ id: report.reportId, position: center }]}
              label={`Location of report ${formatReportId(report.reportId)}`}
              className="h-52 md:h-80"
            />
          </section>
        </div>

      </div>
    </div>
  )
}
