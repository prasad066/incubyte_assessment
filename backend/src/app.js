import { registerAuthRoutes } from "./routes/auth.routes.js";
import { registerEventRoutes } from "./routes/event.routes.js";
import { registerBookingRoutes } from "./routes/booking.routes.js";
import express from "express";
import cors from "cors";
import helmet from "helmet";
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
  registerAuthRoutes(app, {
    route,
    validate,
    registerSchema,
    loginSchema,
    db,
    jwtSecret,
    authLimiter,
    error,
  });
  registerEventRoutes(app, {
    auth,
    admin,
    route,
    db,
    getEvent,
    validate,
    eventSchema,
    eventFields,
    error,
    integerId,
  });
  registerBookingRoutes(app, {
    auth,
    route,
    db,
    getEvent,
    validate,
    integerId,
    error,
    bookingFields,
  });
  app.use((err, _req, res, _next) => {
    if (err instanceof SyntaxError && "body" in err)
      return res.status(400).json({ error: "Invalid JSON" });
    if (err.status) return res.status(err.status).json({ error: err.message });
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  });
  return app;
}
