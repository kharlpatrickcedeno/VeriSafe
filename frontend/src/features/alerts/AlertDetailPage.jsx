// Owner: Luyao
import { ArrowLeft } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { MapView } from '@/core/components/MapView'
import { PhoneHeader } from '@/core/components/PhoneFrame'
import { SeverityBadge } from '@/core/components/SeverityBadge'
import { SEVERITY_HEX, formatAlertId, relativeTime } from '@/lib/format'
import { useAlertDetail, useMarkAlertRead } from './api'

export function AlertDetailPage() {
  const { id } = useParams()
  const alertQuery = useAlertDetail(id)
  const markRead = useMarkAlertRead()
  const deliveryStatus = alertQuery.data?.deliveryStatus
  const { mutate: markAlertRead } = markRead

  useEffect(() => {
    if (id && deliveryStatus === 'DELIVERED') {
      markAlertRead(id)
    }
  }, [id, deliveryStatus, markAlertRead])

  return (
    <div className="flex flex-col pb-4">
      <PhoneHeader
        title="Alert detail"
        back={
          <Button asChild variant="ghost" size="icon-sm" aria-label="Back to inbox">
            <Link to="/app/inbox">
              <ArrowLeft aria-hidden className="size-4" />
            </Link>
          </Button>
        }
      />

      <div className="flex flex-col gap-4 p-4">
        {alertQuery.isPending ? (
          <p className="text-sm text-muted-foreground" role="status">
            Loading alert…
          </p>
        ) : alertQuery.isError ? (
          <p className="text-sm text-destructive" role="alert">
            Couldn't load alert: {alertQuery.error.message}
          </p>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  {formatAlertId(alertQuery.data.alertId)} · {alertQuery.data.category}
                </span>
                <SeverityBadge level={alertQuery.data.severity} />
              </div>
              <h2 className="text-base font-semibold">{alertQuery.data.title}</h2>
              <p className="text-xs text-muted-foreground">
                Sent {relativeTime(alertQuery.data.createdAt)} · {alertQuery.data.radiusMeters} m radius
              </p>
            </div>

            <p className="rounded-lg border bg-muted/30 p-3 text-sm">{alertQuery.data.message}</p>

            <MapView
              center={[alertQuery.data.latitude, alertQuery.data.longitude]}
              zoom={17}
              markers={[
                {
                  id: alertQuery.data.alertId,
                  position: [alertQuery.data.latitude, alertQuery.data.longitude],
                  popup: alertQuery.data.category,
                },
              ]}
              circles={[
                {
                  id: `alert-${alertQuery.data.alertId}`,
                  center: [alertQuery.data.latitude, alertQuery.data.longitude],
                  radius: alertQuery.data.radiusMeters,
                  color: SEVERITY_HEX[alertQuery.data.severity],
                },
              ]}
              label="Alert incident location and coverage area"
              className="h-60"
            />
          </>
        )}
      </div>
    </div>
  )
}
