// Mock data. Timestamps are relative to the moment of seeding, so "Reset demo data"
// right before a demo puts the Suspicious Person cluster inside the corroboration window.
//
// Reports are created through the real logic functions (submitReport, confirmReport, ...)
// with backdated times, so the seed follows the same rules as the live demo.

import { CAMPUS_CENTER } from './config'
import { offsetMeters } from './geo'
import {
  confirmReport,
  dismissReport,
  dispatchAlert,
  markAlertRead,
  markNotificationRead,
  submitReport,
  type SubmitReportInput,
} from './logic'
import type { DB, IncidentCategory, User } from './types'

/** The phone app's signed-in campus user. */
export const DEMO_USER_ID = 1
/** The console's signed-in security officer. */
export const SIGNED_IN_OFFICER_ID = 12

const [LAT, LNG] = CAMPUS_CENTER
const at = (north: number, east: number) => offsetMeters(LAT, LNG, north, east)

const CATEGORIES: IncidentCategory[] = [
  { category_id: 1, name: 'Theft', severity_weight: 3 },
  { category_id: 2, name: 'Suspicious Person', severity_weight: 4 },
  { category_id: 3, name: 'Harassment', severity_weight: 4 },
  { category_id: 4, name: 'Fire/Smoke', severity_weight: 5 },
  { category_id: 5, name: 'Medical Emergency', severity_weight: 5 },
  { category_id: 6, name: 'Facility Hazard', severity_weight: 2 },
  { category_id: 7, name: 'Other', severity_weight: 1 },
]

// [name, meters north, meters east, has device token]
const CAMPUS_USERS: [string, number, number, boolean][] = [
  ['Juan Dela Cruz', 40, -30, true], // demo user
  ['Maria Santos', 90, 40, true],
  ['Paolo Reyes', -70, 50, true],
  ['Angela Mendoza', 120, -60, true],
  ['Mark Villareal', -100, -40, true],
  ['Kristine Bautista', 20, 80, true],
  ['Joshua Tan', -20, 20, false], // no device token: shows a failed delivery
  ['Bea Castillo', 140, 10, true],
  ['Carlo Navarro', -120, 30, true],
  ['Nicole Garcia', 60, -90, true],
  ['Rafael Lim', -60, -80, true],
]

const OFFICERS = ['Officer Ramon Villanueva', 'Officer Liza Ocampo', 'Officer Dennis Abella']

export function createSeed(seedTime = new Date()): DB {
  const now = seedTime.getTime()
  const ago = (minutes: number) => new Date(now - minutes * 60_000)
  const createdAt = ago(60 * 24 * 30).toISOString()

  const users: User[] = [
    ...CAMPUS_USERS.map(([name, n, e, hasToken], i): User => {
      const [latitude, longitude] = at(n, e)
      return {
        user_id: i + 1,
        name,
        email: `${name.split(' ')[0].toLowerCase()}.${name.split(' ').slice(-1)[0].toLowerCase()}@cit.edu`,
        role: 'campus_user',
        latitude,
        longitude,
        device_token: hasToken ? `device-${i + 1}` : null,
        created_at: createdAt,
      }
    }),
    ...OFFICERS.map((name, i): User => ({
      user_id: CAMPUS_USERS.length + 1 + i,
      name,
      email: `${name.split(' ')[1].toLowerCase()}.${name.split(' ')[2].toLowerCase()}@cit.edu`,
      role: 'security',
      latitude: LAT,
      longitude: LNG,
      device_token: `device-officer-${i + 1}`,
      created_at: createdAt,
    })),
  ]

  let db: DB = {
    users,
    categories: CATEGORIES,
    reports: [],
    media: [],
    corroborations: [],
    reviews: [],
    assignments: [],
    alerts: [],
    alert_recipients: [],
    notifications: [],
  }

  const submit = (
    minutesAgo: number,
    input: Omit<SubmitReportInput, 'occurred_at' | 'photos' | 'latitude' | 'longitude'> & {
      north: number
      east: number
      occurredMinutesBefore?: number
    },
  ) => {
    const [latitude, longitude] = at(input.north, input.east)
    const outcome = submitReport(
      db,
      {
        user_id: input.user_id,
        category_id: input.category_id,
        description: input.description,
        anonymous_flag: input.anonymous_flag,
        latitude,
        longitude,
        occurred_at: ago(minutesAgo + (input.occurredMinutesBefore ?? 5)).toISOString(),
        photos: [],
      },
      ago(minutesAgo),
    )
    if (!outcome.ok) throw new Error(`Invalid seed report: ${JSON.stringify(outcome.errors)}`)
    db = outcome.db
    return outcome.result.report_id
  }

  const officer1 = SIGNED_IN_OFFICER_ID
  const officer2 = SIGNED_IN_OFFICER_ID + 1

  // --- Demo user's reports (3, different statuses) ------------------------

  // Confirmed, no alert yet: gives Feature 3 something to broadcast.
  const demoTheft = submit(60 * 26, {
    user_id: DEMO_USER_ID,
    category_id: 1,
    description: 'Laptop taken from a table on the 2nd floor of the library while I was away for 5 minutes.',
    anonymous_flag: false,
    north: 100,
    east: -50,
    occurredMinutesBefore: 20,
  })
  db = confirmReport(db, demoTheft, 'High', [officer1], officer1, ago(60 * 25))
  db = {
    ...db,
    assignments: db.assignments.map((a) =>
      a.report_id === demoTheft ? { ...a, status: 'En Route' } : a,
    ),
  }

  // Dismissed as Duplicate.
  const demoHazard = submit(60 * 20, {
    user_id: DEMO_USER_ID,
    category_id: 6,
    description: 'Broken floor tiles near the canteen entrance, someone could trip.',
    anonymous_flag: false,
    north: -90,
    east: 30,
  })
  db = dismissReport(db, demoHazard, 'Duplicate', '', officer2, ago(60 * 19))
  const hazardNotice = db.notifications.find((n) => n.report_id === demoHazard)!
  db = markNotificationRead(db, hazardNotice.notification_id)

  // Still Unverified.
  submit(70, {
    user_id: DEMO_USER_ID,
    category_id: 7,
    description: 'Water leaking from the ceiling in the 3rd floor hallway of the engineering building.',
    anonymous_flag: true,
    north: -110,
    east: -50,
  })

  // --- Confirmed Fire/Smoke with an alert already sent ----------------------
  const fire = submit(60 * 5, {
    user_id: 4,
    category_id: 4,
    description: 'Smoke coming out of the electrical room beside the gym. Smells like burning wires.',
    anonymous_flag: false,
    north: -40,
    east: 70,
  })
  db = confirmReport(db, fire, 'Critical', [officer1, officer2], officer1, ago(60 * 5 - 6))
  db = {
    ...db,
    assignments: db.assignments.map((a) =>
      a.report_id === fire && a.officer_id === officer1 ? { ...a, status: 'On Scene' } : a,
    ),
  }
  const fireAlert = dispatchAlert(
    db,
    {
      report_id: fire,
      title: 'Fire/Smoke near the gym',
      message:
        'Smoke reported at the electrical room beside the gym. Stay away from the area and follow staff instructions.',
      severity: 'Critical',
      radius_meters: 300,
    },
    officer1,
    ago(60 * 5 - 10),
  )
  db = markAlertRead(fireAlert.db, fireAlert.result.alert_id, DEMO_USER_ID)

  // --- Pending Review: three Harassment reports close together --------------
  submit(60 * 3, {
    user_id: 2,
    category_id: 3,
    description: 'A man is following students and making comments near the covered walk.',
    anonymous_flag: false,
    north: 110,
    east: 50,
  })
  submit(60 * 3 - 6, {
    user_id: 8,
    category_id: 3,
    description: 'Same man near the covered walk shouting at female students.',
    anonymous_flag: true,
    north: 125,
    east: 65,
  })
  submit(60 * 3 - 12, {
    user_id: 6,
    category_id: 3,
    description: 'Group of students being harassed by an adult near the parking entrance.',
    anonymous_flag: false,
    north: 95,
    east: 75,
  })

  // --- Unverified cluster: 2 reports ~50 m apart, near campus center ---------
  // Submitting a third report at the default pin (campus center) during the demo
  // matches both and moves all three to Pending Review.
  submit(15, {
    user_id: 3,
    category_id: 2,
    description: 'Person without an ID trying doors of classrooms along the main corridor.',
    anonymous_flag: false,
    north: 25,
    east: 0,
  })
  submit(10, {
    user_id: 5,
    category_id: 2,
    description: 'Someone in a dark hoodie checking bags left on benches near the main building.',
    anonymous_flag: true,
    north: -25,
    east: 0,
  })

  return db
}
