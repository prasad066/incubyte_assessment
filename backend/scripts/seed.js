import "../src/config/load-env.js";
import { createDatabase } from "../src/config/db.js";
const db = createDatabase();
const samples = [
  [
    "LIVE-001",
    "The Midnight Sessions",
    "Riverfront Hall",
    "concert",
    7,
    149900,
    120,
  ],
  [
    "CONF-002",
    "Design Futures Forum",
    "Civic Centre",
    "conference",
    14,
    249900,
    80,
  ],
  ["SPORT-003", "City Derby", "North Stadium", "sports", 21, 99900, 200],
];
for (const [code, name, venue, category, days, price, seats] of samples) {
  const startsAt = new Date(Date.now() + days * 86400000).toISOString();
  db.prepare(
    "INSERT OR IGNORE INTO events(code,name,venue,category,starts_at,price_cents,available_seats) VALUES(?,?,?,?,?,?,?)",
  ).run(code, name, venue, category, startsAt, price, seats);
}
console.log("Demo events seeded without replacing existing records.");
db.close();
