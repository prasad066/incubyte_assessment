# Verification record

Commands were run locally on 11 December 2026 using Node.js 24.20.0. These are observed results, not remote CI claims.

The final browser review used a separate persistent SQLite file in `reports/` and a running API and Vite server. An agent operated the browser and visually inspected desktop and mobile screenshots. This is not a claim of independent human review by the project owner.

| Check | Result |
| --- | --- |
| `npm run test:coverage --workspace backend` | 8 tests passed, 0 failed |
| `npm test --workspace frontend` | 3 tests passed |
| `npm run build --workspace frontend` | Passed, Vite 6.4.6 |
| `npm run format:check` | Passed |
| `npm run e2e` | Passed against running API and isolated SQLite: register, search/reset, book 2 tickets, verify seat decrement, cancel, verify seat restoration, failed and successful login, persisted cancelled booking, guest admin redirect, admin create/edit/add/delete, sold-out control, mobile overflow, and unexpected browser error check |
| `npm audit --json` | Initially 4 advisories; after Zod/Vitest updates, npm reported 0 vulnerabilities |
| `npm ci` | Passed from the committed lockfile; npm reported 0 vulnerabilities |
| `cd backend; npm run dev` | Passed after adding ignored `backend/.env` with a random JWT secret; `/api/health` returned `ok` |

The latest backend coverage run reported 100% lines and 94.74% branches in the booking service. The all-files total (including tests) was 98.46% lines, 83.33% branches, 95.74% functions. Uncovered production lines: `auth.routes.js` 39–40 and `event.routes.js` 22–28, 110–111, 137–140, 153–154. Event route branches remain the main coverage gap.

The first committed test (`0c797b3`) failed with `ERR_MODULE_NOT_FOUND` for `backend/src/app.js` before implementation. Feature commit `2a5d1f0` made that test pass. Later test scenarios were added after implementation. The rollback test intentionally causes an internal error and confirms the seat count and booking table remain unchanged.

Browser screenshots: `screenshots/events.png`, `screenshots/bookings.png`, `screenshots/admin.png`, and `screenshots/mobile-events.png`. These were captured by Playwright using installed Chrome against the running app. The screenshots were visually inspected; no horizontal overflow was observed at 390 px. A missing favicon caused a 404 during the first expanded browser run and was fixed. The deliberate invalid-login 401 is excluded from the unexpected-error assertion. No mocked UI screenshots are included.

GitHub Actions has not been run remotely. Deployment has not been attempted. The browser smoke suite does not cover every edge case or keyboard interaction. No independent human review is claimed. The development server started for this check was stopped afterward so the user's port 3000 remains free.
