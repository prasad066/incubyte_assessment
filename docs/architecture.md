# Architecture

The API uses Express and a persistent SQLite file. `backend/src/config/db.js` owns schema creation and constraints. `backend/src/app.js` creates the app and implements authentication, event, and booking routes. `backend/src/index.js` starts the server. This keeps server startup separate from app creation for tests, though the route implementation currently remains concentrated in one module and should be split into focused routers and services before a larger production release.

Users have normalized unique emails and bcrypt hashes. Events have unique codes, UTC start times, integer paise prices, and nonnegative inventory. Bookings retain user and event references, quantity, unit price, total, status, and timestamps. Foreign keys prevent deleting booked events. Booking and cancellation use `BEGIN IMMEDIATE` to acquire the database write lock before checking state, then commit the complete change or roll it back. The booking inventory update also includes a conditional `available_seats >= tickets` predicate.

The React SPA sends authenticated requests through a shared API helper. React Router guards user and admin pages. The API rechecks all permissions; UI guards are for navigation and user experience only. Vite proxies local API calls. A production frontend can use `VITE_API_URL`.
