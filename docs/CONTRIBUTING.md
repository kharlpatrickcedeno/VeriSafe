# Contributing

How we split the work so each feature builds, runs and demos on its own. Setup and git commands: [SETUP.md](SETUP.md). Tables: [ENTITIES.md](ENTITIES.md).

## Ownership

| Member | Branch | Backend packages | Frontend folder |
|---|---|---|---|
| Hanz Ivan Hermosada | `feature/reporting` | `*/reporting/` | `src/features/reporting/` |
| Kharl Patrick Cedeño | `feature/review` | `*/review/` | `src/features/review/` |
| Gavin Rian Luyao | `feature/alerts`, `feature/account` | `*/alerts/`, `*/account/` | `src/features/alerts/`, `src/features/account/` |

`*` = each layer: `entity`, `repository`, `service`, `controller`, `dto`, `seed` under `backend/src/main/java/com/cituccs/verisafe/`. Tests go in the same packages under `src/test/java/`.

**Everything else is core**, including:
- backend: `config/`, `exception/`, `util/`, every `common/` package, `VerisafeApplication.java`, `application.properties`, `pom.xml`
- frontend: `src/core/`, `src/components/ui/`, `src/lib/`, `App.jsx`, `main.jsx`, `IndexPage.jsx`, `index.css`, `package.json`, the config files
- `docs/`, `.github/`, root files

Core changes go in their own PR that **all three review**. `.github/CODEOWNERS` lists who approves each folder: a member's folders are approved by the other two, core by any of us except the author. GitHub requests them as reviewers automatically. Adding a library (`pom.xml` or `package.json`) or a shadcn component (`npx shadcn add <name>`) is a core change.

## Rules

1. **Work only in your folders.** Need something in core or in another member's folder? Ask in a PR or issue.
2. **Read anything, write only your own tables.** The two exceptions are listed in [ENTITIES.md → Who writes what](ENTITIES.md#who-writes-what).
3. **Never call another member's service methods that change data.** Read their data through their **repositories**, which are always on. Their services may be switched off.
4. **Check `isEnabled()` before linking to another member's screen**:
   ```jsx
   {isEnabled('alerts') && <Link to={`/console/alerts/new?report=${id}`}>Create alert</Link>}
   ```
5. **Feature switches on both halves.**
   - Backend: put your annotation (`@ReportingFeature`, `@ReviewFeature`, `@AlertsFeature`, `@AccountFeature`) on every controller, service and seeder. Never on entities or repositories.
   - Frontend: every route, tab, nav item and banner is registered in your `src/features/<id>/index.js`. Never edit `App.jsx` to add a screen.
6. Your feature must run with only your feature on. CI checks this on every PR.

## Branches and pull requests

`main` is protected: GitHub rejects direct pushes and force-pushes to it, and a PR can't be merged until CI is green and a code owner has approved.

- **Everything reaches `main` through a pull request.**
- Branches: `feature/reporting` (Hanz), `feature/review` (Kharl), `feature/alerts` and `feature/account` (Gavin). Create yours from the current `main`.
- Small PRs into `main`, often. Entities first (see [ENTITIES.md](ENTITIES.md#entities-first-rule)).
- **Update your branch with `git merge main`, not rebase.** Merging never needs a force-push. Never use `git push --force`.
- Commit messages: `type(scope): what changed`.
  - type: `feat`, `fix`, `chore`, `docs`, `test`, `refactor`
  - scope: `reporting`, `review`, `alerts`, `account`, `core`
  - e.g. `feat(review): add confirm dialog`, `fix(alerts): count failed deliveries`, `chore(core): bump vite`

### Reviewing and merging

| PR type | Reviewers | Merge when |
|---|---|---|
| Feature (only your folders) | The other two members | 1 approval + CI green |
| Core (anything outside your folders) | The other two members | 2 approvals + CI green |

1. Open the PR. GitHub adds the reviewers from CODEOWNERS; check they appear under **Reviewers** (right sidebar).
2. Reviewers check the [PR checklist](#pr-checklist) and either **Approve** or **Request changes**.
3. Once the approvals are in and the checks show a green ✓, **the author** clicks **Merge pull request** (merge commit). GitHub enables the button after one approval, so **for a core PR, wait for the second one** before you click.
4. Keep your branch. Don't click "Delete branch" after merging; you'll keep working on it.

### PR checklist

- [ ] I touched only my folders, **or** this is a core PR with both other members as reviewers.
- [ ] I have the approvals (feature: 1, core: 2).
- [ ] CI is green.
- [ ] It runs with only my feature on (`verisafe.features.*` / `VITE_FEATURES`).
- [ ] Service methods are commented with their diagram step.
- [ ] `docs/DEVIATIONS.md` is updated if I differ from the diagrams.

## Backend conventions

Flow: **Controller → Service → Repository → Database.** Business logic lives in services.

**Entities**
- `@Entity @Table(name = "<table>")`, first line `// Owner: <surname>`.
- Id: `Long`, `@Id @GeneratedValue(strategy = GenerationType.IDENTITY)`, named after the table (`reportId` → `report_id`).
- Every field has `@Column(name = "...")` with the column from ENTITIES.md.
- Enums: `@Enumerated(EnumType.STRING)`. Enum classes live next to their entity.
- Relationships: `@ManyToOne` on the child only, with `@JoinColumn(name = "...")`; the field type is the parent entity. No `@OneToMany`.
- Timestamps: `LocalDateTime`, set in `@PrePersist`/`@PreUpdate`. Only fill `createdAt` when null, so seeders can backdate it (see `User.onCreate()`).
- Plain getters/setters, a no-arg constructor, `jakarta.persistence` imports, no Lombok.

**Controllers and DTOs**
- Return DTO records, never entities. This avoids JSON loops and lets Review show "Anonymous reporter" without leaking the name.
- Request bodies are records with validation annotations, taken as `@Valid @RequestBody`.
- URLs: `/api/<area>/...`, e.g. `/api/reports`, `/api/review/...`, `/api/alerts`, `/api/notifications`, `/api/account/...`.
- Get the signed-in user with `@CurrentUser User user`. It is never null; a missing user is already a 401.

**Services**
- `@Service` + your feature annotation. Use `@Transactional` on methods that write.
- Comment each public method with the sequence/activity diagram step it implements; we explain these in our defense.
  ```java
  /** Activity 2, "Confirm report": set status CONFIRMED, save review, assign officers, notify reporter. */
  ```
- Throw `NotFoundException` (404) or `BadRequestException` (400). `GlobalExceptionHandler` turns every error into the same `ApiError` JSON; never build error responses yourself.
- Settings (corroboration radius, campus center, ...) come from `AppSettings`; never hardcode them.
- Distances: `GeoUtils.haversineMeters(...)`.

Example:
```java
// Owner: Cedeño
@ReviewFeature
@RestController
@RequestMapping("/api/review")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @PostMapping("/reports/{reportId}/confirm")
    public ReviewDto confirm(@CurrentUser User officer, @PathVariable Long reportId,
            @Valid @RequestBody ConfirmRequest body) {
        return reviewService.confirm(officer, reportId, body);
    }
}
```

**Tests** run on H2, an in-memory database, so nobody needs MySQL for `./mvnw verify`. For API tests copy the setup of `UserApiTests`: plain `@SpringBootTest` plus MockMvc built from the context, so every test class shares one app and one database.

**Changing an entity's shape** (renaming a column, adding an enum value) needs a database reset on everyone's machine. `ddl-auto=update` adds new columns but never changes existing ones. Say so in the PR description. See [SETUP.md → Reset the database](SETUP.md#7-reset-the-database).

## Frontend conventions

- The frontend is plain JavaScript (no TypeScript): `.jsx` for files with JSX, `.js` for the rest.
- Screens and hooks live in `src/features/<id>/`. Register them in that folder's `index.js`:
  ```jsx
  const review = {
    id: 'review', name: 'Report Reviewing & Verification', owner: 'Cedeño',
    routes: [
      { path: '/console/queue', element: <Queue />, surface: 'console', label: 'Review queue' },
      { path: '/console/queue/:id', element: <ReviewDetail />, surface: 'console' },
    ],
    phoneTabs: [],
    consoleNav: [{ to: '/console/queue', label: 'Review Queue', icon: ListChecks, order: 10 }],
  }
  ```
  (Rename `index.js` to `index.jsx` once it contains JSX.) `surface` is `app` (inside the phone frame), `console`, or `public` (no frame, e.g. login). Routes with a `label` show up on the index page.
- **Data goes through `apiFetch` and TanStack Query** (`useQuery` to read, `useMutation` to write). No `useEffect` + `fetch`, no localStorage for data, no new state libraries.
  ```js
  export const useQueue = () =>
    useQuery({ queryKey: ['review', 'queue'], queryFn: () => apiFetch('/api/review/queue') })

  export function useConfirm(reportId) {
    const queryClient = useQueryClient()
    return useMutation({
      mutationFn: (body) =>
        apiFetch(`/api/review/reports/${reportId}/confirm`, { method: 'POST', json: body }),
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ['review'] }),
    })
  }
  ```
  `apiFetch` sends the right `X-User-Id` for the phone or the console. On failure it throws `ApiRequestError` with the backend's `message` and `fieldErrors`.
- Signed-in user: `useMe()` (the full user) or `useSession()` (just the id). Don't read localStorage yourself.
- Styling: **Tailwind utility classes** and the shadcn components in `src/components/ui/`. No separate CSS files.
- Shared pieces in `src/core/components/`: `PhoneFrame`/`PhoneHeader`, `ConsoleLayout`, `MapView`, `StatusBadge`, `SeverityBadge`. Format helpers in `src/lib/format.js`. Settings in `src/core/config.js`.
- Backend enums arrive as their Java names (`PENDING_REVIEW`); the values are listed in [ENTITIES.md](ENTITIES.md).

### Routes per member

| Member | Screens | Tabs / nav / banner |
|---|---|---|
| Hermosada (reporting) | `/app/report`, `/app/report/submitted/:id`, `/app/reports`, `/app/reports/:id` | Phone tabs: Report, My Reports |
| Cedeño (review) | `/console/queue`, `/console/queue/:id`, `/console/assignments` | Console nav: Review Queue, Assignments |
| Luyao (alerts) | `/console/alerts`, `/console/alerts/new`, `/app/map`, `/app/inbox`, `/app/alerts/:id` | Phone tabs: Map, Inbox. Console nav: Alerts. Phone banner: incoming alert |
| Luyao (account) | `/login`, `/register`, `/forgot-password` (public), `/app/account` | — |

Suggested tab/nav `order` values: Report 10, My Reports 20, Map 30, Inbox 40; Review Queue 10, Assignments 20, Alerts 30.

## Repository settings (Kharl, once)

The repo is public, which on the free plan gives us branch protection, code-owner reviews and unlimited CI minutes.

1. **Settings → General → Danger Zone → Change repository visibility → Public.**
2. **Settings → Collaborators:** Sir Lance (Professor), Hanz and Gavin are listed as **Collaborator**. Code owners need this access, or GitHub ignores them.
3. **Settings → General → Pull Requests:**
   - Keep **Allow merge commits** ticked; untick **Allow squash merging** and **Allow rebase merging**. Those rewrite your commits into new ones, so the next `git merge main` into your long-lived feature branch runs into conflicts.
   - Leave **Automatically delete head branches** unticked, or GitHub deletes your feature branch after every merged PR.
4. **Settings → Branches → Add classic branch protection rule**, branch name pattern `main`:
   - Tick **Require a pull request before merging**, then **Require approvals** (1) and **Require review from Code Owners**.
   - Tick **Require status checks to pass before merging** and add all 10 CI jobs: `Backend (all)`, `Backend (reporting)`, `Backend (review)`, `Backend (alerts)`, `Backend (account)` and the same five for `Frontend`. A job only shows up in the search after CI has run it once.
   - Tick **Do not allow bypassing the above settings**, so the rules apply to Kharl too.
   - Leave **Require linear history** unticked; it blocks merge commits. Leave **Allow force pushes** and **Allow deletions** unticked.
5. Open `.github/CODEOWNERS` on GitHub. An error banner there means a username is wrong or lacks access.
