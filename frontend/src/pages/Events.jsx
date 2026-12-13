import React, { useEffect, useRef, useState } from "react";
import Notice from "../components/Notice.jsx";
import { api, money, date } from "../lib/api.js";
const emptyFilters = {
  name: "",
  venue: "",
  category: "",
  from: "",
  to: "",
  minPrice: "",
  maxPrice: "",
};
function Filters({ filters, setFilters, onSearch }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSearch();
      }}
      className="card mt-4 p-3.5 sm:p-4"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <label className="flex-1 text-xs font-semibold">
          Event name
          <input
            className="field mt-1.5"
            placeholder="Search by event name"
            value={filters.name}
            onChange={(e) => setFilters({ ...filters, name: e.target.value })}
          />
        </label>
        <button className="primary sm:min-w-24">Search</button>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            setFilters(emptyFilters);
            onSearch({});
          }}
        >
          Reset
        </button>
      </div>
      <details className="mt-3 border-t border-[#e9eee8] pt-3">
        <summary className="cursor-pointer text-xs font-bold text-[#145649]">
          More filters <span className="ml-1 text-[#82948a]">⌄</span>
        </summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-sm font-semibold">
            Venue
            <input
              className="field mt-2"
              placeholder="Any venue"
              value={filters.venue}
              onChange={(e) =>
                setFilters({ ...filters, venue: e.target.value })
              }
            />
          </label>
          <label className="text-sm font-semibold">
            Category
            <input
              className="field mt-2"
              placeholder="Music, sports, more"
              value={filters.category}
              onChange={(e) =>
                setFilters({ ...filters, category: e.target.value })
              }
            />
          </label>
          <label className="text-sm font-semibold">
            From
            <input
              className="field mt-2"
              type="datetime-local"
              value={filters.from}
              onChange={(e) => setFilters({ ...filters, from: e.target.value })}
            />
          </label>
          <label className="text-sm font-semibold">
            To
            <input
              className="field mt-2"
              type="datetime-local"
              value={filters.to}
              onChange={(e) => setFilters({ ...filters, to: e.target.value })}
            />
          </label>
          <label className="text-sm font-semibold">
            Min price (₹)
            <input
              className="field mt-2"
              type="number"
              min="0"
              step="0.01"
              value={filters.minPrice}
              onChange={(e) =>
                setFilters({ ...filters, minPrice: e.target.value })
              }
            />
          </label>
          <label className="text-sm font-semibold">
            Max price (₹)
            <input
              className="field mt-2"
              type="number"
              min="0"
              step="0.01"
              value={filters.maxPrice}
              onChange={(e) =>
                setFilters({ ...filters, maxPrice: e.target.value })
              }
            />
          </label>
        </div>
      </details>
    </form>
  );
}
function EventCard({ event, token, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const soldOut = event.availableSeats === 0;
  const started = new Date(event.startsAt) <= new Date();
  const book = async () => {
    setBusy(true);
    setError("");
    try {
      await api(`/events/${event.id}/book`, {
        token,
        method: "POST",
        body: { tickets: Number(tickets) },
      });
      onBooked(
        `Booked ${tickets} ticket${tickets > 1 ? "s" : ""} for ${event.name}.`,
      );
    } catch (x) {
      setError(x.message);
      onBooked(null);
    } finally {
      setBusy(false);
    }
  };
  return (
    <article className="card event-card flex flex-col overflow-hidden">
      <div
        className="event-art flex flex-col justify-between p-4"
        data-category={event.category.toLowerCase()}
      >
        <span className="pill self-start">{event.category}</span>
        <div className="relative text-xs font-semibold tracking-wide">
          {date(event.startsAt)}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="min-h-12 text-lg font-bold leading-tight tracking-tight">
          {event.name}
        </h3>
        <p className="mt-0.5 text-xs text-[#64746d]">{event.venue}</p>
        <div className="divider mt-4 flex items-center justify-between pt-3">
          <div>
            <div className="text-[.7rem] font-bold uppercase tracking-widest text-[#778a7e]">
              Per ticket
            </div>
            <div className="mt-0.5 text-lg font-extrabold text-[#174f45]">
              {money(event.priceCents)}
            </div>
          </div>
          <div className="text-right text-xs font-semibold text-[#66796e]">
            {soldOut ? "Sold out" : `${event.availableSeats} seats left`}
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <label className="sr-only" htmlFor={`tickets-${event.id}`}>
            Tickets for {event.name}
          </label>
          <input
            id={`tickets-${event.id}`}
            className="field !w-16 text-center"
            type="number"
            min="1"
            max={event.availableSeats}
            value={tickets}
            onChange={(e) => setTickets(e.target.value)}
            disabled={soldOut || started}
          />
          <button
            className="primary min-w-0 flex-1"
            disabled={
              soldOut ||
              started ||
              busy ||
              !Number.isInteger(Number(tickets)) ||
              Number(tickets) < 1 ||
              Number(tickets) > event.availableSeats
            }
            onClick={book}
          >
            {soldOut
              ? "Sold out"
              : started
                ? "Started"
                : busy
                  ? "Booking…"
                  : `Book · ${money(event.priceCents * Number(tickets || 0))}`}
          </button>
        </div>
        {error && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {error}
          </p>
        )}
      </div>
    </article>
  );
}
export default function Events({ session }) {
  const latestRequest = useRef(0);
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(emptyFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const load = async (f) => {
    const requestId = ++latestRequest.current;
    setLoading(true);
    setError("");
    try {
      const entries = Object.entries(f ?? filters)
        .filter(([, v]) => v)
        .map(([key, value]) => [
          key,
          ["from", "to"].includes(key)
            ? new Date(value).toISOString()
            : ["minPrice", "maxPrice"].includes(key)
              ? String(Math.round(Number(value) * 100))
              : value,
        ]);
      const params = new URLSearchParams(entries);
      const results = await api(
        params.size ? `/events/search?${params}` : "/events",
        { token: session.token },
      );
      if (requestId === latestRequest.current) setEvents(results);
    } catch (x) {
      if (requestId === latestRequest.current) {
        setEvents([]);
        setError(x.message);
      }
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  };
  useEffect(() => {
    load({});
  }, []);
  return (
    <main className="shell py-5 sm:py-7">
      <section className="hero px-6 py-8 sm:px-9 sm:py-10">
        <div className="relative max-w-2xl">
          <div className="text-[.66rem] font-extrabold uppercase tracking-[.18em] text-[#e6b48e]">
            Experiences worth showing up for
          </div>
          <h1 className="page-title mt-3 text-3xl sm:text-4xl lg:text-[2.7rem]">
            Find your next moment.
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-[#dce9e1]">
            Discover memorable events, choose your seats, and be part of
            something special.
          </p>
        </div>
      </section>
      <Filters filters={filters} setFilters={setFilters} onSearch={load} />
      <div className="mt-7">
        <Notice message={notice} onClose={() => setNotice("")} />
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="eyebrow">The lineup</div>
            <h2 className="page-title mt-1 text-2xl">Upcoming events</h2>
          </div>
          {!loading && !error && (
            <p className="text-sm font-semibold text-[#64746d]">
              {events.length} {events.length === 1 ? "event" : "events"} found
            </p>
          )}
        </div>
        {error && (
          <div role="alert" className="card p-6 text-red-700">
            {error}{" "}
            <button className="ml-3 underline" onClick={() => load()}>
              Try again
            </button>
          </div>
        )}
        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card h-80 animate-pulse bg-slate-100" />
            ))}
          </div>
        ) : events.length ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                token={session.token}
                onBooked={(message) => {
                  setNotice(message);
                  load();
                }}
              />
            ))}
          </div>
        ) : (
          !error && (
            <div className="card p-14 text-center">
              <h2 className="text-2xl font-bold">No events found</h2>
              <p className="mt-2 text-slate-600">
                Try another search or check back soon.
              </p>
            </div>
          )
        )}
      </div>
    </main>
  );
}
