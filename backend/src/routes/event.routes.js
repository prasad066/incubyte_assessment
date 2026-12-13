import { z } from "zod";

export function registerEventRoutes(
  app,
  {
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
  },
) {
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
      if (e.startsAt <= new Date().toISOString())
        throw error(400, "Start date must be in the future");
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
      if (e.startsAt <= new Date().toISOString())
        throw error(400, "Start date must be in the future");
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
}
