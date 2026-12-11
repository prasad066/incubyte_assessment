# Requirements traceability

| Official requirement | Implementation | Verification |
| --- | --- | --- |
| Persistent database | `backend/src/config/db.js` | SQLite file used in browser smoke and two-connection API test |
| Register, login, token auth | `backend/src/app.js` | Backend auth tests; browser registration/login |
| Event CRUD, admin access | `backend/src/app.js`, `frontend/src/App.jsx` | Backend permission/CRUD test; browser admin create/edit |
| Upcoming list and search filters | `backend/src/app.js`, `frontend/src/App.jsx` | Backend combined filter test; browser browse |
| Unique event code | SQLite unique constraint | Backend duplicate-code test |
| Positive integer tickets and available seats | Zod schema and conditional SQL update | Backend invalid quantity and insufficient-seat tests |
| Reject past events | Backend book route | Backend expired-event test |
| Persistent booking record and historical total | SQLite booking table | Backend booking/history test |
| Owner-only, once-only cancellation before start | Backend cancel route | Backend ownership, repeated cancellation, and browser cancel tests; start boundary still needs focused test |
| Add seats | Backend route, admin UI | Backend route test; browser admin flow |
| Concurrency and rollback | SQLite transaction and conditional update | Two-connection test and forced insert-failure rollback test |
| React SPA and Tailwind | `frontend/src` | Production build and browser smoke |
| Screenshots | `screenshots/` | Captured from running app via Playwright |
| AI co-authorship and history | Git trailers; `prompts/` pending | Commit trailer audit pending; full session export remains manual |

Coverage gaps: exact event-start boundary, all individual search filters, full UI interaction tests, and complete end-to-end scenarios have not been independently verified.
