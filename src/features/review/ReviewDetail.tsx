import { format, formatDistanceStrict } from 'date-fns'
import { ChevronLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { MapView } from '@/components/MapView'
import { SeverityBadge } from '@/components/SeverityBadge'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { CORROBORATION_RADIUS_M } from '@/lib/config'
import { ANONYMOUS_REPORTER, formatReportId, weightToLevel } from '@/lib/format'
import { getCorroborations } from '@/lib/logic'
import { findCategory, findReport, findUser, latestReview, useStore } from '@/lib/store'
import { ConfirmDialog } from './ConfirmDialog'
import { DismissDialog } from './DismissDialog'

const stamp = (iso: string) => format(new Date(iso), 'MMM d, yyyy h:mm a')

function timeGap(otherIso: string, thisIso: string) {
  const gap = formatDistanceStrict(new Date(otherIso), new Date(thisIso))
  return otherIso < thisIso ? `${gap} before` : `${gap} after`
}

export function ReviewDetail() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const state = useStore()
  const report = findReport(state, id)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [dismissOpen, setDismissOpen] = useState(false)
  const [criticalPromptOpen, setCriticalPromptOpen] = useState(false)

  if (!report) {
    return <p className="p-4 md:p-6 text-sm text-muted-foreground">This report doesn't exist.</p>
  }

  const code = formatReportId(report.report_id)
  const category = findCategory(state, report.category_id)!
  const media = state.media.filter((m) => m.report_id === report.report_id)
  const corroborations = getCorroborations(state, report.report_id)
  const review = latestReview(state, report.report_id)
  const isOpen = report.status === 'Unverified' || report.status === 'Pending Review'
  const reporter = report.anonymous_flag ? ANONYMOUS_REPORTER : findUser(state, report.user_id)?.name
  const position: [number, number] = [report.latitude, report.longitude]

  function handleConfirmed(priority: string) {
    setConfirmOpen(false)
    toast.success(`${code} confirmed.`)
    if (priority === 'Critical') setCriticalPromptOpen(true)
    else navigate('/console/queue')
  }

  function handleDismissed() {
    setDismissOpen(false)
    toast.success(`${code} dismissed.`)
    navigate('/console/queue')
  }

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
        <div className="flex flex-col gap-2">
          <Link
            to="/console/queue"
            className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft aria-hidden className="size-4" />
            Review Queue
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-xl font-semibold">{code}</h1>
            <StatusBadge status={report.status} />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-medium">{category.name}</span>
            <SeverityBadge level={weightToLevel(category.severity_weight)} />
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Left: evidence and reporter */}
          <div className="flex flex-col gap-6">
            <section aria-labelledby="photos-heading" className="flex flex-col gap-2">
              <h2 id="photos-heading" className="text-sm font-medium text-muted-foreground">
                Photos
              </h2>
              {media.length === 0 ? (
                <div className="flex h-24 items-center justify-center rounded-md border bg-muted text-sm text-muted-foreground">
                  No photos
                </div>
              ) : (
                <ul className="grid grid-cols-3 gap-2">
                  {media.map((m, i) => (
                    <li key={m.media_id}>
                      <a href={m.file_path} target="_blank" rel="noreferrer">
                        <img
                          src={m.file_path}
                          alt={`Photo ${i + 1}`}
                          className="aspect-square w-full rounded-md border object-cover"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="description-heading" className="flex flex-col gap-2">
              <h2 id="description-heading" className="text-sm font-medium text-muted-foreground">
                Description
              </h2>
              <p className="text-sm">{report.description}</p>
            </section>

            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Reporter</dt>
              <dd>{reporter}</dd>
              <dt className="text-muted-foreground">Occurred</dt>
              <dd>{stamp(report.occurred_at)}</dd>
              <dt className="text-muted-foreground">Submitted</dt>
              <dd>{stamp(report.created_at)}</dd>
              {review && (
                <>
                  <dt className="text-muted-foreground">Reviewed</dt>
                  <dd className="flex flex-wrap items-center gap-2">
                    {review.decision} {stamp(review.reviewed_at)}
                    {review.priority_level && <SeverityBadge level={review.priority_level} />}
                    {review.reason && <span className="text-muted-foreground">({review.reason})</span>}
                  </dd>
                </>
              )}
            </dl>
          </div>

          {/* Right: map and corroborating reports */}
          <div className="flex flex-col gap-4">
            <MapView
              center={position}
              label={`Location of ${code}, with a ${CORROBORATION_RADIUS_M} meter corroboration radius`}
              className="h-72"
              markers={[
                { id: report.report_id, position, popup: code },
                ...corroborations.map((c) => ({
                  id: c.report.report_id,
                  position: [c.report.latitude, c.report.longitude] as [number, number],
                  secondary: true,
                  popup: (
                    <Link to={`/console/queue/${c.report.report_id}`}>{formatReportId(c.report.report_id)}</Link>
                  ),
                })),
              ]}
              circles={[{ id: 'radius', center: position, radius: CORROBORATION_RADIUS_M, color: '#2563eb' }]}
            />

            <section aria-labelledby="corroborations-heading" className="flex flex-col gap-2">
              <h2 id="corroborations-heading" className="text-sm font-medium text-muted-foreground">
                Corroborating reports ({corroborations.length})
              </h2>
              {corroborations.length === 0 ? (
                <p className="text-sm text-muted-foreground">No similar reports nearby.</p>
              ) : (
                <ul className="divide-y rounded-lg border">
                  {corroborations.map((c) => (
                    <li key={c.corroboration_id}>
                      <Link
                        to={`/console/queue/${c.report.report_id}`}
                        className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm hover:bg-muted/50 focus-visible:bg-muted focus-visible:outline-none"
                      >
                        <span className="font-mono">{formatReportId(c.report.report_id)}</span>
                        <span>{findCategory(state, c.report.category_id)?.name}</span>
                        <StatusBadge status={c.report.status} />
                        <span className="ml-auto text-muted-foreground">
                          {c.distance_meters} m away · {timeGap(c.report.created_at, report.created_at)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="sticky bottom-0 flex justify-end gap-2 border-t bg-background px-4 py-3 md:px-6">
          <Button variant="secondary" onClick={() => setDismissOpen(true)}>
            Dismiss
          </Button>
          <Button onClick={() => setConfirmOpen(true)}>Confirm</Button>
        </div>
      )}

      {isOpen && (
        <>
          <ConfirmDialog
            reportId={report.report_id}
            open={confirmOpen}
            onOpenChange={setConfirmOpen}
            onConfirmed={handleConfirmed}
          />
          <DismissDialog
            reportId={report.report_id}
            open={dismissOpen}
            onOpenChange={setDismissOpen}
            onDismissed={handleDismissed}
          />
        </>
      )}

      <Dialog
        open={criticalPromptOpen}
        onOpenChange={(open) => {
          if (!open) navigate('/console/queue')
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Critical incident. Create a campus alert?</DialogTitle>
            <DialogDescription>
              Alert campus users near {code} now, or create one later from Alerts.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => navigate('/console/queue')}>
              Not now
            </Button>
            <Button onClick={() => navigate(`/console/alerts/new?report=${report.report_id}`)}>
              Create alert
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
