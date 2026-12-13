# Requirements traceability

| Official requirement | Implementation | Verification |
| --- | --- | --- |
| Persistent database | `backend/src/config/db.js` | SQLite file used in browser smoke and two-connection API test |
| Register, login, token auth | `backend/src/routes/auth.routes.js` | Backend auth tests; browser registration/login |
| Event CRUD, admin access | `backend/src/routes/event.routes.js`, `frontend/src/pages/Admin.jsx` | Backend permission/CRUD test; browser admin create/edit |
| Upcoming list and search filters | `backend/src/routes/event.routes.js`, `frontend/src/pages/Events.jsx` | Backend combined filter test, including date range; browser browse |
| Unique event code | SQLite unique constraint | Backend duplicate-code test |
| Positive integer tickets and available seats | Zod schema and conditional SQL update in booking service | Backend invalid quantity and insufficient-seat tests |
| Reject past events | Booking service | Backend expired-event test |
| Future event creation and safe monetary totals | Event routes and booking service | Backend past-date and overflow assertions |
| Persistent booking record and historical total | SQLite booking table | Backend booking/history test |
| Owner-only, once-only cancellation before start | Booking service | Backend ownership, repeated cancellation, after-start, and browser cancel tests |
| Add seats | Backend route, admin UI | Backend route test; browser admin flow |
| Concurrency and rollback | SQLite transaction and conditional update | Two-connection test and forced insert-failure rollback test |
| React SPA and Tailwind | `frontend/src` | Production build and browser smoke |
| Screenshots | `screenshots/` | Captured from running app via Playwright |
| AI co-authorship and history | Git trailers; `prompts/` pending | Commit trailer audit pending; full session export remains manual |

Coverage gaps: exact event-start instant, all individual search filters, full UI interaction tests, and complete end-to-end scenarios have not been independently verified. The browser test verifies core user and admin flows against isolated real services.
