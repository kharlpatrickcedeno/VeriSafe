# VeriSafe

Campus Safety Reporting & Verification System for CIT-U. Campus users report incidents from their phones, security personnel verify them in a console, and confirmed incidents become campus alerts.

React + Vite + Tailwind frontend, Spring Boot + MySQL backend. BSIT group project.

| Member | GitHub | Feature | Owns |
|---|---|---|---|
| Hanz Ivan Hermosada | `hanzivanhermosada` | Incident Reporting (campus user, phone screens) | `reporting` |
| Kharl Patrick Cedeño | `kharlpatrickcedeno` | Report Reviewing & Verification (security console) | `review` + the shared core |
| Gavin Rian Luyao | `gavinrianluyao` | Alerts & Notifications, plus registration, login/logout, password recovery, edit account | `alerts`, `account` |

## Quick start

Full steps and fixes for common errors: **[docs/SETUP.md](docs/SETUP.md)**.

1. Install Git, JDK 17+, Node.js LTS and MySQL 8+.
2. Copy `backend/local.properties.example` to `backend/local.properties` and add your MySQL root password.
3. Backend: `cd backend`, then `.\mvnw spring-boot:run` → <http://localhost:8080/api/users>
4. Frontend, in a second terminal: `cd frontend`, `npm install`, `npm run dev` → <http://localhost:5173>
5. Pick users in the two "Sign in as" menus, then open `/app` (phone) and `/console`.

## Docs

- [SETUP.md](docs/SETUP.md): install, run, daily git routine, troubleshooting
- [CONTRIBUTING.md](docs/CONTRIBUTING.md): ownership rules, branches, PRs, coding conventions
- [ENTITIES.md](docs/ENTITIES.md): every table, its owner and exact fields, seed data duties
- [DEVIATIONS.md](docs/DEVIATIONS.md): where we differ from the ERD and UML diagrams
- [PROTOTYPE-SPEC.md](docs/PROTOTYPE-SPEC.md): screen behavior reference from the prototype
