function transaction(db, operation) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = operation();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function createBooking(
  { db, getEvent, error },
  { eventId, userId, tickets },
) {
  return transaction(db, () => {
    const event = getEvent(eventId);
    const now = new Date().toISOString();
    if (event.starts_at <= now) throw error(409, "Event has started");
    if (!Number.isSafeInteger(event.price_cents * tickets))
      throw error(400, "Booking total is too large");
    const changed = db
      .prepare(
        "UPDATE events SET available_seats=available_seats-? WHERE id=? AND available_seats>=? AND starts_at>?",
      )
      .run(tickets, eventId, tickets, now);
    if (!changed.changes) throw error(409, "Not enough seats available");
    return db
      .prepare(
        "INSERT INTO bookings(user_id,event_id,tickets,price_cents,total_price_cents,booked_at) VALUES(?,?,?,?,?,?) RETURNING *",
      )
      .get(
        userId,
        eventId,
        tickets,
        event.price_cents,
        event.price_cents * tickets,
        now,
      );
  });
}

export function getUserBookings(db, userId) {
  return db
    .prepare(
      "SELECT b.*,e.name AS event_name,e.starts_at,e.venue FROM bookings b JOIN events e ON e.id=b.event_id WHERE b.user_id=? ORDER BY b.booked_at DESC",
    )
    .all(userId);
}

export function cancelBooking({ db, error }, { bookingId, userId }) {
  return transaction(db, () => {
    const booking = db
      .prepare(
        "SELECT b.*,e.starts_at FROM bookings b JOIN events e ON e.id=b.event_id WHERE b.id=?",
      )
      .get(bookingId);
    if (!booking) throw error(404, "Booking not found");
    if (booking.user_id !== userId) throw error(403, "Not your booking");
    if (booking.status !== "confirmed")
      throw error(409, "Booking already cancelled");
    const now = new Date().toISOString();
    if (booking.starts_at <= now) throw error(409, "Event has started");
    const updated = db
      .prepare(
        "UPDATE bookings SET status='cancelled',cancelled_at=? WHERE id=? AND status='confirmed' RETURNING *",
      )
      .get(now, bookingId);
    db.prepare(
      "UPDATE events SET available_seats=available_seats+? WHERE id=?",
    ).run(booking.tickets, booking.event_id);
    return updated;
  });
}
