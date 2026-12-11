import { z } from "zod";
import {
  createBooking,
  cancelBooking,
  getUserBookings,
} from "../services/booking.service.js";

const quantitySchema = z
  .object({ tickets: z.number().int().positive() })
  .strict();

export function registerBookingRoutes(
  app,
  { auth, route, db, getEvent, validate, integerId, error, bookingFields },
) {
  app.post(
    "/api/events/:id/book",
    auth,
    route((req, res) => {
      const { tickets } = validate(quantitySchema, req.body);
      const eventId = integerId(req.params.id);
      if (!eventId) throw error(404, "Event not found");
      const booking = createBooking(
        { db, getEvent, error },
        { eventId, userId: req.user.id, tickets },
      );
      res.status(201).json(bookingFields(booking));
    }),
  );

  app.get(
    "/api/bookings/me",
    auth,
    route((req, res) => {
      res.json(getUserBookings(db, req.user.id).map(bookingFields));
    }),
  );

  app.post(
    "/api/bookings/:id/cancel",
    auth,
    route((req, res) => {
      const bookingId = integerId(req.params.id);
      if (!bookingId) throw error(404, "Booking not found");
      const booking = cancelBooking(
        { db, error },
        { bookingId, userId: req.user.id },
      );
      res.json(bookingFields(booking));
    }),
  );
}
