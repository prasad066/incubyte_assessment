# Verification record

Commands were run locally on 11 December 2026 using Node.js 24.20.0. These are observed results, not remote CI claims.

| Check | Result |
| --- | --- |
| `npm run test:coverage --workspace backend` | 7 tests passed, 0 failed |
| `npm test --workspace frontend` | 2 tests passed |
| `npm run build --workspace frontend` | Passed, Vite 6.4.6 |
| `npm run format:check` | Passed |
| `npm run e2e` | Passed against running API and SQLite: register, browse, book, cancel, guest admin redirect, admin create/edit/add seats |
| `npm audit --json` | Initially 4 advisories; after Zod/Vitest updates, npm reported 0 vulnerabilities |

The latest backend coverage run reported `app.js` 93.50% lines, 73.17% branches, 92.00% functions. The all-files total (including tests) was 96.96% lines, 77.67% branches, 94.59% functions. Uncovered `app.js` lines were 150–153, 179–185, 206–210, 212–215, 267–268, 294–297, and 310–311.

The first committed test (`0c797b3`) failed with `ERR_MODULE_NOT_FOUND` for `backend/src/app.js` before implementation. Feature commit `2a5d1f0` made that test pass. Later test scenarios were added after implementation. The rollback test intentionally causes an internal error and confirms the seat count and booking table remain unchanged.

Browser screenshots: `screenshots/events.png`, `screenshots/bookings.png`, `screenshots/admin.png`. These were captured by Playwright using installed Chrome against the running app. No mocked UI screenshots are included.

GitHub Actions has not been run remotely. Deployment has not been attempted. The browser smoke suite does not cover every edge case or keyboard interaction. No independent human review is claimed.
