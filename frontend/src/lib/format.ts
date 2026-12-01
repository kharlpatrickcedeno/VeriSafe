import { formatDistanceToNow } from 'date-fns'
import type { Priority, ReportStatus, Severity } from '@/core/types'

export const formatReportId = (id: number) => `CSR-${String(id).padStart(4, '0')}`
export const formatAlertId = (id: number) => `ALR-${String(id).padStart(3, '0')}`

export const relativeTime = (iso: string) => formatDistanceToNow(new Date(iso), { addSuffix: true })

export const formatCoords = (lat: number, lng: number) => `${lat.toFixed(5)}, ${lng.toFixed(5)}`

export const STATUS_LABEL: Record<ReportStatus, string> = {
  UNVERIFIED: 'Unverified',
  PENDING_REVIEW: 'Pending Review',
  CONFIRMED: 'Confirmed',
  DISMISSED: 'Dismissed',
}

export const LEVEL_LABEL: Record<Priority | Severity, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
  ADVISORY: 'Advisory',
  WARNING: 'Warning',
}

/** Category severity weight (1–5) on the priority scale, for the severity badge. */
export function weightToLevel(weight: number): Priority {
  if (weight >= 5) return 'CRITICAL'
  if (weight === 4) return 'HIGH'
  if (weight === 3) return 'MEDIUM'
  return 'LOW'
}

export const ANONYMOUS_REPORTER = 'Anonymous reporter'

/** Map circle colors, matching the solid severity badges. */
export const SEVERITY_HEX: Record<Severity, string> = {
  ADVISORY: '#475569',
  WARNING: '#d97706',
  CRITICAL: '#dc2626',
}
