import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Notice from "../components/Notice.jsx";
import { api, money, date } from "../lib/api.js";
export default function Bookings({ session }) {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const load = async () => {
    try {
      setItems(await api("/bookings/me", { token: session.token }));
    } catch (x) {
      setError(x.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, []);
  const cancel = async (booking) => {
    if (
      !window.confirm(
        `Cancel ${booking.tickets} ticket(s) for ${booking.event.name}?`,
      )
    )
      return;
    try {
      await api(`/bookings/${booking.id}/cancel`, {
        token: session.token,
        method: "POST",
        body: {},
      });
      setNotice("Booking cancelled. Seats have been released.");
      load();
    } catch (x) {
      setError(x.message);
    }
  };
  return (
    <main className="shell py-10">
      <div className="eyebrow">Your experiences</div>
      <h1 className="mt-2 text-4xl font-black">My bookings</h1>
      <div className="mt-8">
        <Notice message={notice} onClose={() => setNotice("")} />
        {error && (
          <p role="alert" className="mb-5 text-red-700">
            {error}
          </p>
        )}
        {loading ? (
          <p>Loading bookings…</p>
        ) : items.length ? (
          items.map((b) => (
            <article
              key={b.id}
              className="card mb-4 flex flex-wrap items-center justify-between gap-4 p-6"
            >
              <div>
                <span
                  className={`text-xs font-bold uppercase tracking-widest ${b.status === "confirmed" ? "text-teal-700" : "text-slate-500"}`}
                >
                  {b.status}
                </span>
                <h2 className="mt-1 text-xl font-bold">{b.event.name}</h2>
                <p className="text-slate-600">
                  {date(b.event.startsAt)} · {b.event.venue}
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold">
                  {b.tickets} × {money(b.priceCents)} ={" "}
                  {money(b.totalPriceCents)}
                </p>
                {b.status === "confirmed" &&
                  new Date(b.event.startsAt) > new Date() && (
                    <button
                      className="secondary mt-3"
                      onClick={() => cancel(b)}
                    >
                      Cancel booking
                    </button>
                  )}
              </div>
            </article>
          ))
        ) : (
          <div className="card p-12 text-center">
            <h2 className="text-2xl font-bold">No bookings yet</h2>
            <Link
              className="mt-3 inline-block text-teal-800 underline"
              to="/events"
            >
              Explore events
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
