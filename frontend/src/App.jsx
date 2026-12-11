import React, { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";

const base = import.meta.env.VITE_API_URL || "";
const money = (cents) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
    cents / 100,
  );
const date = (value) =>
  new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
const localDateInput = (value) => {
  const instant = new Date(value);
  return new Date(instant.getTime() - instant.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
};
async function api(path, { token, method = "GET", body } = {}) {
  const response = await fetch(`${base}/api${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}
function loadSession() {
  try {
    return JSON.parse(localStorage.getItem("eventora.session") || "null");
  } catch {
    return null;
  }
}
function Notice({ message, onClose }) {
  return (
    message && (
      <div
        role="alert"
        className="mb-5 flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-teal-900"
      >
        <span>{message}</span>
        <button aria-label="Dismiss message" onClick={onClose}>
          ×
        </button>
      </div>
    )
  );
}
function Auth({ mode, onLogin }) {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await api(`/auth/${mode}`, {
        method: "POST",
        body:
          mode === "register"
            ? form
            : { email: form.email, password: form.password },
      });
      onLogin(result);
      navigate("/events");
    } catch (x) {
      setError(x.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="shell grid min-h-[80vh] items-center gap-12 py-12 md:grid-cols-2">
      <div>
        <div className="eyebrow">Your next great experience</div>
        <h1 className="mt-4 text-5xl font-black tracking-tight md:text-6xl">
          Be there when it <span className="text-[#b65a37]">happens.</span>
        </h1>
        <p className="mt-6 max-w-md text-lg text-slate-600">
          Find unforgettable events, reserve your place, and keep every booking
          in one simple space.
        </p>
        <div className="mt-9 h-48 rounded-3xl bg-[#124b46] p-8 text-white">
          <div className="text-sm uppercase tracking-[.2em] text-teal-200">
            Eventora
          </div>
          <div className="mt-5 text-3xl font-semibold">
            Good moments start here.
          </div>
        </div>
      </div>
      <form
        onSubmit={submit}
        className="card mx-auto w-full max-w-md space-y-5 p-8"
      >
        <div className="eyebrow">Welcome to Eventora</div>
        <h2 className="text-3xl font-bold">
          {mode === "register" ? "Create an account" : "Sign in"}
        </h2>
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">
            {error}
          </p>
        )}
        {mode === "register" && (
          <label className="block font-medium">
            Name
            <input
              className="field mt-2"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
        )}
        <label className="block font-medium">
          Email
          <input
            className="field mt-2"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </label>
        <label className="block font-medium">
          Password
          <input
            className="field mt-2"
            type="password"
            minLength={mode === "register" ? 8 : 1}
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </label>
        <button className="primary w-full" disabled={busy}>
          {busy
            ? "Please wait…"
            : mode === "register"
              ? "Create account"
              : "Sign in"}
        </button>
        <p className="text-center text-sm text-slate-600">
          {mode === "register" ? "Already registered?" : "New here?"}{" "}
          <Link
            className="font-bold text-teal-800 underline"
            to={mode === "register" ? "/login" : "/register"}
          >
            {mode === "register" ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </form>
    </main>
  );
}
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
function Events({ session }) {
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
function Bookings({ session }) {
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
const emptyEvent = {
  code: "",
  name: "",
  venue: "",
  category: "concert",
  startsAt: "",
  priceCents: 0,
  availableSeats: 0,
};
function Admin({ session }) {
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(emptyEvent);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const load = async () => {
    try {
      setEvents(await api("/events", { token: session.token }));
    } catch (x) {
      setError(x.message);
    }
  };
  useEffect(() => {
    load();
  }, []);
  const save = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const body = {
        ...form,
        priceCents: Number(form.priceCents),
        availableSeats: Number(form.availableSeats),
        startsAt: new Date(form.startsAt).toISOString(),
      };
      if (editing) delete body.availableSeats;
      await api(editing ? `/events/${editing}` : "/events", {
        token: session.token,
        method: editing ? "PUT" : "POST",
        body,
      });
      setMessage(editing ? "Event updated." : "Event created.");
      setEditing(null);
      setForm(emptyEvent);
      load();
    } catch (x) {
      setError(x.message);
    }
  };
  const remove = async (event) => {
    if (!window.confirm(`Delete ${event.name}?`)) return;
    try {
      await api(`/events/${event.id}`, {
        token: session.token,
        method: "DELETE",
      });
      setMessage("Event deleted.");
      load();
    } catch (x) {
      setError(x.message);
    }
  };
  const addSeats = async (event) => {
    const value = window.prompt(`Seats to add to ${event.name}`);
    if (value === null) return;
    try {
      await api(`/events/${event.id}/add-seats`, {
        token: session.token,
        method: "POST",
        body: { seats: Number(value) },
      });
      setMessage("Seats added.");
      load();
    } catch (x) {
      setError(x.message);
    }
  };
  return (
    <main className="shell py-10">
      <div className="eyebrow">Event management</div>
      <h1 className="mt-2 text-4xl font-black">Admin studio</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[400px_1fr]">
        <form onSubmit={save} className="card h-fit space-y-4 p-6">
          <h2 className="text-2xl font-bold">
            {editing ? "Edit event" : "Create event"}
          </h2>
          {error && (
            <p role="alert" className="text-red-700">
              {error}
            </p>
          )}
          {["code", "name", "venue", "category"].map((key) => (
            <label key={key} className="block capitalize">
              {key}
              <input
                className="field mt-1"
                required
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            </label>
          ))}
          <label className="block">
            Start date and time
            <input
              className="field mt-1"
              type="datetime-local"
              required
              value={form.startsAt}
              onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
            />
          </label>
          <label className="block">
            Ticket price in paise
            <input
              className="field mt-1"
              type="number"
              min="0"
              step="1"
              required
              value={form.priceCents}
              onChange={(e) => setForm({ ...form, priceCents: e.target.value })}
            />
          </label>
          {!editing && (
            <label className="block">
              Available seats
              <input
                className="field mt-1"
                type="number"
                min="0"
                step="1"
                required
                value={form.availableSeats}
                onChange={(e) =>
                  setForm({ ...form, availableSeats: e.target.value })
                }
              />
            </label>
          )}
          <button className="primary w-full">
            {editing ? "Save changes" : "Create event"}
          </button>
          {editing && (
            <button
              type="button"
              className="secondary w-full"
              onClick={() => {
                setEditing(null);
                setForm(emptyEvent);
              }}
            >
              Cancel edit
            </button>
          )}
        </form>
        <section>
          <Notice message={message} onClose={() => setMessage("")} />
          <h2 className="mb-4 text-2xl font-bold">Upcoming events</h2>
          {events.length ? (
            events.map((event) => (
              <article
                key={event.id}
                className="card mb-3 flex flex-wrap items-center justify-between gap-3 p-5"
              >
                <div>
                  <h3 className="font-bold">
                    {event.name}{" "}
                    <span className="text-xs text-slate-500">
                      #{event.code}
                    </span>
                  </h3>
                  <p className="text-sm text-slate-600">
                    {date(event.startsAt)} · {event.availableSeats} seats ·{" "}
                    {money(event.priceCents)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    className="secondary"
                    onClick={() => {
                      setEditing(event.id);
                      setForm({
                        code: event.code,
                        name: event.name,
                        venue: event.venue,
                        category: event.category,
                        startsAt: localDateInput(event.startsAt),
                        priceCents: event.priceCents,
                        availableSeats: event.availableSeats,
                      });
                    }}
                  >
                    Edit
                  </button>
                  <button className="secondary" onClick={() => addSeats(event)}>
                    Add seats
                  </button>
                  <button
                    className="secondary text-red-700"
                    onClick={() => remove(event)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))
          ) : (
            <p className="card p-8 text-slate-600">
              No upcoming events. Create your first event.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
export default function App() {
  const [session, setSession] = useState(loadSession);
  const onLogin = (value) => {
    localStorage.setItem("eventora.session", JSON.stringify(value));
    setSession(value);
  };
  const logout = () => {
    localStorage.removeItem("eventora.session");
    setSession(null);
  };
  return (
    <div className="min-h-screen">
      <header className="border-b border-[#dfe5df] bg-white">
        <nav className="shell flex min-h-20 items-center justify-between gap-4">
          <Link
            to="/events"
            className="text-2xl font-black tracking-tight text-[#124b46]"
          >
            eventora<span className="text-[#c8704b]">.</span>
          </Link>
          <div className="flex flex-wrap items-center gap-5 text-sm font-semibold">
            <Link to="/events">Explore</Link>
            {session && <Link to="/bookings">My bookings</Link>}
            {session?.user.role === "admin" && <Link to="/admin">Admin</Link>}
            {session ? (
              <button className="secondary" onClick={logout}>
                Sign out
              </button>
            ) : (
              <Link className="primary" to="/login">
                Sign in
              </Link>
            )}
          </div>
        </nav>
      </header>
      <Routes>
        <Route
          path="/login"
          element={
            session ? (
              <Navigate to="/events" />
            ) : (
              <Auth mode="login" onLogin={onLogin} />
            )
          }
        />
        <Route
          path="/register"
          element={
            session ? (
              <Navigate to="/events" />
            ) : (
              <Auth mode="register" onLogin={onLogin} />
            )
          }
        />
        <Route
          path="/events"
          element={
            session ? <Events session={session} /> : <Navigate to="/login" />
          }
        />
        <Route
          path="/bookings"
          element={
            session ? <Bookings session={session} /> : <Navigate to="/login" />
          }
        />
        <Route
          path="/admin"
          element={
            session?.user.role === "admin" ? (
              <Admin session={session} />
            ) : (
              <Navigate to="/events" />
            )
          }
        />
        <Route path="*" element={<Navigate to="/events" />} />
      </Routes>
      <footer className="shell mt-12 border-t border-slate-200 py-8 text-sm text-slate-500">
        © Eventora · Make room for moments.
      </footer>
    </div>
  );
}
