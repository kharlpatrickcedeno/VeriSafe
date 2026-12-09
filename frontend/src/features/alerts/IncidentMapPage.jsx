// Owner: Luyao
import { Link } from 'react-router'
import { MapView } from '@/core/components/MapView'
import { PhoneHeader } from '@/core/components/PhoneFrame'
import { SeverityBadge } from '@/core/components/SeverityBadge'
import { CAMPUS_CENTER } from '@/core/config'
import { SEVERITY_HEX, relativeTime } from '@/lib/format'
import { useIncidentMap } from './api'

export function IncidentMapPage() {
  const mapQuery = useIncidentMap()

  const confirmedReports = mapQuery.data?.confirmedReports ?? []
  const activeAlerts = mapQuery.data?.activeAlerts ?? []

  const markers = confirmedReports.map((report) => ({
    id: `report-${report.reportId}`,
    position: [report.latitude, report.longitude],
    popup: (
      <div className="text-xs">
        <p className="font-medium">{report.category}</p>
        <p className="text-muted-foreground">{relativeTime(report.createdAt)}</p>
      </div>
    ),
  }))

  const circles = activeAlerts.map((alert) => ({
    id: `alert-${alert.alertId}`,
    center: [alert.latitude, alert.longitude],
    radius: alert.radiusMeters,
    color: SEVERITY_HEX[alert.severity],
  }))

  return (
    <div className="flex flex-col pb-4">
      <PhoneHeader title="Incident map" />
      <div className="flex flex-col gap-4 p-4">
        {mapQuery.isPending ? (
          <p className="text-sm text-muted-foreground" role="status">
            Loading campus map…
          </p>
        ) : mapQuery.isError ? (
          <p className="text-sm text-destructive" role="alert">
            Couldn't load the map: {mapQuery.error.message}
          </p>
        ) : (
          <>
            <MapView
              center={CAMPUS_CENTER}
              zoom={16}
              markers={markers}
              circles={circles}
              label="Campus confirmed incidents and active alerts map"
              className="h-72"
            />
            <section className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold">Active alerts</h2>
              {activeAlerts.length === 0 ? (
                <p className="text-sm text-muted-foreground">No active alerts on campus.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {activeAlerts.map((alert) => (
                    <li key={alert.alertId}>
                      <Link
                        to={`/app/alerts/${alert.alertId}`}
                        className="flex items-center justify-between gap-3 rounded-lg border p-3 outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="flex min-w-0 flex-col gap-1">
                          <span className="truncate text-sm font-medium">{alert.title}</span>
                          <span className="text-xs text-muted-foreground">
                            {relativeTime(alert.createdAt)} · {alert.radiusMeters} m radius
                          </span>
                        </span>
                        <SeverityBadge level={alert.severity} className="shrink-0" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  )
}
