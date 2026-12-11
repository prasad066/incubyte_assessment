import React, { useState } from "react";
import { Link, Navigate, Route, Routes } from "react-router-dom";
import Auth from "./pages/Auth.jsx";
import Events from "./pages/Events.jsx";
import Bookings from "./pages/Bookings.jsx";
import Admin from "./pages/Admin.jsx";
function loadSession() {
  try {
    return JSON.parse(localStorage.getItem("eventora.session") || "null");
  } catch {
    return null;
  }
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
