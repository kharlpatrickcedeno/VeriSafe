# Deviations from the group's ERD / UML diagrams

Every place VeriSafe differs from the ERD, activity diagrams, or sequence diagrams. Started with the front-end prototype (tag `prototype-v1`) and carried into the real build. **If your feature differs from the diagrams, add an entry here in the same PR.**

## Data model (ERD)

- **`occurred_at` added to IncidentReport.** Records when the incident happened, separate from `created_at` (when it was submitted).
- **User has no `password_hash` yet; Gavin's account feature adds it.** Until then, the `X-User-Id` header stands in for login (see CONTRIBUTING.md).

## Feature 1 — Incident Reporting (Activity 1)

- **Initial status is Unverified.** Activity 1 says a new report starts as Pending Review. Here it starts as Unverified and only moves to Pending Review when corroborated.
- **Matched Unverified reports are also promoted to Pending Review.** When a new report reaches `MIN_MATCHING_REPORTS` matches, the earlier matched reports that are still Unverified move to Pending Review too, not only the new one.

## Feature 2 — Report Reviewing & Verification (Activity 2 / Sequence 2)

- **Status name is "Confirmed".** Activity 2 calls it "Verified".
- **Confirming notifies the reporter, not nearby users.** Sequence 2 notifies nearby users on confirmation. Here nearby users are only reached through a Feature 3 alert.
- **Field officer assignment is included.** Sequence 2 doesn't include assigning officers.

## Feature 3 — Alerts & Notifications (Activity 3)

- **Alert scope is a radius.** Activity 3 targets a campus zone. Here an alert reaches users within `radius_meters` of the incident.
- **Alerts always come from a confirmed report.** Activity 3 allows standalone alerts. Here every alert has a `report_id`.

## Prototype decisions

These fill gaps in the spec. None of them change the diagrams, but each one is a choice the group should be ready to explain.

- **Pending Review step on the reporter's timeline.** No status history is stored, so the prototype's `pendingReviewSince` (in `logic.ts`, tag `prototype-v1`) works it out from Corroboration rows. A report was promoted if it, or a newer report that matched it, had at least `MIN_MATCHING_REPORTS` matches.
- **Corroboration rule in core.** The matching rule (FR Obj 3-M1-T2) is a core service, so Reporting can promote reports even when Review is switched off. Reporting writes the rows; Review only reads them.
- **Dismissal note.** The note is stored with the reason in `ReportReview.reason`, e.g. `Other: Reporter confirmed it was a maintenance worker.`
- **Alert center.** An alert's radius is centered on its report's location.
- **Alert form defaults.** The title is `<Category> reported on campus`. Severity is suggested from the review priority (Critical → Critical, High/Medium → Warning, Low → Advisory). The radius starts at 200 m.
- **Critical alert on the phone.** The dialog has one button, Acknowledge. It marks the alert Read and opens it.
- **Delivered counts.** "Delivered" in Sent alerts includes recipients who have since read the alert.
- **Assignment location.** Shown as coordinates.
- **Console on narrow screens.** Below 768 px the sidebar becomes a top bar. The spec only defines the desktop layout.
- **Campus center.** `CAMPUS_CENTER` is `[10.29578, 123.88046]`, the center of the CIT-U campus outline in OpenStreetMap. It replaces the spec's approximate `[10.2945, 123.8811]`, which sits at the campus edge on N. Bacalso Ave. The real build uses the same point in `application.properties` (`verisafe.campus.*`) and `frontend/src/core/config.js`.
- **Cross-tab sync.** *(Prototype only.)* Phone and console tabs shared state through localStorage. In the real build they share state through the backend.
