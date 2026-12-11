import { DatabaseSync } from "node:sqlite";

export function createDatabase(
  path = process.env.DATABASE_PATH || "eventora.sqlite",
) {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user','admin')));
    CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, venue TEXT NOT NULL, category TEXT NOT NULL, starts_at TEXT NOT NULL, price_cents INTEGER NOT NULL CHECK(price_cents >= 0), available_seats INTEGER NOT NULL CHECK(available_seats >= 0));
    CREATE TABLE IF NOT EXISTS bookings (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), event_id INTEGER NOT NULL REFERENCES events(id), tickets INTEGER NOT NULL CHECK(tickets > 0), price_cents INTEGER NOT NULL, total_price_cents INTEGER NOT NULL, booked_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed','cancelled')), cancelled_at TEXT);
    CREATE INDEX IF NOT EXISTS bookings_user_idx ON bookings(user_id);`);
  return db;
}
