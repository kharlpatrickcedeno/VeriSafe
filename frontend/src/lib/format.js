import { formatDistanceToNow } from 'date-fns'

export const formatReportId = (id) => `CSR-${String(id).padStart(4, '0')}`
export const formatAlertId = (id) => `ALR-${String(id).padStart(3, '0')}`

export const relativeTime = (iso) => formatDistanceToNow(new Date(iso), { addSuffix: true })

export const formatCoords = (lat, lng) => `${lat.toFixed(5)}, ${lng.toFixed(5)}`

export const STATUS_LABEL = {
  UNVERIFIED: 'Unverified',
  PENDING_REVIEW: 'Pending Review',
  CONFIRMED: 'Confirmed',
  DISMISSED: 'Dismissed',
}

export const LEVEL_LABEL = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
  ADVISORY: 'Advisory',
  WARNING: 'Warning',
}

/** Category severity weight (1–5) on the priority scale, for the severity badge. */
export function weightToLevel(weight) {
  if (weight >= 5) return 'CRITICAL'
  if (weight === 4) return 'HIGH'
  if (weight === 3) return 'MEDIUM'
  return 'LOW'
}

export const ANONYMOUS_REPORTER = 'Anonymous reporter'

/** Map circle colors, matching the solid severity badges. */
export const SEVERITY_HEX = {
  ADVISORY: '#475569',
  WARNING: '#d97706',
  CRITICAL: '#dc2626',
}
