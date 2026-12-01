// Owner: Common
// Mirrors the backend JSON. Enum values are the Java enum names.

export type Role = 'CAMPUS_USER' | 'SECURITY' | 'ADMIN'
export type ReportStatus = 'UNVERIFIED' | 'PENDING_REVIEW' | 'CONFIRMED' | 'DISMISSED'
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
export type Severity = 'ADVISORY' | 'WARNING' | 'CRITICAL'

export interface User {
  userId: number
  name: string
  email: string
  role: Role
  latitude: number | null
  longitude: number | null
  createdAt: string
}
