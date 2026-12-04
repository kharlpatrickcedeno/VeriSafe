> **Behavior reference from the front-end-only prototype (tag prototype-v1). The stack and data layer sections no longer apply.**
>
> Use this file for *what* each screen does. For *how* the real build is put together, see [ENTITIES.md](ENTITIES.md) and [CONTRIBUTING.md](CONTRIBUTING.md). To see the prototype running: `git switch --detach prototype-v1`, then `npm install` and `npm run dev`. Come back with `git switch main`.

# VeriSafe — Campus Safety Reporting & Verification System — clickable prototype

## What this is
VeriSafe is a front-end-only prototype for a 3-person BSIT group project (CIT-U), used for a live demo and screenshots. No backend, no real auth, no real push/SMS. One client-side store, seeded with mock data and persisted to localStorage, so actions carry across features: a report submitted in Feature 1 appears in Feature 2's queue, a confirmed report becomes available in Feature 3, and an alert sent in Feature 3 reaches the user app.

| # | Feature | Owner | Actor | Surface |
|---|---|---|---|---|
| 1 | Incident Reporting | Hermosada | Campus User | Phone |
| 2 | Report Reviewing & Verification | Cedeño | Security Personnel | Desktop console |
| 3 | Alerts & Notifications | Luyao | Security Personnel → Campus User | Console + phone |

Out of scope, do not build: login/registration, admin module (user management, system settings), analytics dashboard, SMS, safe-route navigation, real geofencing, real push.

## Stack
- Vite + React + TypeScript
- Tailwind + shadcn/ui (current shadcn CLI for Vite; add only components actually used)
- lucide-react, react-router, zustand (persist middleware), date-fns
- react-leaflet + leaflet with OpenStreetMap tiles (no API key). Import leaflet's CSS and fix the default marker icon paths for Vite.
- Distance: a small haversine util. No geo libraries.

## Design rules
- One design system: shadcn/ui defaults, neutral base, one accent color. No gradients, illustrations, hero sections, decorative icons, or emojis. If an element doesn't help the user complete the flow, leave it out.
- Font: Inter (@fontsource/inter) with system fallback.
- User screens: phone frame, max-width 420px, centered on desktop, full width on real phones, bottom tab bar: Report · My Reports · Map · Inbox.
- Console screens: desktop layout, left sidebar: Review Queue · Assignments · Alerts, signed-in officer's name at the bottom.
- Two badge systems, kept distinct by shape:
  - Report status → outline badge with colored dot: Unverified (gray), Pending Review (amber), Confirmed (blue), Dismissed (muted text).
  - Severity/priority → solid badge: Low & Advisory (slate), Medium & Warning (amber), High (orange), Critical (red).
- Every badge has a text label; color never carries meaning alone.
- Sonner toasts for confirmations. AlertDialog for irreversible actions (dismiss report, dispatch alert).
- Empty states: one line of text, at most one action.
- IDs display as CSR-0001 (reports) and ALR-001 (alerts).

## Data model — keep these field names (snake_case) so code maps 1:1
- User: user_id, name, email, role ('campus_user' | 'security'), latitude, longitude (last known), device_token (nullable), created_at. Omit password_hash (no auth).
- IncidentCategory: category_id, name, severity_weight (1–5)
- IncidentReport: report_id, user_id, category_id, description, latitude, longitude, anonymous_flag, status ('Unverified' | 'Pending Review' | 'Confirmed' | 'Dismissed'), occurred_at, created_at, updated_at
- ReportMedia: media_id, report_id, file_path (data URL in the prototype), media_type, uploaded_at
- Corroboration: corroboration_id, primary_report_id, matching_report_id, distance_meters, detected_at
- ReportReview: review_id, report_id, reviewer_id, decision ('Confirmed' | 'Dismissed'), reason (nullable), priority_level ('Low' | 'Medium' | 'High' | 'Critical', null when dismissed), reviewed_at
- FieldAssignment: assignment_id, report_id, officer_id, status ('Assigned' | 'En Route' | 'On Scene' | 'Resolved'), assigned_at
- Alert: alert_id, report_id, created_by, title, message, severity ('Advisory' | 'Warning' | 'Critical'), radius_meters, created_at
- AlertRecipient: recipient_id, alert_id, user_id, delivery_status ('Delivered' | 'Failed' | 'Read'), delivered_at
- Notification: notification_id, user_id, report_id, type ('report_confirmed' | 'report_dismissed'), message, is_read, created_at

## Config — src/lib/config.ts (stand-ins for admin-configurable settings)
CORROBORATION_RADIUS_M = 100, CORROBORATION_WINDOW_MIN = 30, MIN_MATCHING_REPORTS = 2, CAMPUS_CENTER ≈ [10.2945, 123.8811] (CIT-U, N. Bacalso Ave — confirm on the map and correct), ON_CAMPUS_RADIUS_M = 800, ALERT_ACTIVE_HOURS = 24.

## Business logic — pure functions in src/lib/logic.ts, called by store actions
1. submitReport: validate (category, description ≥ 10 chars, location) → create with status Unverified → find non-dismissed reports within radius and created within window, excluding self → one Corroboration row per match → if matches ≥ MIN_MATCHING_REPORTS, set the new report AND any matched Unverified reports to Pending Review → return { report_id, status }.
2. getCorroborations(report_id): look up both directions (primary or matching).
3. confirmReport(report_id, priority, officer_ids): status Confirmed, ReportReview row, one FieldAssignment per officer, Notification to the reporter.
4. dismissReport(report_id, reason, note): status Dismissed, ReportReview row with reason, Notification to the reporter including the reason.
5. getRecipients(lat, lng, radius): campus users whose last-known location is within radius.
6. dispatchAlert(report_id, title, message, severity, radius): Alert row, one AlertRecipient per recipient (Failed if device_token is null, else Delivered) → return { recipients, delivered, failed }.
7. Anonymous reports keep user_id (needed for abuse control), but every console view shows "Anonymous reporter".

## Seed data — src/lib/seed.ts, timestamps relative to seed time
- Demo campus user (the phone app's signed-in user), located on campus.
- ~10 other campus users scattered on campus; one has device_token null (demonstrates a failed delivery).
- 3 security officers; the first is the console's signed-in officer.
- Categories: Theft (3), Suspicious Person (4), Harassment (4), Fire/Smoke (5), Medical Emergency (5), Facility Hazard (2), Other (1).
- ~8 reports covering every status, including:
  - A cluster: 2 Unverified reports ~50 m apart, created 10 and 15 min before seed, so submitting a third near them during a demo triggers Pending Review.
  - 1 Confirmed with no alert (Feature 3 has something to broadcast), 1 Confirmed with an alert already sent, 1 Dismissed as Duplicate.
  - 3 reports owned by the demo user in different statuses, with matching Notifications.
- No seed photos; show a neutral placeholder where a report has no media.
- "Reset demo data" reseeds with fresh timestamps (run right before a demo so the cluster is inside the window).

## Routes & screens

### / — Prototype index
Project title ("VeriSafe"), one-line description, then three sections in feature order. Each shows feature name, owner, actor, and its screens as links. Small "Reset demo data" button. Nothing else.

### Feature 1 — Incident Reporting (Hermosada) — phone frame
/app/report — New report
- Category (Select), description (Textarea), when it happened (datetime, defaults to now), photos (optional, up to 3, thumbnails with remove; downscale to ~1024px JPEG before storing so localStorage doesn't overflow), location (map with draggable pin).
- Location: try GPS on mount. If denied, unavailable, or farther than ON_CAMPUS_RADIUS_M from campus center, keep the pin at campus center and show "Drag the pin to where it happened."
- Anonymous Switch. Helper text: "Security staff won't see your name." Never claim full anonymity.
- Validate on submit: inline error under each invalid field, focus the first one.

/app/report/submitted/:id — Confirmation: report ID, status badge, one sentence explaining the status (Unverified: "Security will review your report." Pending Review: "Others reported something similar nearby, so it's been prioritized."), buttons View report / Done.

/app/reports — My Reports: newest first; category, relative time, status badge.

/app/reports/:id — Detail: status timeline (Submitted → Pending Review if applicable → Confirmed, or Dismissed with reason), description, photos, small map. Never show reviewer or officer names.

### Feature 2 — Report Reviewing & Verification (Cedeño) — console
/console/queue — Review queue
- Table of Unverified + Pending Review reports. Tabs with counts: All · Pending Review · Unverified.
- Sort: category severity_weight desc, then corroboration count desc, then newest.
- Columns: ID, Category + severity badge, Status, Corroborations, Reported (relative), Reporter (name or "Anonymous reporter"). Row click opens detail.

/console/queue/:id — Report detail
- Left: photos, description, reporter, occurred vs. submitted times.
- Right: map with this report's pin, a CORROBORATION_RADIUS_M circle, and corroborating reports' pins; below it, corroborating reports with distance and time gap, each linking to its own detail.
- Sticky action bar: Dismiss (secondary), Confirm (primary).
- Confirm dialog: priority (ToggleGroup, required) + assign officers (multi-select of security users, at least one). On submit: toast, back to queue. If priority is Critical, show a follow-up dialog: "Critical incident. Create a campus alert?" → Create alert (/console/alerts/new?report=ID) or Not now.
- Dismiss AlertDialog: reason (RadioGroup: False report · Duplicate · Insufficient information · Other), note required for Other. On submit: toast, back to queue.

/console/assignments — Signed-in officer's assignments: report ID, category, priority, location, and a status Select (Assigned → En Route → On Scene → Resolved) that updates FieldAssignment.status. Nothing else.

### Feature 3 — Alerts & Notifications (Luyao)
/console/alerts — Two sections: "Confirmed incidents without an alert" (each with Create alert) and "Sent alerts" (title, severity, sent time, delivered/failed counts).

/console/alerts/new?report=ID — Create alert
- Title (prefilled from category), message/safety instructions, severity (ToggleGroup: Advisory · Warning · Critical), radius (Slider 50–1000 m, step 50).
- Live map preview of the radius circle and a live recipient count ("37 users in range").
- Dispatch → AlertDialog summarizing severity, radius, recipient count → dispatchAlert → delivery summary: recipients, delivered, failed (with names of failed users), link back to alerts.

Receiving — phone frame
- When an alert includes the demo user, every /app screen shows an in-app banner at the top of the frame (severity-colored left border, title, View). Critical alerts use a Dialog that must be acknowledged instead. Opening sets that AlertRecipient to Read. This simulates push.
- /app/alerts/:id — severity, title, message, sent time, map with incident marker and radius circle.
- /app/map — Incident map centered on campus: Confirmed reports as markers (popup: category + relative time, no reporter info) and circles for alerts from the last ALERT_ACTIVE_HOURS.
- /app/inbox — Notifications and received alerts, newest first, unread dot; tapping opens the report or alert and marks it read. Inbox tab shows the unread count.

## Code organization
- src/features/reporting, src/features/review, src/features/alerts — each member's screens live only in their own folder.
- src/lib — config, store, seed, logic, geo.
- src/components — shared only: StatusBadge, SeverityBadge, MapView, PhoneFrame, ConsoleLayout.

## Working agreement
- Build in order: (1) scaffold, store, seed, index page, shared components; (2) Feature 1; (3) Feature 2; (4) Feature 3; (5) polish pass: spacing, empty states, keyboard focus, check at 390px and 1440px.
- After each phase, run typecheck and build, fix all errors, give me a 3-line summary, then continue.
- Don't add screens, fields, settings, or features not in this spec. If something is ambiguous, pick the simplest option and log it.
- Write DEMO.md: a 2-minute click path through all three features in order, starting with Reset demo data.

## Prototype decisions
These fill gaps in the spec above.
- **Pending Review step on the reporter's timeline.** No status history is stored, so the prototype's `pendingReviewSince` (in `logic.ts`, tag `prototype-v1`) works it out from Corroboration rows. A report was promoted if it, or a newer report that matched it, had at least `MIN_MATCHING_REPORTS` matches.
- **Alert form defaults.** The title is `<Category> reported on campus`. Severity is suggested from the review priority (Critical → Critical, High/Medium → Warning, Low → Advisory). The radius starts at 200 m.
- **Critical alert on the phone.** The dialog has one button, Acknowledge. It marks the alert Read and opens it.
- **Delivered counts.** "Delivered" in Sent alerts includes recipients who have since read the alert.
- **Assignment location.** Shown as coordinates.
- **Console on narrow screens.** Below 768 px the sidebar becomes a top bar. The spec only defines the desktop layout.