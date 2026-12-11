import React, { useEffect, useState } from "react";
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
      className="card mt-8 grid gap-3 p-5 md:grid-cols-4"
    >
      <label className="text-sm font-semibold">
        Event name
        <input
          className="field mt-1"
          placeholder="Search events"
          value={filters.name}
          onChange={(e) => setFilters({ ...filters, name: e.target.value })}
        />
      </label>
      <label className="text-sm font-semibold">
        Venue
        <input
          className="field mt-1"
          placeholder="Any venue"
          value={filters.venue}
          onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
        />
      </label>
      <label className="text-sm font-semibold">
        Category
        <input
          className="field mt-1"
          placeholder="Any category"
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
        />
      </label>
      <label className="text-sm font-semibold">
        From
        <input
          className="field mt-1"
          type="datetime-local"
          value={filters.from}
          onChange={(e) => setFilters({ ...filters, from: e.target.value })}
        />
      </label>
      <label className="text-sm font-semibold">
        To
        <input
          className="field mt-1"
          type="datetime-local"
          value={filters.to}
          onChange={(e) => setFilters({ ...filters, to: e.target.value })}
        />
      </label>
      <label className="text-sm font-semibold">
        Min price (paise)
        <input
          className="field mt-1"
          type="number"
          min="0"
          value={filters.minPrice}
          onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
        />
      </label>
      <label className="text-sm font-semibold">
        Max price (paise)
        <input
          className="field mt-1"
          type="number"
          min="0"
          value={filters.maxPrice}
          onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
        />
      </label>
      <div className="flex items-end gap-2">
        <button className="primary flex-1">Search</button>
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
    <article className="card flex flex-col overflow-hidden">
      <div className="h-32 bg-gradient-to-br from-[#124b46] via-[#31736b] to-[#d18b61] p-5 text-white">
        <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-widest">
          {event.category}
        </span>
        <div className="mt-6 text-sm font-medium">{date(event.startsAt)}</div>
      </div>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="text-2xl font-bold">{event.name}</h3>
        <p className="mt-2 text-slate-600">{event.venue}</p>
        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5">
          <div>
            <div className="text-xs text-slate-500">FROM</div>
            <div className="text-xl font-bold text-teal-900">
              {money(event.priceCents)}
            </div>
          </div>
          <div className="text-right text-sm text-slate-600">
            {soldOut ? "Sold out" : `${event.availableSeats} seats left`}
          </div>
        </div>
        <div className="mt-5 flex gap-2">
          <label className="sr-only" htmlFor={`tickets-${event.id}`}>
            Tickets for {event.name}
          </label>
          <input
            id={`tickets-${event.id}`}
            className="field w-20"
            type="number"
            min="1"
            max={event.availableSeats}
            value={tickets}
            onChange={(e) => setTickets(e.target.value)}
            disabled={soldOut || started}
          />
          <button
            className="primary flex-1"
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
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(emptyFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const load = async (f) => {
    setLoading(true);
    setError("");
    try {
      const entries = Object.entries(f ?? filters)
        .filter(([, v]) => v)
        .map(([key, value]) => [
          key,
          ["from", "to"].includes(key) ? new Date(value).toISOString() : value,
        ]);
      const params = new URLSearchParams(entries);
      setEvents(
        await api(params.size ? `/events/search?${params}` : "/events", {
          token: session.token,
        }),
      );
    } catch (x) {
      setError(x.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load({});
  }, []);
  return (
    <main className="shell py-10">
      <div className="eyebrow">Explore what is next</div>
      <h1 className="mt-2 text-4xl font-black md:text-5xl">
        Find your next moment.
      </h1>
      <p className="mt-3 text-slate-600">
        Discover events and reserve your spot in a few clicks.
      </p>
      <Filters filters={filters} setFilters={setFilters} onSearch={load} />
      <div className="mt-8">
        <Notice message={notice} onClose={() => setNotice("")} />
        {error && (
          <div role="alert" className="card p-6 text-red-700">
            {error}{" "}
            <button className="ml-3 underline" onClick={() => load()}>
              Try again
            </button>
          </div>
        )}
        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card h-96 animate-pulse bg-slate-100" />
            ))}
          </div>
        ) : events.length ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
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
