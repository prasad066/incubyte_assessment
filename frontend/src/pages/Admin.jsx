import React, { useEffect, useState } from "react";
import Notice from "../components/Notice.jsx";
import { api, money, date, localDateInput } from "../lib/api.js";
const emptyEvent = {
  code: "",
  name: "",
  venue: "",
  category: "concert",
  startsAt: "",
  priceCents: 0,
  availableSeats: 0,
};
export default function Admin({ session }) {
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
