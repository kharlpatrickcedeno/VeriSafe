// Business logic for all three features.
// Every function is pure: it takes the current data (DB) and returns new data plus a result.
// The store (store.ts) calls these and saves what they return.
// Each comment names the diagram step it implements, for the defense.

import {
  CORROBORATION_RADIUS_M,
  CORROBORATION_WINDOW_MIN,
  MIN_MATCHING_REPORTS,
} from './config'
import { formatReportId } from './format'
import { distanceMeters } from './geo'
import type {
  AlertSeverity,
  Corroboration,
  DB,
  IncidentReport,
  Priority,
  ReportStatus,
  User,
} from './types'

const nextId = <T>(rows: T[], key: keyof T) =>
  rows.reduce((max, row) => Math.max(max, row[key] as number), 0) + 1

// ---------------------------------------------------------------------------
// Feature 1 — Incident Reporting (Activity 1)
// ---------------------------------------------------------------------------

export interface SubmitReportInput {
  user_id: number
  category_id: number | null
  description: string
  latitude: number | null
  longitude: number | null
  anonymous_flag: boolean
  occurred_at: string
  photos: { file_path: string; media_type: string }[]
}

export type SubmitReportErrors = Partial<Record<'category_id' | 'description' | 'location', string>>

/** Activity 1, "Validate report details": category, description (≥ 10 chars), location. */
export function validateReport(input: SubmitReportInput): SubmitReportErrors {
  const errors: SubmitReportErrors = {}
  if (input.category_id == null) errors.category_id = 'Choose a category.'
  if (input.description.trim().length < 10)
    errors.description = 'Describe what happened in at least 10 characters.'
  if (input.latitude == null || input.longitude == null) errors.location = 'Set the location on the map.'
  return errors
}

export type SubmitReportOutcome =
  | { ok: false; errors: SubmitReportErrors }
  | { ok: true; db: DB; result: { report_id: number; status: ReportStatus } }

/**
 * Activity 1, "Submit report" through "Check for corroborating reports".
 * 1. Validate the input.
 * 2. Save the report with status Unverified.
 * 3. Find non-dismissed reports within CORROBORATION_RADIUS_M, created within
 *    CORROBORATION_WINDOW_MIN of this one (excluding itself).
 * 4. Record one Corroboration row per match.
 * 5. If there are at least MIN_MATCHING_REPORTS matches, move this report and every
 *    matched Unverified report to Pending Review.
 */
export function submitReport(db: DB, input: SubmitReportInput, now = new Date()): SubmitReportOutcome {
  // Step 1: validate
  const errors = validateReport(input)
  if (Object.keys(errors).length > 0) return { ok: false, errors }

  const nowIso = now.toISOString()
  const latitude = input.latitude!
  const longitude = input.longitude!

  // Step 2: create the report as Unverified
  const report: IncidentReport = {
    report_id: nextId(db.reports, 'report_id'),
    user_id: input.user_id,
    category_id: input.category_id!,
    description: input.description.trim(),
    latitude,
    longitude,
    anonymous_flag: input.anonymous_flag,
    status: 'Unverified',
    occurred_at: input.occurred_at,
    created_at: nowIso,
    updated_at: nowIso,
  }

  let mediaId = nextId(db.media, 'media_id')
  const media = input.photos.map((photo) => ({
    media_id: mediaId++,
    report_id: report.report_id,
    file_path: photo.file_path,
    media_type: photo.media_type,
    uploaded_at: nowIso,
  }))

  // Step 3: look for nearby, recent, non-dismissed reports
  const windowMs = CORROBORATION_WINDOW_MIN * 60_000
  const matches = db.reports
    .filter((other) => other.status !== 'Dismissed')
    .filter((other) => Math.abs(now.getTime() - new Date(other.created_at).getTime()) <= windowMs)
    .map((other) => ({
      other,
      distance: distanceMeters(latitude, longitude, other.latitude, other.longitude),
    }))
    .filter(({ distance }) => distance <= CORROBORATION_RADIUS_M)

  // Step 4: one Corroboration row per match
  let corroborationId = nextId(db.corroborations, 'corroboration_id')
  const corroborations: Corroboration[] = matches.map(({ other, distance }) => ({
    corroboration_id: corroborationId++,
    primary_report_id: report.report_id,
    matching_report_id: other.report_id,
    distance_meters: Math.round(distance),
    detected_at: nowIso,
  }))

  // Step 5: enough matches → Pending Review for the new report and matched Unverified reports
  let reports = db.reports
  if (matches.length >= MIN_MATCHING_REPORTS) {
    report.status = 'Pending Review'
    const matchedIds = new Set(matches.map(({ other }) => other.report_id))
    reports = reports.map((r) =>
      matchedIds.has(r.report_id) && r.status === 'Unverified'
        ? { ...r, status: 'Pending Review', updated_at: nowIso }
        : r,
    )
  }

  return {
    ok: true,
    db: {
      ...db,
      reports: [...reports, report],
      media: [...db.media, ...media],
      corroborations: [...db.corroborations, ...corroborations],
    },
    result: { report_id: report.report_id, status: report.status },
  }
}

/**
 * When the report moved to Pending Review, or null if it never did. Derived from Corroboration
 * rows (no status history is stored): a report is promoted when it, or a newer report that
 * matched it, reached MIN_MATCHING_REPORTS matches (step 5 of submitReport).
 */
export function pendingReviewSince(db: DB, report_id: number): string | null {
  const primaryCount = (id: number) => db.corroborations.filter((c) => c.primary_report_id === id).length
  const reviewedAt = db.reviews.find((r) => r.report_id === report_id)?.reviewed_at

  if (primaryCount(report_id) >= MIN_MATCHING_REPORTS) {
    return db.reports.find((r) => r.report_id === report_id)?.created_at ?? null
  }
  const promotion = db.corroborations.find(
    (c) =>
      c.matching_report_id === report_id &&
      primaryCount(c.primary_report_id) >= MIN_MATCHING_REPORTS &&
      (!reviewedAt || c.detected_at < reviewedAt),
  )
  return promotion?.detected_at ?? null
}

// ---------------------------------------------------------------------------
// Feature 2 — Report Reviewing & Verification (Activity 2 / Sequence 2)
// ---------------------------------------------------------------------------

export interface CorroboratingReport {
  corroboration_id: number
  report: IncidentReport
  distance_meters: number
  detected_at: string
}

/**
 * Sequence 2, "Load corroborating reports".
 * A report can be on either side of a Corroboration row, so look up both directions.
 */
export function getCorroborations(db: DB, report_id: number): CorroboratingReport[] {
  return db.corroborations
    .filter((c) => c.primary_report_id === report_id || c.matching_report_id === report_id)
    .map((c) => {
      const otherId = c.primary_report_id === report_id ? c.matching_report_id : c.primary_report_id
      return {
        corroboration_id: c.corroboration_id,
        report: db.reports.find((r) => r.report_id === otherId)!,
        distance_meters: c.distance_meters,
        detected_at: c.detected_at,
      }
    })
    .filter((c) => c.report != null)
}

/**
 * Activity 2, "Confirm report".
 * 1. Set status to Confirmed.
 * 2. Record the ReportReview with the chosen priority.
 * 3. Create one FieldAssignment per selected officer.
 * 4. Notify the reporter.
 */
export function confirmReport(
  db: DB,
  report_id: number,
  priority: Priority,
  officer_ids: number[],
  reviewer_id: number,
  now = new Date(),
): DB {
  const nowIso = now.toISOString()
  const report = db.reports.find((r) => r.report_id === report_id)
  if (!report) return db

  // Step 1: status → Confirmed
  const reports = db.reports.map((r) =>
    r.report_id === report_id ? { ...r, status: 'Confirmed' as const, updated_at: nowIso } : r,
  )

  // Step 2: review record
  const review = {
    review_id: nextId(db.reviews, 'review_id'),
    report_id,
    reviewer_id,
    decision: 'Confirmed' as const,
    reason: null,
    priority_level: priority,
    reviewed_at: nowIso,
  }

  // Step 3: one field assignment per officer
  let assignmentId = nextId(db.assignments, 'assignment_id')
  const assignments = officer_ids.map((officer_id) => ({
    assignment_id: assignmentId++,
    report_id,
    officer_id,
    status: 'Assigned' as const,
    assigned_at: nowIso,
  }))

  // Step 4: notify the reporter
  const notification = {
    notification_id: nextId(db.notifications, 'notification_id'),
    user_id: report.user_id,
    report_id,
    type: 'report_confirmed' as const,
    message: `Your report ${formatReportId(report_id)} was confirmed. Security is responding.`,
    is_read: false,
    created_at: nowIso,
  }

  return {
    ...db,
    reports,
    reviews: [...db.reviews, review],
    assignments: [...db.assignments, ...assignments],
    notifications: [...db.notifications, notification],
  }
}

export const DISMISS_REASONS = [
  'False report',
  'Duplicate',
  'Insufficient information',
  'Other',
] as const
export type DismissReason = (typeof DISMISS_REASONS)[number]

/**
 * Activity 2, "Dismiss report".
 * 1. Set status to Dismissed.
 * 2. Record the ReportReview with the reason (and the note, if any).
 * 3. Notify the reporter, including the reason.
 */
export function dismissReport(
  db: DB,
  report_id: number,
  reason: DismissReason,
  note: string,
  reviewer_id: number,
  now = new Date(),
): DB {
  const nowIso = now.toISOString()
  const report = db.reports.find((r) => r.report_id === report_id)
  if (!report) return db
  const fullReason = note.trim() ? `${reason}: ${note.trim()}` : reason

  // Step 1: status → Dismissed
  const reports = db.reports.map((r) =>
    r.report_id === report_id ? { ...r, status: 'Dismissed' as const, updated_at: nowIso } : r,
  )

  // Step 2: review record with reason; no priority for dismissed reports
  const review = {
    review_id: nextId(db.reviews, 'review_id'),
    report_id,
    reviewer_id,
    decision: 'Dismissed' as const,
    reason: fullReason,
    priority_level: null,
    reviewed_at: nowIso,
  }

  // Step 3: notify the reporter with the reason
  const notification = {
    notification_id: nextId(db.notifications, 'notification_id'),
    user_id: report.user_id,
    report_id,
    type: 'report_dismissed' as const,
    message: `Your report ${formatReportId(report_id)} was dismissed. Reason: ${fullReason}.`,
    is_read: false,
    created_at: nowIso,
  }

  return {
    ...db,
    reports,
    reviews: [...db.reviews, review],
    notifications: [...db.notifications, notification],
  }
}

// ---------------------------------------------------------------------------
// Feature 3 — Alerts & Notifications (Activity 3)
// ---------------------------------------------------------------------------

/**
 * Activity 3, "Determine affected users".
 * Campus users whose last known location is within the radius.
 */
export function getRecipients(db: DB, lat: number, lng: number, radius: number): User[] {
  return db.users.filter(
    (u) => u.role === 'campus_user' && distanceMeters(lat, lng, u.latitude, u.longitude) <= radius,
  )
}

export interface DispatchAlertInput {
  report_id: number
  title: string
  message: string
  severity: AlertSeverity
  radius_meters: number
}

export interface DispatchResult {
  alert_id: number
  recipients: number
  delivered: number
  failed: number
  failed_users: string[]
}

/**
 * Activity 3, "Send alert".
 * 1. Save the Alert, centered on the confirmed report's location.
 * 2. Find recipients within the radius.
 * 3. One AlertRecipient per recipient: Failed if the user has no device token, else Delivered.
 * 4. Return the delivery summary.
 */
export function dispatchAlert(
  db: DB,
  input: DispatchAlertInput,
  created_by: number,
  now = new Date(),
): { db: DB; result: DispatchResult } {
  const nowIso = now.toISOString()
  const report = db.reports.find((r) => r.report_id === input.report_id)!

  // Step 1: the alert
  const alert = {
    alert_id: nextId(db.alerts, 'alert_id'),
    report_id: input.report_id,
    created_by,
    title: input.title.trim(),
    message: input.message.trim(),
    severity: input.severity,
    radius_meters: input.radius_meters,
    created_at: nowIso,
  }

  // Step 2: who is in range
  const users = getRecipients(db, report.latitude, report.longitude, input.radius_meters)

  // Step 3: simulated delivery per recipient
  let recipientId = nextId(db.alert_recipients, 'recipient_id')
  const recipients = users.map((u) => ({
    recipient_id: recipientId++,
    alert_id: alert.alert_id,
    user_id: u.user_id,
    delivery_status: u.device_token == null ? ('Failed' as const) : ('Delivered' as const),
    delivered_at: nowIso,
  }))

  // Step 4: summary
  const failedUsers = users.filter((u) => u.device_token == null)
  return {
    db: {
      ...db,
      alerts: [...db.alerts, alert],
      alert_recipients: [...db.alert_recipients, ...recipients],
    },
    result: {
      alert_id: alert.alert_id,
      recipients: users.length,
      delivered: users.length - failedUsers.length,
      failed: failedUsers.length,
      failed_users: failedUsers.map((u) => u.name),
    },
  }
}

/** Opening an alert on the phone marks the user's AlertRecipient row as Read. */
export function markAlertRead(db: DB, alert_id: number, user_id: number): DB {
  return {
    ...db,
    alert_recipients: db.alert_recipients.map((r) =>
      r.alert_id === alert_id && r.user_id === user_id && r.delivery_status === 'Delivered'
        ? { ...r, delivery_status: 'Read' }
        : r,
    ),
  }
}

export function markNotificationRead(db: DB, notification_id: number): DB {
  return {
    ...db,
    notifications: db.notifications.map((n) =>
      n.notification_id === notification_id ? { ...n, is_read: true } : n,
    ),
  }
}

/**
 * Alert severity suggested from the review priority when creating an alert.
 * Not a rule; the officer can change it.
 */
export function suggestedSeverity(priority: Priority | null | undefined): AlertSeverity {
  if (priority === 'Critical') return 'Critical'
  if (priority === 'High' || priority === 'Medium') return 'Warning'
  return 'Advisory'
}
