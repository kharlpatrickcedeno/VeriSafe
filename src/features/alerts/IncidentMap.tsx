import { useState } from 'react'
import { MapView } from '@/components/MapView'
import { PhoneHeader } from '@/components/PhoneFrame'
import { ALERT_ACTIVE_HOURS, CAMPUS_CENTER } from '@/lib/config'
import { relativeTime, SEVERITY_HEX } from '@/lib/format'
import { findCategory, findReport, useStore } from '@/lib/store'

export function IncidentMap() {
  const state = useStore()
  const [openedAt] = useState(() => Date.now())

  // Confirmed reports only. Popups show category and time, never reporter info.
  const markers = state.reports
    .filter((r) => r.status === 'Confirmed')
    .map((r) => ({
      id: r.report_id,
      position: [r.latitude, r.longitude] as [number, number],
      popup: (
        <div>
          <strong>{findCategory(state, r.category_id)?.name}</strong>
          <br />
          {relativeTime(r.updated_at)}
        </div>
      ),
    }))

  const cutoff = new Date(openedAt - ALERT_ACTIVE_HOURS * 3_600_000).toISOString()
  const circles = state.alerts
    .filter((a) => a.created_at >= cutoff)
    .flatMap((a) => {
      const report = findReport(state, a.report_id)
      return report
        ? [
            {
              id: a.alert_id,
              center: [report.latitude, report.longitude] as [number, number],
              radius: a.radius_meters,
              color: SEVERITY_HEX[a.severity],
            },
          ]
        : []
    })

  return (
    <div className="flex h-full flex-col">
      <PhoneHeader title="Incident map" />
      <MapView
        center={CAMPUS_CENTER}
        zoom={16}
        markers={markers}
        circles={circles}
        label={`Campus map with ${markers.length} confirmed incidents and ${circles.length} active alert areas`}
        className="min-h-0 flex-1 rounded-none border-0"
      />
    </div>
  )
}
