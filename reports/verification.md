# Verification record

These checks were run locally on 12 December 2026 with Node.js 24.20.0. They are observed local results, not claims about remote CI or independent human review.

| Check | Result |
| --- | --- |
| `npm test --workspace backend` | 8 passed, 0 failed. Includes booking concurrency, rollback, permissions, date validation, and safe total checks. The rollback test deliberately triggers a database error; its stack trace is expected. |
| `npm run test:coverage --workspace backend` | 8 passed. All-files coverage: 98.53% lines, 84.00% branches, 95.74% functions. Booking service: 100% lines. |
| `npm test --workspace frontend` | 5 passed, 0 failed. Includes expired-session handling and empty API response reporting. |
| `npm run build --workspace frontend` | Passed with Vite 6.4.6. |
| `npm run format:check` | Passed. |
| `npm run e2e` | Passed on an isolated temporary SQLite database and local ports. Covered registration, search/reset, booking, inventory change, cancellation with in-page confirmation, login failure and success, persisted booking history, guest admin redirect, admin create/edit/add/delete with in-page dialogs, sold-out controls, mobile overflow, and unexpected browser errors. |

The browser runner starts its own API and Vite processes, seeds sample events and an admin account, then cleans up the temporary database and processes. Playwright captured `screenshots/events.png`, `screenshots/bookings.png`, `screenshots/admin.png`, and `screenshots/mobile-events.png` from the running app. Desktop and 390 px mobile screenshots were visually inspected. No horizontal overflow was observed at 390 px or 320 px.

The first committed API test (`0c797b3`) failed with `ERR_MODULE_NOT_FOUND` for `backend/src/app.js` before implementation. Feature commit `2a5d1f0` made it pass. Later tests were added after the initial implementation. The rollback test intentionally causes an internal error and confirms inventory and booking history remain unchanged.

The earlier `npm ci` and dependency audit reported zero vulnerabilities on 11 December 2026; they were not repeated in this pass. GitHub Actions now includes the browser test, but it has not been run remotely. Deployment has not been attempted. The browser suite does not cover every edge case or a full keyboard and screen-reader audit. No independent human review is claimed.
