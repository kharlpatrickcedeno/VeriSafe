// Mirrors the group ERD. Field names stay snake_case so code maps 1:1 to the diagram.
// Timestamps are ISO 8601 strings.

export type Role = 'campus_user' | 'security'
export type ReportStatus = 'Unverified' | 'Pending Review' | 'Confirmed' | 'Dismissed'
export type Priority = 'Low' | 'Medium' | 'High' | 'Critical'
export type AlertSeverity = 'Advisory' | 'Warning' | 'Critical'
export type AssignmentStatus = 'Assigned' | 'En Route' | 'On Scene' | 'Resolved'
export type DeliveryStatus = 'Delivered' | 'Failed' | 'Read'
export type NotificationType = 'report_confirmed' | 'report_dismissed'

export interface User {
  user_id: number
  name: string
  email: string
  role: Role
  latitude: number
  longitude: number
  device_token: string | null
  created_at: string
}

export interface IncidentCategory {
  category_id: number
  name: string
  severity_weight: number
}

export interface IncidentReport {
  report_id: number
  user_id: number
  category_id: number
  description: string
  latitude: number
  longitude: number
  anonymous_flag: boolean
  status: ReportStatus
  occurred_at: string
  created_at: string
  updated_at: string
}

export interface ReportMedia {
  media_id: number
  report_id: number
  file_path: string
  media_type: string
  uploaded_at: string
}

export interface Corroboration {
  corroboration_id: number
  primary_report_id: number
  matching_report_id: number
  distance_meters: number
  detected_at: string
}

export interface ReportReview {
  review_id: number
  report_id: number
  reviewer_id: number
  decision: 'Confirmed' | 'Dismissed'
  reason: string | null
  priority_level: Priority | null
  reviewed_at: string
}

export interface FieldAssignment {
  assignment_id: number
  report_id: number
  officer_id: number
  status: AssignmentStatus
  assigned_at: string
}

export interface Alert {
  alert_id: number
  report_id: number
  created_by: number
  title: string
  message: string
  severity: AlertSeverity
  radius_meters: number
  created_at: string
}

export interface AlertRecipient {
  recipient_id: number
  alert_id: number
  user_id: number
  delivery_status: DeliveryStatus
  delivered_at: string
}

export interface Notification {
  notification_id: number
  user_id: number
  report_id: number
  type: NotificationType
  message: string
  is_read: boolean
  created_at: string
}

export interface DB {
  users: User[]
  categories: IncidentCategory[]
  reports: IncidentReport[]
  media: ReportMedia[]
  corroborations: Corroboration[]
  reviews: ReportReview[]
  assignments: FieldAssignment[]
  alerts: Alert[]
  alert_recipients: AlertRecipient[]
  notifications: Notification[]
}
