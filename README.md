# Eventora — Event Ticket Booking System

Eventora is a full-stack booking kata for the Incubyte Software Craftsperson Apprenticeship. Registered users can browse upcoming events, reserve tickets, view booking history, and cancel before an event starts. Administrators can create, edit, delete, and add seats to events.

## Stack and architecture

- API: Node.js 24, Express, SQLite (`node:sqlite`), JWT, bcrypt, and Zod.
- UI: React, Vite, React Router, and Tailwind CSS.
- Tests: Node's test runner with real SQLite databases.

The development prompt proposed MongoDB. Docker and MongoDB were unavailable locally, so this implementation uses persistent SQLite, which the official assignment permits. Node 24 currently marks `node:sqlite` as experimental. SQLite unique constraints protect email and event code. `BEGIN IMMEDIATE` transactions and conditional updates protect booking inventory across database connections. Booking history uses foreign keys.

## Run locally

Install Node.js 24+ and npm. In the repository root:

```powershell
npm ci
if (-not (Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
# Edit backend/.env and set JWT_SECRET to a random value of at least 32 characters.
npm run seed --workspace backend
npm run dev --workspace backend
```

In another terminal run `npm run dev --workspace frontend`, then open `http://localhost:5173`. Vite proxies `/api` to `http://localhost:3000`. The backend loads `backend/.env` automatically when it exists. The backend example file intentionally leaves `JWT_SECRET` blank; replace it before starting. `backend/.env` is ignored by Git. The frontend can use `frontend/.env` for `VITE_API_URL` in a deployed environment.

If your terminal is already in `backend`, run `npm run dev` after setting up `.env`; the entry point is `src/index.js`. From `frontend`, run `npm run dev` for the UI. There is no root `server.js` or `index.js` to pass to nodemon.

To create an admin, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 12 characters), then run `npm run create-admin --workspace backend`. The command refuses to overwrite an existing account. Public registration always creates a regular user. The demo seed uses future dates relative to execution and preserves existing rows.

## API

All event and booking routes require `Authorization: Bearer <token>`. Admin operations additionally require an admin account.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Log in |
| GET | `/api/events` | Upcoming events |
| GET | `/api/events/search` | Filter by `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| POST | `/api/events` | Create event (admin) |
| PUT | `/api/events/:id` | Edit event details (admin) |
| DELETE | `/api/events/:id` | Delete event with no booking history (admin) |
| POST | `/api/events/:id/add-seats` | Add seats (admin) |
| POST | `/api/events/:id/book` | Book `{ "tickets": 2 }` |
| GET | `/api/bookings/me` | Own bookings |
| POST | `/api/bookings/:id/cancel` | Cancel eligible booking |
| GET | `/api/health` | Health check |

API money fields (`priceCents`, `totalPriceCents`) are integer **paise**. The UI displays rupees. API times are UTC ISO 8601 and the UI displays local browser time. Generic event updates exclude `availableSeats` so inventory changes only through booking, cancellation, or adding seats.

## Business rules

Ticket quantities must be positive integers and cannot exceed available seats. An event must be in the future when booked. A booking stores the original unit and total price. Only the owner can cancel, before the event starts, and only once. Cancellation restores exactly the booked seats. Events with booking history cannot be deleted.

## Verification and development process

```powershell
npm test --workspace backend
npm run test:coverage --workspace backend
npm test --workspace frontend
npm run build --workspace frontend
npm run format:check
npm run e2e
```

`npm run e2e` starts an API and Vite server on available local ports, seeds a temporary SQLite database, creates a temporary admin, runs the full browser workflow, refreshes the screenshots, and cleans up its processes and database. Install Chrome on Windows or Playwright Chromium (`npx playwright install chromium`) first.

The first committed API test was run and failed because the application module did not exist. The next feature commit made it pass. Later tests verify permissions, filtering, history, validation, concurrency, rollback, and authentication rate limiting. Those later tests were added after the initial implementation and are not presented as test-first. A later refactor separated routes, pages, and booking transaction logic without changing behavior. Actual verification results are in `reports/verification.md`.

Latest local results: **8/8 backend tests**, **5/5 frontend tests**, browser smoke passed, and production build passed. Backend coverage including tests: **98.53% lines, 84.00% branches, 95.74% functions**. The booking service reached 100% line coverage. See the report for verification limits.

GitHub Actions runs `npm ci`, backend and frontend tests, formatting checks, a frontend build, and the isolated browser smoke test on pushes and pull requests. No remote CI success is claimed. SQLite requires a persistent writable disk on one host; an ephemeral server deployment would need persistent storage or a different database. `frontend/vercel.json` contains an SPA rewrite. Set `VITE_API_URL` to the HTTPS API origin, and set `CORS_ORIGIN`, `DATABASE_PATH`, and `JWT_SECRET` for the backend. No live deployment is claimed.

## Security and limitations

Passwords use bcrypt, JWTs expire after eight hours, and registration cannot grant admin access. Helmet, a 16 KB JSON limit, Zod request validation, parameterized SQL, configured CORS, and a per-process authentication rate limiter provide a basic security baseline. Event dates must be in the future, and bookings reject totals beyond JavaScript's safe integer range. Frontend tests cover guest and expired-session routing, sold-out booking controls, ticket total preview, and empty API responses. The browser smoke test covers register, browse, book, cancel, and admin create/edit/add-seats against the real API, including in-page confirmation dialogs and mobile overflow; it does not cover every edge case. Independent accessibility review and remote deployment remain outstanding. The `screenshots/` images came from that running browser test.

## Screenshots

![Upcoming events in Eventora](screenshots/events.png)

![Booking history in Eventora](screenshots/bookings.png)

![Admin event management in Eventora](screenshots/admin.png)

![Mobile event listing in Eventora](screenshots/mobile-events.png)

## My AI Usage

Codex assisted with architecture, implementation, tests, UI, and documentation. It ran the commands documented in `reports/verification.md`, found a middleware bug from a failing test, and fixed it. AI-assisted commits include the `Co-authored-by: Codex <AI@users.noreply.github.com>` trailer. Codex selected SQLite because MongoDB and Docker were unavailable locally, and selected database transactions for inventory consistency.

The project owner should add their own truthful reflection and record any manual review they actually performed. AI output still requires human review for product behavior, accessibility, security, and interview readiness. The assessment requires unedited complete AI chat histories in `prompts/`; this session and earlier planning sessions must be exported from their tools before submission if not already present.
