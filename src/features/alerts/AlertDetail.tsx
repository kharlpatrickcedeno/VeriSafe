import { format } from 'date-fns'
import { ChevronLeft } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import { MapView } from '@/components/MapView'
import { PhoneHeader } from '@/components/PhoneFrame'
import { SeverityBadge } from '@/components/SeverityBadge'
import { formatAlertId, SEVERITY_HEX } from '@/lib/format'
import { DEMO_USER_ID } from '@/lib/seed'
import { findReport, useStore } from '@/lib/store'

export function AlertDetail() {
  const id = Number(useParams().id)
  const alert = useStore((s) => s.alerts.find((a) => a.alert_id === id))
  const report = useStore((s) => (alert ? findReport(s, alert.report_id) : undefined))
  const markAlertRead = useStore((s) => s.markAlertRead)

  // Opening the alert marks it read.
  useEffect(() => {
    if (alert) markAlertRead(alert.alert_id, DEMO_USER_ID)
  }, [alert, markAlertRead])

  const back = (
    <Link to="/app/inbox" aria-label="Back to Inbox" className="-ml-1 rounded-md p-1 hover:bg-muted">
      <ChevronLeft className="size-5" />
    </Link>
  )

  if (!alert || !report) {
    return (
      <>
        <PhoneHeader title="Alert" back={back} />
        <p className="p-4 text-sm text-muted-foreground">This alert doesn't exist.</p>
      </>
    )
  }

  const position: [number, number] = [report.latitude, report.longitude]

  return (
    <>
      <PhoneHeader title={formatAlertId(alert.alert_id)} back={back} />
      <div className="flex flex-col gap-4 p-4">
        <SeverityBadge level={alert.severity} />
        <h2 className="text-lg font-semibold">{alert.title}</h2>
        <p className="text-sm">{alert.message}</p>
        <p className="text-sm text-muted-foreground">Sent {format(new Date(alert.created_at), 'MMM d, h:mm a')}</p>
        <MapView
          center={position}
          zoom={alert.radius_meters <= 150 ? 17 : alert.radius_meters <= 350 ? 16 : 15}
          label={`Incident location with a ${alert.radius_meters} meter alert area`}
          className="h-64"
          markers={[{ id: report.report_id, position }]}
          circles={[
            { id: alert.alert_id, center: position, radius: alert.radius_meters, color: SEVERITY_HEX[alert.severity] },
          ]}
        />
      </div>
    </>
  )
}
