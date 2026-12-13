import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Notice from "../components/Notice.jsx";
import Modal from "../components/Modal.jsx";
import { api, money, date } from "../lib/api.js";
export default function Bookings({ session }) {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [pendingCancellation, setPendingCancellation] = useState(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const load = async () => {
    setLoading(true);
    setError("");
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
    setCancelBusy(true);
    setCancelError("");
    try {
      await api(`/bookings/${booking.id}/cancel`, {
        token: session.token,
        method: "POST",
        body: {},
      });
      setNotice("Booking cancelled. Seats have been released.");
      setPendingCancellation(null);
      await load();
    } catch (x) {
      setCancelError(x.message);
    } finally {
      setCancelBusy(false);
    }
  };
  return (
    <main className="shell py-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow">Your experiences</div>
          <h1 className="page-title mt-1 text-3xl sm:text-4xl">My bookings</h1>
          <p className="mt-2 text-sm text-[#64746d]">
            All your plans, in one place.
          </p>
        </div>
        <Link to="/events" className="secondary">
          Explore events{" "}
          <span className="ml-2" aria-hidden="true">
            ↗
          </span>
        </Link>
      </div>
      <div className="mt-6">
        <Notice message={notice} onClose={() => setNotice("")} />
        {error && (
          <p role="alert" className="mb-5 text-red-700">
            {error}
          </p>
        )}
        {loading ? (
          <div
            className="card h-28 animate-pulse bg-[#edf1eb]"
            aria-label="Loading bookings"
          />
        ) : error ? null : items.length ? (
          items.map((b) => (
            <article
              key={b.id}
              className="card mb-3 flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5"
            >
              <div className="flex items-start gap-3">
                <div
                  className="hidden size-10 shrink-0 items-center justify-center rounded-xl bg-[#e8f2ec] text-xl text-[#176052] sm:flex"
                  aria-hidden="true"
                >
                  ✳
                </div>
                <div>
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-[.7rem] font-bold uppercase tracking-widest ${b.status === "confirmed" ? "bg-[#e8f4ec] text-[#176052]" : "bg-[#f1f1ee] text-[#68756e]"}`}
                  >
                    {b.status}
                  </span>
                  <h2 className="mt-2 text-lg font-bold tracking-tight">
                    {b.event.name}
                  </h2>
                  <p className="mt-1 text-sm text-[#64746d]">
                    {date(b.event.startsAt)} · {b.event.venue}
                  </p>
                </div>
              </div>
              <div className="w-full border-t border-[#e9eee8] pt-4 text-left sm:w-auto sm:border-0 sm:pt-0 sm:text-right">
                <p className="text-xs font-bold uppercase tracking-wider text-[#75887d]">
                  {b.tickets} {b.tickets === 1 ? "ticket" : "tickets"}
                </p>
                <p className="mt-1 text-lg font-extrabold text-[#174f45]">
                  {b.tickets} × {money(b.priceCents)} ={" "}
                  {money(b.totalPriceCents)}
                </p>
                {b.status === "confirmed" &&
                  new Date(b.event.startsAt) > new Date() && (
                    <button
                      className="secondary mt-2"
                      onClick={() => {
                        setCancelError("");
                        setPendingCancellation(b);
                      }}
                    >
                      Cancel booking
                    </button>
                  )}
              </div>
            </article>
          ))
        ) : (
          <div className="card px-5 py-10 text-center">
            <div
              className="mx-auto mb-3 flex size-12 items-center justify-center rounded-xl bg-[#e8f2ec] text-2xl text-[#176052]"
              aria-hidden="true"
            >
              ✳
            </div>
            <h2 className="page-title text-2xl">No bookings yet</h2>
            <Link
              className="mt-3 inline-block text-teal-800 underline"
              to="/events"
            >
              Explore events
            </Link>
          </div>
        )}
      </div>
      <Modal
        open={Boolean(pendingCancellation)}
        title="Cancel this booking?"
        onClose={() => !cancelBusy && setPendingCancellation(null)}
      >
        {pendingCancellation && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              cancel(pendingCancellation);
            }}
          >
            <p className="mt-3 text-sm leading-relaxed text-[#64746d]">
              {pendingCancellation.tickets}{" "}
              {pendingCancellation.tickets === 1 ? "ticket" : "tickets"} for{" "}
              <strong className="text-[#192a2a]">
                {pendingCancellation.event.name}
              </strong>{" "}
              will be cancelled. The seats will be released for other guests.
            </p>
            {cancelError && (
              <p role="alert" className="mt-3 text-sm text-red-700">
                {cancelError}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                className="secondary"
                disabled={cancelBusy}
                onClick={() => setPendingCancellation(null)}
              >
                Keep booking
              </button>
              <button className="primary" disabled={cancelBusy}>
                {cancelBusy ? "Cancelling…" : "Cancel booking"}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </main>
  );
}
