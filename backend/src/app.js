import express from "express";
import cors from "cors";
import helmet from "helmet";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { rateLimit } from "express-rate-limit";

const eventSchema = z
  .object({
    code: z.string().trim().min(1),
    name: z.string().trim().min(1),
    venue: z.string().trim().min(1),
    category: z.string().trim().min(1),
    startsAt: z.string().datetime(),
    priceCents: z.number().int().nonnegative(),
    availableSeats: z.number().int().nonnegative(),
  })
  .strict();
const registerSchema = z
  .object({
    name: z.string().trim().min(1),
    email: z.string().email(),
    password: z.string().min(8),
  })
  .strict();
const loginSchema = z
  .object({ email: z.string().email(), password: z.string().min(1) })
  .strict();
const integerId = (value) =>
  Number.isSafeInteger(Number(value)) && Number(value) > 0
    ? Number(value)
    : null;
const error = (status, message) =>
  Object.assign(new Error(message), { status });
const validate = (schema, value) => {
  const result = schema.safeParse(value);
  if (!result.success)
    throw error(
      400,
      result.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; "),
    );
  return result.data;
};
const eventFields = (event) => ({
  id: event.id,
  code: event.code,
  name: event.name,
  venue: event.venue,
  category: event.category,
  startsAt: event.starts_at,
  priceCents: event.price_cents,
  availableSeats: event.available_seats,
});
const bookingFields = (booking) => ({
  id: booking.id,
  eventId: booking.event_id,
  tickets: booking.tickets,
  priceCents: booking.price_cents,
  totalPriceCents: booking.total_price_cents,
  bookedAt: booking.booked_at,
  status: booking.status,
  cancelledAt: booking.cancelled_at,
  event: booking.event_name
    ? {
        name: booking.event_name,
        startsAt: booking.starts_at,
        venue: booking.venue,
      }
    : undefined,
});

export function createApp(
  db,
  {
    jwtSecret = process.env.JWT_SECRET,
    corsOrigin = process.env.CORS_ORIGIN || "http://localhost:5173",
  } = {},
) {
  if (!jwtSecret || jwtSecret.length < 32)
    throw new Error("JWT_SECRET must be at least 32 characters");
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: "16kb" }));
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many authentication attempts. Try again later." },
  });
  const route = (fn) => (req, res, next) => {
    try {
      const result = fn(req, res, next);
      if (result?.catch) result.catch(next);
    } catch (e) {
      next(e);
    }
  };
  const auth = route((req, _res, next) => {
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    if (!token) throw error(401, "Authentication required");
    try {
      const payload = jwt.verify(token, jwtSecret);
      const user = db
        .prepare("SELECT id,name,email,role FROM users WHERE id=?")
        .get(Number(payload.sub));
      if (!user) throw error(401, "Invalid token");
      req.user = user;
      next();
    } catch (e) {
      throw e.status ? e : error(401, "Invalid or expired token");
    }
  });
  const admin = route((req, _res, next) => {
    if (req.user.role !== "admin") throw error(403, "Admin access required");
    next();
  });
  const getEvent = (id) => {
    const event = db
      .prepare("SELECT * FROM events WHERE id=?")
      .get(integerId(id));
    if (!event) throw error(404, "Event not found");
    return event;
  };
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.post(
    "/api/auth/register",
    authLimiter,
    route(async (req, res) => {
      const input = validate(registerSchema, req.body);
      const email = input.email.toLowerCase();
      const hash = await bcrypt.hash(input.password, 12);
      try {
        const row = db
          .prepare(
            "INSERT INTO users(name,email,password_hash) VALUES(?,?,?) RETURNING id,name,email,role",
          )
          .get(input.name, email, hash);
        res.status(201).json({
          user: row,
          token: jwt.sign({ sub: String(row.id) }, jwtSecret, {
            expiresIn: "8h",
          }),
        });
      } catch (e) {
        if (e.code === "ERR_SQLITE_ERROR" && e.message.includes("UNIQUE"))
          throw error(409, "Email already registered");
        throw e;
      }
    }),
  );
  app.post(
    "/api/auth/login",
    authLimiter,
    route(async (req, res) => {
      const input = validate(loginSchema, req.body);
      const user = db
        .prepare("SELECT * FROM users WHERE email=?")
        .get(input.email.toLowerCase());
      if (!user || !(await bcrypt.compare(input.password, user.password_hash)))
        throw error(401, "Invalid credentials");
      const { password_hash, ...safe } = user;
      res.json({
        user: safe,
        token: jwt.sign({ sub: String(user.id) }, jwtSecret, {
          expiresIn: "8h",
        }),
      });
    }),
  );
  app.get(
    "/api/events",
    auth,
    route((_req, res) =>
      res.json(
        db
          .prepare(
            "SELECT * FROM events WHERE starts_at > ? ORDER BY starts_at",
          )
          .all(new Date().toISOString())
          .map(eventFields),
      ),
    ),
  );
  app.get(
    "/api/events/search",
    auth,
    route((req, res) => {
      const { name, venue, category, from, to, minPrice, maxPrice } = req.query;
      let sql = "SELECT * FROM events WHERE starts_at > ?";
      const values = [new Date().toISOString()];
      for (const [field, value] of [
        ["name", name],
        ["venue", venue],
        ["category", category],
      ])
        if (value) {
          sql += ` AND instr(lower(${field}), ?) > 0`;
          values.push(String(value).toLowerCase());
        }
      if (from) {
        if (Number.isNaN(Date.parse(from)))
          throw error(400, "Invalid from date");
        sql += " AND starts_at >= ?";
        values.push(new Date(from).toISOString());
      }
      if (to) {
        if (Number.isNaN(Date.parse(to))) throw error(400, "Invalid to date");
        sql += " AND starts_at <= ?";
        values.push(new Date(to).toISOString());
      }
      if (from && to && Date.parse(from) > Date.parse(to))
        throw error(400, "Invalid date range");
      for (const [field, value, op] of [
        ["minPrice", minPrice, ">="],
        ["maxPrice", maxPrice, "<="],
      ])
        if (value !== undefined) {
          const n = Number(value);
          if (!Number.isSafeInteger(n) || n < 0)
            throw error(400, `Invalid ${field}`);
          sql += ` AND price_cents ${op} ?`;
          values.push(n);
        }
      if (
        minPrice !== undefined &&
        maxPrice !== undefined &&
        Number(minPrice) > Number(maxPrice)
      )
        throw error(400, "Invalid price range");
      res.json(
        db
          .prepare(`${sql} ORDER BY starts_at`)
          .all(...values)
          .map(eventFields),
      );
    }),
  );
  app.post(
    "/api/events",
    auth,
    admin,
    route((req, res) => {
      const e = validate(eventSchema, req.body);
      try {
        const row = db
          .prepare(
            "INSERT INTO events(code,name,venue,category,starts_at,price_cents,available_seats) VALUES(?,?,?,?,?,?,?) RETURNING *",
          )
          .get(
            e.code,
            e.name,
            e.venue,
            e.category,
            e.startsAt,
            e.priceCents,
            e.availableSeats,
          );
        res.status(201).json(eventFields(row));
      } catch (x) {
        if (x.message.includes("UNIQUE"))
          throw error(409, "Event code already exists");
        throw x;
      }
    }),
  );
  app.put(
    "/api/events/:id",
    auth,
    admin,
    route((req, res) => {
      const old = getEvent(req.params.id);
      const e = validate(eventSchema.omit({ availableSeats: true }), req.body);
      try {
        const row = db
          .prepare(
            "UPDATE events SET code=?,name=?,venue=?,category=?,starts_at=?,price_cents=? WHERE id=? RETURNING *",
          )
          .get(
            e.code,
            e.name,
            e.venue,
            e.category,
            e.startsAt,
            e.priceCents,
            old.id,
          );
        res.json(eventFields(row));
      } catch (x) {
        if (x.message.includes("UNIQUE"))
          throw error(409, "Event code already exists");
        throw x;
      }
    }),
  );
  app.delete(
    "/api/events/:id",
    auth,
    admin,
    route((req, res) => {
      const e = getEvent(req.params.id);
      if (
        db.prepare("SELECT 1 FROM bookings WHERE event_id=? LIMIT 1").get(e.id)
      )
        throw error(409, "Event has booking history");
      db.prepare("DELETE FROM events WHERE id=?").run(e.id);
      res.status(204).end();
    }),
  );
  app.post(
    "/api/events/:id/add-seats",
    auth,
    admin,
    route((req, res) => {
      const { seats } = validate(
        z.object({ seats: z.number().int().positive() }).strict(),
        req.body,
      );
      const row = db
        .prepare(
          "UPDATE events SET available_seats=available_seats+? WHERE id=? RETURNING *",
        )
        .get(seats, integerId(req.params.id));
      if (!row) throw error(404, "Event not found");
      res.json(eventFields(row));
    }),
  );
  app.post(
    "/api/events/:id/book",
    auth,
    route((req, res) => {
      const { tickets } = validate(
        z.object({ tickets: z.number().int().positive() }).strict(),
        req.body,
      );
      const id = integerId(req.params.id);
      if (!id) throw error(404, "Event not found");
      db.exec("BEGIN IMMEDIATE");
      try {
        const event = getEvent(id);
        if (event.starts_at <= new Date().toISOString())
          throw error(409, "Event has started");
        const changed = db
          .prepare(
            "UPDATE events SET available_seats=available_seats-? WHERE id=? AND available_seats>=? AND starts_at>?",
          )
          .run(tickets, id, tickets, new Date().toISOString());
        if (!changed.changes) throw error(409, "Not enough seats available");
        const booking = db
          .prepare(
            "INSERT INTO bookings(user_id,event_id,tickets,price_cents,total_price_cents,booked_at) VALUES(?,?,?,?,?,?) RETURNING *",
          )
          .get(
            req.user.id,
            id,
            tickets,
            event.price_cents,
            event.price_cents * tickets,
            new Date().toISOString(),
          );
        db.exec("COMMIT");
        res.status(201).json(bookingFields(booking));
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    }),
  );
  app.get(
    "/api/bookings/me",
    auth,
    route((req, res) =>
      res.json(
        db
          .prepare(
            "SELECT b.*,e.name AS event_name,e.starts_at,e.venue FROM bookings b JOIN events e ON e.id=b.event_id WHERE b.user_id=? ORDER BY b.booked_at DESC",
          )
          .all(req.user.id)
          .map(bookingFields),
      ),
    ),
  );
  app.post(
    "/api/bookings/:id/cancel",
    auth,
    route((req, res) => {
      const id = integerId(req.params.id);
      if (!id) throw error(404, "Booking not found");
      db.exec("BEGIN IMMEDIATE");
      try {
        const booking = db
          .prepare(
            "SELECT b.*,e.starts_at FROM bookings b JOIN events e ON e.id=b.event_id WHERE b.id=?",
          )
          .get(id);
        if (!booking) throw error(404, "Booking not found");
        if (booking.user_id !== req.user.id)
          throw error(403, "Not your booking");
        if (booking.status !== "confirmed")
          throw error(409, "Booking already cancelled");
        if (booking.starts_at <= new Date().toISOString())
          throw error(409, "Event has started");
        const updated = db
          .prepare(
            "UPDATE bookings SET status='cancelled',cancelled_at=? WHERE id=? AND status='confirmed' RETURNING *",
          )
          .get(new Date().toISOString(), id);
        db.prepare(
          "UPDATE events SET available_seats=available_seats+? WHERE id=?",
        ).run(booking.tickets, booking.event_id);
        db.exec("COMMIT");
        res.json(bookingFields(updated));
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    }),
  );
  app.use((err, _req, res, _next) => {
    if (err instanceof SyntaxError && "body" in err)
      return res.status(400).json({ error: "Invalid JSON" });
    if (err.status) return res.status(err.status).json({ error: err.message });
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  });
  return app;
}
