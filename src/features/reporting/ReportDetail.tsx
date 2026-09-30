import { format } from 'date-fns'
import { ChevronLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { MapView } from '@/components/MapView'
import { PhoneHeader } from '@/components/PhoneFrame'
import { StatusBadge } from '@/components/StatusBadge'
import { formatReportId } from '@/lib/format'
import { pendingReviewSince } from '@/lib/logic'
import { findCategory, findReport, latestReview, useStore } from '@/lib/store'
import { cn } from '@/lib/utils'

const stamp = (iso: string) => format(new Date(iso), 'MMM d, h:mm a')

interface Step {
  label: string
  time: string
  detail?: string
}

export function ReportDetail() {
  const id = Number(useParams().id)
  const state = useStore()
  const report = findReport(state, id)

  const back = (
    <Link to="/app/reports" aria-label="Back to My Reports" className="-ml-1 rounded-md p-1 hover:bg-muted">
      <ChevronLeft className="size-5" />
    </Link>
  )

  if (!report) {
    return (
      <>
        <PhoneHeader title="Report" back={back} />
        <p className="p-4 text-sm text-muted-foreground">This report doesn't exist.</p>
      </>
    )
  }

  const category = findCategory(state, report.category_id)
  const media = state.media.filter((m) => m.report_id === report.report_id)
  const review = latestReview(state, report.report_id)
  const pendingSince = pendingReviewSince(state, report.report_id)

  // Status timeline. Reviewer and officer names are never shown to the reporter.
  const steps: Step[] = [{ label: 'Submitted', time: report.created_at }]
  if (pendingSince) steps.push({ label: 'Pending Review', time: pendingSince })
  if (review?.decision === 'Confirmed') steps.push({ label: 'Confirmed', time: review.reviewed_at })
  if (review?.decision === 'Dismissed')
    steps.push({ label: 'Dismissed', time: review.reviewed_at, detail: `Reason: ${review.reason}` })

  return (
    <>
      <PhoneHeader title={formatReportId(report.report_id)} back={back} />
      <div className="flex flex-col gap-6 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{category?.name}</h2>
          <StatusBadge status={report.status} />
        </div>

        <section aria-labelledby="timeline-heading">
          <h3 id="timeline-heading" className="mb-3 text-sm font-medium text-muted-foreground">
            Status
          </h3>
          <ol className="flex flex-col">
            {steps.map((step, i) => (
              <li key={step.label} className="relative flex gap-3 pb-4 last:pb-0">
                {i < steps.length - 1 && (
                  <span aria-hidden className="absolute top-3 left-[5px] h-full w-px bg-border" />
                )}
                <span
                  aria-hidden
                  className={cn(
                    'mt-1 size-[11px] shrink-0 rounded-full border-2 border-primary bg-background',
                    i === steps.length - 1 && 'bg-primary',
                  )}
                />
                <div className="flex flex-col">
                  <span className="text-sm font-medium">{step.label}</span>
                  <span className="text-sm text-muted-foreground">{stamp(step.time)}</span>
                  {step.detail && <span className="text-sm">{step.detail}</span>}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="description-heading" className="flex flex-col gap-1">
          <h3 id="description-heading" className="text-sm font-medium text-muted-foreground">
            Description
          </h3>
          <p className="text-sm">{report.description}</p>
          <p className="text-sm text-muted-foreground">Happened {stamp(report.occurred_at)}</p>        </section>

        <section aria-labelledby="photos-heading" className="flex flex-col gap-2">
          <h3 id="photos-heading" className="text-sm font-medium text-muted-foreground">
            Photos
          </h3>
          {media.length === 0 ? (
            <div className="flex h-20 items-center justify-center rounded-md border bg-muted text-sm text-muted-foreground">
              No photos
            </div>
          ) : (
            <ul className="grid grid-cols-3 gap-2">
              {media.map((m, i) => (
                <li key={m.media_id}>
                  <img
                    src={m.file_path}
                    alt={`Photo ${i + 1}`}
                    className="aspect-square w-full rounded-md border object-cover"
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="location-heading" className="flex flex-col gap-2">
          <h3 id="location-heading" className="text-sm font-medium text-muted-foreground">
            Location
          </h3>
          <MapView
            center={[report.latitude, report.longitude]}
            markers={[{ id: report.report_id, position: [report.latitude, report.longitude] }]}
            label="Report location"
            className="h-40"
          />
        </section>
      </div>
    </>
  )
}
