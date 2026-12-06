// Owner: Cedeño
import { differenceInMinutes } from 'date-fns'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { MapView } from '@/core/components/MapView'
import { StatusBadge } from '@/core/components/StatusBadge'
import { CORROBORATION_RADIUS_M } from '@/core/config'
import { isEnabled } from '@/core/features'
import { formatReportId, relativeTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useConfirmReport, useDismissReport, useReviewReport } from './api'
import { ConfirmDialog } from './components/ConfirmDialog'
import { CorroborationList } from './components/CorroborationList'
import { CriticalAlertPrompt } from './components/CriticalAlertPrompt'
import { DismissDialog } from './components/DismissDialog'

const REVIEWABLE = ['UNVERIFIED', 'PENDING_REVIEW']

export function ReviewDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: report, isPending, isError, error } = useReviewReport(id)
  const confirmReport = useConfirmReport(id)
  const dismissReport = useDismissReport(id)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [dismissOpen, setDismissOpen] = useState(false)
  const [alertPromptOpen, setAlertPromptOpen] = useState(false)

  if (isPending) {
    return (
      <p className="p-4 text-sm text-muted-foreground md:p-6" role="status">
        Loading report…
      </p>
    )
  }

  if (isError) {
    return (
      <p className="p-4 text-sm text-destructive md:p-6" role="alert">
        Couldn't load the report: {error.message}
      </p>
    )
  }

  const reportId = formatReportId(report.reportId)
  const center = [report.latitude, report.longitude]
  const canReview = REVIEWABLE.includes(report.status)
  const matches = report.corroborations.map((match) => ({
    ...match,
    minutesApart: differenceInMinutes(new Date(match.createdAt), new Date(report.createdAt)),
  }))
  const markers = [
    { id: report.reportId, position: center },
    ...matches.map((match) => ({
      id: match.reportId,
      position: [match.latitude, match.longitude],
      popup: `${formatReportId(match.reportId)} · ${match.category}`,
      secondary: true,
    })),
  ]

  function handleConfirm(values) {
    confirmReport.mutate(values, {
      onSuccess: () => {
        toast.success(`${reportId} confirmed.`)
        setConfirmOpen(false)
        if (values.priority === 'CRITICAL' && isEnabled('alerts')) {
          setAlertPromptOpen(true)
        } else {
          navigate('/console/queue')
        }
      },
      onError: (mutationError) => toast.error(mutationError.message),
    })
  }

  function handleDismiss(values) {
    dismissReport.mutate(values, {
      onSuccess: () => {
        toast.success(`${reportId} dismissed.`)
        navigate('/console/queue')
      },
      onError: (mutationError) => toast.error(mutationError.message),
    })
  }

  return (
    <div className={cn('grid gap-6 px-4 pt-4 md:px-6 md:pt-6 lg:grid-cols-2', canReview ? 'pb-24' : 'pb-4 md:pb-6')}>
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-lg font-semibold tabular-nums">{reportId}</h1>
          <StatusBadge status={report.status} />
        </div>
        <p className="text-sm whitespace-pre-line">{report.description}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-muted-foreground">Reporter</dt>
          <dd>{report.reporterName}</dd>
          <dt className="text-muted-foreground">Happened</dt>
          <dd>{relativeTime(report.occurredAt)}</dd>
          <dt className="text-muted-foreground">Submitted</dt>
          <dd>{relativeTime(report.createdAt)}</dd>
        </dl>
        {report.mediaCount > 0 && (
          <p className="text-sm text-muted-foreground">
            {report.mediaCount} {report.mediaCount === 1 ? 'photo' : 'photos'} attached
          </p>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <MapView
          center={center}
          markers={markers}
          circles={[{ id: 'radius', center, radius: CORROBORATION_RADIUS_M, color: '#2563eb' }]}
          label={`Location of ${reportId} and its matching reports`}
          className="h-64 lg:h-80"
        />
        <h2 className="text-sm font-semibold">Matching reports ({matches.length})</h2>
        <CorroborationList items={matches} />
      </section>

      {canReview && (
        <div className="fixed inset-x-0 bottom-0 z-10 flex justify-end gap-2 border-t bg-background px-4 py-3 md:left-56 md:px-6">
          <Button type="button" variant="outline" onClick={() => setDismissOpen(true)}>
            Dismiss
          </Button>
          <Button type="button" onClick={() => setConfirmOpen(true)}>
            Confirm
          </Button>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onSubmit={handleConfirm}
        pending={confirmReport.isPending}
      />
      <DismissDialog
        open={dismissOpen}
        onOpenChange={setDismissOpen}
        onSubmit={handleDismiss}
        pending={dismissReport.isPending}
      />
      <CriticalAlertPrompt
        open={alertPromptOpen}
        onCreate={() => navigate(`/console/alerts/new?report=${id}`)}
        onLater={() => navigate('/console/queue')}
      />
    </div>
  )
}
