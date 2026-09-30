import { formatDistanceToNow } from 'date-fns'
import type { AlertSeverity, Priority } from './types'

export const formatReportId = (id: number) => `CSR-${String(id).padStart(4, '0')}`
export const formatAlertId = (id: number) => `ALR-${String(id).padStart(3, '0')}`

export const relativeTime = (iso: string) => formatDistanceToNow(new Date(iso), { addSuffix: true })

export const formatCoords = (lat: number, lng: number) => `${lat.toFixed(5)}, ${lng.toFixed(5)}`

/** Category severity_weight (1–5) expressed on the priority scale, for the severity badge. */
export function weightToLevel(weight: number): Priority {
  if (weight >= 5) return 'Critical'
  if (weight === 4) return 'High'
  if (weight === 3) return 'Medium'
  return 'Low'
}

export const ANONYMOUS_REPORTER = 'Anonymous reporter'

/** Hex colors for alert circles on maps, matching the solid severity badges. */
export const SEVERITY_HEX: Record<AlertSeverity, string> = {
  Advisory: '#475569',
  Warning: '#d97706',
  Critical: '#dc2626',
}
