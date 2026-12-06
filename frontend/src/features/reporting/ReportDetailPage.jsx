// Owner: Hermosada
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { MapView } from '@/core/components/MapView'
import { PhoneHeader } from '@/core/components/PhoneFrame'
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
    <div className="pb-4">
      <PhoneHeader
        title={formatReportId(report.reportId)}
        back={<Link to="/app/reports" aria-label="Back to my reports" className="rounded-sm p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"><ArrowLeft aria-hidden className="size-5" /></Link>}
      />
      <div className="flex flex-col gap-5 p-4">
        <section className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">{report.category.name}</h2>
          <StatusBadge status={report.status} />
        </section>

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
            className="h-52"
          />
        </section>

        <p className="text-xs text-muted-foreground">Submitted {relativeTime(report.createdAt)}</p>
      </div>
    </div>
  )
}
