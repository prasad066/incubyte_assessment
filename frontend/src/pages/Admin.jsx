import React, { useEffect, useRef, useState } from "react";
import Notice from "../components/Notice.jsx";
import Modal from "../components/Modal.jsx";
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
  const formRef = useRef(null);
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(emptyEvent);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [listError, setListError] = useState("");
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState(null);
  const [seatsToAdd, setSeatsToAdd] = useState(1);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const load = async () => {
    setLoading(true);
    setListError("");
    try {
      setEvents(await api("/events", { token: session.token }));
    } catch (x) {
      setListError(x.message);
    } finally {
      setLoading(false);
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
  const openAction = (kind, event) => {
    setAction({ kind, event });
    setSeatsToAdd(1);
    setActionError("");
  };
  const confirmAction = async (e) => {
    e.preventDefault();
    if (!action) return;
    setActionBusy(true);
    setActionError("");
    try {
      await api(
        action.kind === "delete"
          ? `/events/${action.event.id}`
          : `/events/${action.event.id}/add-seats`,
        {
          token: session.token,
          method: action.kind === "delete" ? "DELETE" : "POST",
          ...(action.kind === "seats"
            ? { body: { seats: Number(seatsToAdd) } }
            : {}),
        },
      );
      setMessage(action.kind === "delete" ? "Event deleted." : "Seats added.");
      setAction(null);
      await load();
    } catch (x) {
      setActionError(x.message);
    } finally {
      setActionBusy(false);
    }
  };
  return (
    <main className="shell py-7">
      <div className="eyebrow">Event management</div>
      <h1 className="page-title mt-1 text-3xl sm:text-4xl">Admin studio</h1>
      <p className="mt-2 text-sm text-[#64746d]">
        Create experiences and keep your event details up to date.
      </p>
      <div className="mt-6 grid gap-5 lg:grid-cols-[340px_1fr]">
        <form
          ref={formRef}
          onSubmit={save}
          className="card h-fit space-y-3 p-4 sm:p-5"
        >
          <div className="eyebrow">Event details</div>
          <h2 className="page-title text-2xl">
            {editing ? "Edit event" : "Create event"}
          </h2>
          {error && (
            <p role="alert" className="text-red-700">
              {error}
            </p>
          )}
          {["code", "name", "venue", "category"].map((key) => (
            <label key={key} className="block text-sm font-semibold capitalize">
              {key}
              <input
                className="field mt-1"
                required
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            </label>
          ))}
          <label className="block text-sm font-semibold">
            Start date and time
            <input
              className="field mt-1"
              type="datetime-local"
              required
              value={form.startsAt}
              onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
            />
          </label>
          <label className="block text-sm font-semibold">
            Ticket price (₹)
            <input
              className="field mt-1"
              type="number"
              min="0"
              step="0.01"
              required
              value={form.priceCents === "" ? "" : form.priceCents / 100}
              onChange={(e) =>
                setForm({
                  ...form,
                  priceCents:
                    e.target.value === ""
                      ? ""
                      : Math.round(Number(e.target.value) * 100),
                })
              }
            />
          </label>
          {!editing && (
            <label className="block text-sm font-semibold">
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
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="page-title text-2xl">Upcoming events</h2>
            <span className="text-sm font-semibold text-[#64746d]">
              {events.length} total
            </span>
          </div>
          {listError && (
            <div role="alert" className="card mb-3 p-4 text-sm text-red-700">
              {listError}{" "}
              <button className="ml-2 font-bold underline" onClick={load}>
                Try again
              </button>
            </div>
          )}
          {loading ? (
            <div
              className="card h-28 animate-pulse bg-[#edf1eb]"
              aria-label="Loading events"
            />
          ) : listError ? null : events.length ? (
            events.map((event) => (
              <article
                key={event.id}
                className="card mb-2 flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div>
                  <h3 className="text-base font-bold tracking-tight">
                    {event.name}{" "}
                    <span className="text-xs text-slate-500">
                      #{event.code}
                    </span>
                  </h3>
                  <p className="mt-1 text-sm text-[#64746d]">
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
                      formRef.current?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      });
                    }}
                  >
                    Edit
                  </button>
                  <button
                    className="secondary"
                    onClick={() => openAction("seats", event)}
                  >
                    Add seats
                  </button>
                  <button
                    className="secondary text-red-700"
                    onClick={() => openAction("delete", event)}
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
      <Modal
        open={Boolean(action)}
        title={action?.kind === "delete" ? "Delete event?" : "Add seats"}
        onClose={() => !actionBusy && setAction(null)}
      >
        {action && (
          <form onSubmit={confirmAction}>
            <p className="mt-3 text-sm leading-relaxed text-[#64746d]">
              {action.kind === "delete"
                ? `Delete ${action.event.name}? This cannot be undone. Events with booking history cannot be deleted.`
                : `Increase available seats for ${action.event.name}.`}
            </p>
            {action.kind === "seats" && (
              <label className="mt-4 block text-sm font-semibold">
                Seats to add
                <input
                  className="field mt-2"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={seatsToAdd}
                  onChange={(event) => setSeatsToAdd(event.target.value)}
                />
              </label>
            )}
            {actionError && (
              <p role="alert" className="mt-3 text-sm text-red-700">
                {actionError}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                className="secondary"
                disabled={actionBusy}
                onClick={() => setAction(null)}
              >
                Keep event
              </button>
              <button className="primary" disabled={actionBusy}>
                {actionBusy
                  ? "Working…"
                  : action.kind === "delete"
                    ? "Delete event"
                    : "Add seats"}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </main>
  );
}
