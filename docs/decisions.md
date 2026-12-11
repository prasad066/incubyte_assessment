# Engineering decisions

1. **SQLite instead of MongoDB:** The official assignment allows SQLite. Docker and MongoDB are unavailable locally. SQLite provides file persistence, unique constraints, and database transactions, and enables real concurrency tests using two connections. A production multi-host deployment would need a shared transactional database.
2. **Integer paise:** Monetary values are stored as integers to avoid floating-point rounding for ticket totals.
3. **No generic seat editing:** Admin event updates exclude inventory. Only booking, cancellation, and add-seats alter seat counts.
4. **Preserve booking history:** Deletion is rejected once an event has any booking record, including cancelled bookings.
5. **JWT role lookup:** The token identifies a user; current role is loaded from the database on each request. A demoted admin loses access without waiting for token expiry.
6. **Original screenshots:** Playwright captures the running React app against the real API and SQLite, with no mock data in the browser test.
