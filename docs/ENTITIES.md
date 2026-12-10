# Entities — the data model contract

Every table, who owns it, and exactly what its entity class looks like. Build your entities **exactly** as written here so other members' code compiles against them. To change anything in this file, open a core PR (all three review).

All entities follow the rules in [CONTRIBUTING.md → Backend conventions](CONTRIBUTING.md#backend-conventions): `Long` identity ids, `@Enumerated(EnumType.STRING)`, `@ManyToOne` on the child side only, `LocalDateTime` timestamps set in `@PrePersist`, explicit `@Column(name = ...)`, an `// Owner:` first line.

Package prefix: `com.cituccs.verisafe`. "Not null" means `@Column(nullable = false)` (or `@JoinColumn(nullable = false)`).

## Dependency order

`A ─> B` means B has a `@ManyToOne` to A, so A's class must exist before B compiles.

```
users [Common] ──> everything below (reporter, reviewer, officer, alert creator, recipients)
users [Common] ──> password_reset_token [Luyao]

incident_category ─> incident_report ─┬─> report_media                       [Hermosada]
      [Hermosada]      [Hermosada]    ├─> corroboration (two links)          [Hermosada/Cedeño]
                                      ├─> report_review                      [Cedeño]
                                      ├─> field_assignment                   [Cedeño]
                                      ├─> alert ─> alert_recipient           [Luyao]
                                      └─> notification                       [Luyao, rows created by Cedeño]
```

Review and Alerts both point at `incident_report`, so **Hermosada's entities come first**. Review creates `notification` rows, so Cedeño's seeder also needs Luyao's `Notification` class.

## Entities-first rule

- Every member's **first PR** contains only their entities, repositories (with the methods listed below) and seeder. Due: **YYYY-MM-DD**.
- If someone misses the date, any member may write the missing entity exactly as specified here. The commit message credits the owner, e.g. `feat(reporting): add IncidentReport entity (spec by Hermosada, written by Cedeño)`.

## Who writes what

Read anything; write only your own tables. The only exceptions:

| Table | Written by | Exception |
|---|---|---|
| `incident_report.status` | Hermosada and Cedeño | Hermosada sets `UNVERIFIED`/`PENDING_REVIEW`. Cedeño's review service sets `CONFIRMED`/`DISMISSED` (and `updatedAt`) through `IncidentReportRepository`. Nothing else in the row. |
| `notification` | Cedeño creates, Luyao updates | Cedeño inserts a row when a report is confirmed or dismissed. Luyao marks rows read. |

---

## [Common] `users`

`entity.common.User`, enum `entity.common.Role`. **Already built.** Changes need all three to approve.

| Field | Java type | Column | Notes |
|---|---|---|---|
| userId | `Long` | `user_id` | PK |
| name | `String` | `name` | not null, length 100 |
| email | `String` | `email` | not null, **unique**, length 150 |
| role | `Role` | `role` | not null. `CAMPUS_USER`, `SECURITY`, `ADMIN` |
| latitude | `Double` | `latitude` | nullable: last known location |
| longitude | `Double` | `longitude` | nullable |
| deviceToken | `String` | `device_token` | nullable: null means alerts to this user fail |
| createdAt | `LocalDateTime` | `created_at` | not null, not updatable |
| passwordHash | `String` | `password_hash` | nullable (null means the user can't sign in yet). Only an encoded hash, never a raw password. Seeded non-admin accounts without one get the demo password from `AccountSeeder`. Owned by Luyao. |

Repository `repository.common.UserRepository`: `findByEmail`, `findByRole`, `findByRole(Role, Sort)`.
Read by: everyone. Written by: `UserSeeder`; Luyao's account feature owns `passwordHash` and may update account profile fields.

## [Hermosada] `incident_category`

`entity.reporting.IncidentCategory`

| Field | Java type | Column | Notes |
|---|---|---|---|
| categoryId | `Long` | `category_id` | PK |
| name | `String` | `name` | not null, **unique**, length 50 |
| severityWeight | `int` | `severity_weight` | not null, 1–5 |

Repository `repository.reporting.IncidentCategoryRepository`: `Optional<IncidentCategory> findByName(String name)`.
Read by: all. Written by: Hermosada (seed only).

## [Hermosada] `incident_report`

`entity.reporting.IncidentReport`, enum `entity.reporting.ReportStatus`: `UNVERIFIED`, `PENDING_REVIEW`, `CONFIRMED`, `DISMISSED`.

| Field | Java type | Column | Notes |
|---|---|---|---|
| reportId | `Long` | `report_id` | PK |
| user | `User` | `user_id` | `@ManyToOne`, not null. The reporter, kept even when anonymous (abuse control) |
| category | `IncidentCategory` | `category_id` | `@ManyToOne`, not null |
| description | `String` | `description` | not null, length 1000 |
| latitude | `double` | `latitude` | not null |
| longitude | `double` | `longitude` | not null |
| anonymousFlag | `boolean` | `anonymous_flag` | not null. Console views show "Anonymous reporter" |
| status | `ReportStatus` | `status` | not null, length 20 |
| occurredAt | `LocalDateTime` | `occurred_at` | not null. When it happened |
| createdAt | `LocalDateTime` | `created_at` | not null, not updatable. Set in `@PrePersist` only if null |
| updatedAt | `LocalDateTime` | `updated_at` | not null. Set in `@PrePersist` and `@PreUpdate` |

Repository `repository.reporting.IncidentReportRepository`:
- `List<IncidentReport> findByStatusIn(Collection<ReportStatus> statuses)`: review queue
- `List<IncidentReport> findByStatus(ReportStatus status)`: alerts page, seeders
- `List<IncidentReport> findByUserOrderByCreatedAtDesc(User user)`: My Reports

Read by: all. Written by: Hermosada; Cedeño updates `status` only (see above).

## [Hermosada] `report_media`

`entity.reporting.ReportMedia`. At most 3 per report, enforced in Hermosada's service.

| Field | Java type | Column | Notes |
|---|---|---|---|
| mediaId | `Long` | `media_id` | PK |
| report | `IncidentReport` | `report_id` | `@ManyToOne`, not null |
| filePath | `String` | `file_path` | not null, length 500. Where the backend stores/serves the file (Hermosada decides; uploaded files are never committed) |
| mediaType | `String` | `media_type` | not null, length 50. MIME type, e.g. `image/jpeg` |
| uploadedAt | `LocalDateTime` | `uploaded_at` | not null |

Repository `repository.reporting.ReportMediaRepository`: `List<ReportMedia> findByReport(IncidentReport report)`.
Read by: Hermosada, Cedeño (review detail). Written by: Hermosada.

## [Cedeño] `corroboration`

`entity.reporting.Corroboration`. **Unique** on (`primary_report_id`, `matching_report_id`):
`@Table(name = "corroboration", uniqueConstraints = @UniqueConstraint(columnNames = {"primary_report_id", "matching_report_id"}))`

| Field | Java type | Column | Notes |
|---|---|---|---|
| corroborationId | `Long` | `corroboration_id` | PK |
| primaryReport | `IncidentReport` | `primary_report_id` | `@ManyToOne`, not null. The new report that found the match |
| matchingReport | `IncidentReport` | `matching_report_id` | `@ManyToOne`, not null. The earlier report it matched |
| distanceMeters | `double` | `distance_meters` | not null (`GeoUtils.haversineMeters`) |
| detectedAt | `LocalDateTime` | `detected_at` | not null |

Repository `repository.reporting.CorroborationRepository`:
`List<Corroboration> findByPrimaryReportOrMatchingReport(IncidentReport primary, IncidentReport matching)` (pass the same report twice to get both directions).
Read by: Hermosada, Cedeño (both directions). Written by: Hermosada.

**Matching rule.** The rule lives in core `service.common.CorroborationMatcher` (Cedeño) and is always on, so it works even when Review is switched off. It only calculates; it never saves. Hermosada's submit service maps reports to `Candidate`, calls `findMatches`, saves one row per `Match`, and promotes when `promote` is true:
```java
var result = corroborationMatcher.findMatches(toCandidate(saved),
        reportRepository.findAll().stream().map(this::toCandidate).toList());
for (var match : result.matches()) { /* save Corroboration(saved, matchedReport, match.distanceMeters(), now) */ }
if (result.promote()) { /* saved + matched UNVERIFIED reports → PENDING_REVIEW */ }

private CorroborationMatcher.Candidate toCandidate(IncidentReport r) {
    return new CorroborationMatcher.Candidate(r.getReportId(), r.getLatitude(), r.getLongitude(),
            r.getCreatedAt(), r.getStatus() == ReportStatus.DISMISSED);
}
```
Call it after saving the new report, so `createdAt` is set; the matcher skips the new report in the list by `reportId`. `windowStart(createdAt)` is the earliest `createdAt` that can still match, if you want to narrow the query first.

## [Cedeño] `report_review`

`entity.review.ReportReview`, enums `entity.review.ReviewDecision` (`CONFIRMED`, `DISMISSED`) and `entity.review.Priority` (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`).

| Field | Java type | Column | Notes |
|---|---|---|---|
| reviewId | `Long` | `review_id` | PK |
| report | `IncidentReport` | `report_id` | `@ManyToOne`, not null |
| reviewer | `User` | `reviewer_id` | `@ManyToOne`, not null. A `SECURITY` user |
| decision | `ReviewDecision` | `decision` | not null, length 20 |
| priorityLevel | `Priority` | `priority_level` | nullable: null when dismissed |
| reason | `String` | `reason` | nullable, length 500. Dismiss reason: `False report`, `Duplicate`, `Insufficient information`, or `Other: <note>` |
| reviewedAt | `LocalDateTime` | `reviewed_at` | not null |

Repository `repository.review.ReportReviewRepository`: `Optional<ReportReview> findFirstByReportOrderByReviewedAtDesc(IncidentReport report)`.
Read by: Cedeño, Hermosada (report timeline, dismiss reason), Luyao (priority → suggested alert severity). Written by: Cedeño.

## [Cedeño] `field_assignment`

`entity.review.FieldAssignment`, enum `entity.review.AssignmentStatus`: `ASSIGNED`, `EN_ROUTE`, `ON_SCENE`, `RESOLVED`. **Unique** on (`report_id`, `officer_id`).

| Field | Java type | Column | Notes |
|---|---|---|---|
| assignmentId | `Long` | `assignment_id` | PK |
| report | `IncidentReport` | `report_id` | `@ManyToOne`, not null |
| officer | `User` | `officer_id` | `@ManyToOne`, not null. A `SECURITY` user |
| status | `AssignmentStatus` | `status` | not null, length 20 |
| assignedAt | `LocalDateTime` | `assigned_at` | not null |

Repository `repository.review.FieldAssignmentRepository`: `findByOfficer(User officer)`, `findByReport(IncidentReport report)`.
Read by: Cedeño. Written by: Cedeño.

## [Luyao] `alert`

`entity.alerts.Alert`, enum `entity.alerts.AlertSeverity`: `ADVISORY`, `WARNING`, `CRITICAL`.

| Field | Java type | Column | Notes |
|---|---|---|---|
| alertId | `Long` | `alert_id` | PK |
| report | `IncidentReport` | `report_id` | `@ManyToOne`, not null. Always a confirmed report |
| createdBy | `User` | `created_by` | `@ManyToOne`, not null. A `SECURITY` user |
| title | `String` | `title` | not null, length 150 |
| message | `String` | `message` | not null, length 1000 |
| severity | `AlertSeverity` | `severity` | not null, length 20 |
| radiusMeters | `int` | `radius_meters` | not null, 50–1000. Centered on the report's location |
| createdAt | `LocalDateTime` | `created_at` | not null |

Repository `repository.alerts.AlertRepository`: `findByReport(IncidentReport report)`, `findByCreatedAtAfter(LocalDateTime since)`.
Read by: Luyao, Cedeño (whether a report has an alert). Written by: Luyao.

## [Luyao] `alert_recipient`

`entity.alerts.AlertRecipient`, enum `entity.alerts.DeliveryStatus`: `DELIVERED`, `FAILED`, `READ`.

| Field | Java type | Column | Notes |
|---|---|---|---|
| recipientId | `Long` | `recipient_id` | PK |
| alert | `Alert` | `alert_id` | `@ManyToOne`, not null |
| user | `User` | `user_id` | `@ManyToOne`, not null |
| deliveryStatus | `DeliveryStatus` | `delivery_status` | not null, length 20. `FAILED` when the user's `deviceToken` is null |
| deliveredAt | `LocalDateTime` | `delivered_at` | not null |

Repository `repository.alerts.AlertRecipientRepository`: `findByAlert(Alert alert)`, `findByUser(User user)`.
Read by: Luyao. Written by: Luyao.

## [Luyao] `notification`

`entity.alerts.Notification`, enum `entity.alerts.NotificationType`: `REPORT_CONFIRMED`, `REPORT_DISMISSED`.

| Field | Java type | Column | Notes |
|---|---|---|---|
| notificationId | `Long` | `notification_id` | PK |
| user | `User` | `user_id` | `@ManyToOne`, not null. The reporter |
| report | `IncidentReport` | `report_id` | `@ManyToOne`, not null |
| type | `NotificationType` | `type` | not null, length 30 |
| message | `String` | `message` | not null, length 500. Includes the dismiss reason when dismissed |
| isRead | `boolean` | `is_read` | not null, false on insert |
| createdAt | `LocalDateTime` | `created_at` | not null |

Repository `repository.alerts.NotificationRepository`: `List<Notification> findByUserOrderByCreatedAtDesc(User user)`.
Read by: Luyao, Hermosada. Written by: Cedeño creates; Luyao marks read.

## [Luyao] account tables and fields

The account feature owns `User.passwordHash` and `password_reset_token`. **Changes to `User` need all three to approve.**

### `User.passwordHash`

`entity.common.User`, account field owned by Luyao.

| Field | Java type | Column | Notes |
|---|---|---|---|
| passwordHash | `String` | `password_hash` | nullable (null means the user can't sign in yet); length 255. Store only an encoded password hash, never a raw password. |

### `password_reset_token`

`entity.account.PasswordResetToken`. Stores only the SHA-256 hex digest of a reset token, never the usable token.

| Field | Java type | Column | Notes |
|---|---|---|---|
| tokenId | `Long` | `token_id` | PK |
| user | `User` | `user_id` | `@ManyToOne`, not null |
| tokenHash | `String` | `token_hash` | not null, **unique**, length 64. SHA-256 hex digest |
| expiresAt | `LocalDateTime` | `expires_at` | not null |
| usedAt | `LocalDateTime` | `used_at` | nullable; null until consumed |
| createdAt | `LocalDateTime` | `created_at` | not null, not updatable. Set in `@PrePersist` |

Repository `repository.account.PasswordResetTokenRepository`:
`Optional<PasswordResetToken> findByTokenHash(String tokenHash)`,
`List<PasswordResetToken> findByUser(User user)`.
Read by: Luyao. Written by: Luyao.

---

## Seed data

Seeders are `ApplicationRunner` classes in your `seed/<feature>/` package, annotated with your feature annotation. They run in this order:

| Order | Seeder | Owner |
|---|---|---|
| `@Order(1)` | `seed.common.UserSeeder` (done) | Common |
| `@Order(2)` | reporting seeder | Hermosada |
| `@Order(3)` | review seeder | Cedeño |
| `@Order(4)` | alerts seeder | Luyao |
| `@Order(5)` | account seeder | Luyao |

Rules:
- Insert only when **your** table is empty (`if (repository.count() > 0) return;`).
- Find users by email (constants in `UserSeeder`, e.g. `UserSeeder.DEMO_USER_EMAIL`), never by id. Find reports by category + status, never by id.
- Timestamps are relative to now (`LocalDateTime.now().minusMinutes(15)`), so a fresh database always has a "recent" cluster.
- Place points with `GeoUtils.offsetMeters(campusLat, campusLng, northM, eastM)` from `AppSettings.campus()`.

Seeded users: demo campus user `juan.cruz@cit.edu`, ten more campus users (`joshua.tan@cit.edu` has no device token), officers `ramon.villanueva@cit.edu`, `liza.ocampo@cit.edu`, `dennis.abella@cit.edu`. Full list in `UserSeeder`.

### Hermosada `@Order(2)`

The 7 categories: Theft 3, Suspicious Person 4, Harassment 4, Fire/Smoke 5, Medical Emergency 5, Facility Hazard 2, Other 1.

Then these 9 reports (from the prototype's `seed.ts`, tag `prototype-v1`). Offsets are meters from campus center; "created" is minutes before startup; `occurredAt` is 5 minutes before `createdAt` unless noted.

| Reporter | Category | Status | Anonymous | North, East | Created | Purpose |
|---|---|---|---|---|---|---|
| juan.cruz | Theft | CONFIRMED | no | 100, -50 | 1560 (26 h), occurred 20 min before | Demo user; confirmed, **no alert** |
| juan.cruz | Facility Hazard | DISMISSED | no | -90, 30 | 1200 (20 h) | Demo user; dismissed as Duplicate |
| juan.cruz | Other | UNVERIFIED | yes | -110, -50 | 70 | Demo user; still waiting |
| angela.mendoza | Fire/Smoke | CONFIRMED | no | -40, 70 | 300 (5 h) | Confirmed, **alert already sent** |
| maria.santos | Harassment | PENDING_REVIEW | no | 110, 50 | 180 | Corroborated trio |
| bea.castillo | Harassment | PENDING_REVIEW | yes | 125, 65 | 174 | Corroborated trio |
| kristine.bautista | Harassment | PENDING_REVIEW | no | 95, 75 | 168 | Corroborated trio |
| paolo.reyes | Suspicious Person | UNVERIFIED | no | 25, 0 | 15 | Live-demo cluster |
| mark.villareal | Suspicious Person | UNVERIFIED | yes | -25, 0 | 10 | Live-demo cluster |

Plus `corroboration` rows linking the three Harassment reports to each other. The two Suspicious Person reports are ~50 m apart, so a third report at the default pin (campus center) within 30 minutes of startup matches both and moves all three to `PENDING_REVIEW`.

### Cedeño `@Order(3)`

- Reviews: Theft → `CONFIRMED`, `HIGH`, reviewer Villanueva. Fire/Smoke → `CONFIRMED`, `CRITICAL`, reviewer Villanueva. Facility Hazard → `DISMISSED`, reason `Duplicate`, reviewer Ocampo.
- Assignments: Theft → Villanueva `EN_ROUTE`. Fire/Smoke → Villanueva `ON_SCENE`, Ocampo `ASSIGNED`.
- Notifications to the reporters (`REPORT_CONFIRMED` / `REPORT_DISMISSED`); the demo user's dismissal notification is already read. This part needs Luyao's `Notification` entity, so it waits for his entities PR.

### Luyao `@Order(4)`

- One alert for the Fire/Smoke report: `CRITICAL`, 300 m, created by Villanueva, title `Fire/Smoke near the gym`, message `Smoke reported at the electrical room beside the gym. Stay away from the area and follow staff instructions.`
- Recipients: every campus user within 300 m of the report. `FAILED` if their device token is null, otherwise `DELIVERED`; the demo user's is `READ`.
- Leave the Theft report without an alert, so there is something to broadcast in the demo.

### Luyao `@Order(5)`

`AccountSeeder` gives every seeded non-admin account with a null or blank `passwordHash` the demo password from `verisafe.account.demo-password` (default `verisafe123`, override with `VERISAFE_DEMO_PASSWORD`). It is hashed once and the same hash is reused, so startup stays fast. A hash that is already set is never overwritten. No usable password-reset tokens are seeded.
