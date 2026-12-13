import React, { useEffect, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes } from "react-router-dom";
import Auth from "./pages/Auth.jsx";
import Events from "./pages/Events.jsx";
import Bookings from "./pages/Bookings.jsx";
import Admin from "./pages/Admin.jsx";
function loadSession() {
  try {
    const value = JSON.parse(
      localStorage.getItem("eventora.session") || "null",
    );
    return typeof value?.token === "string" && value?.user?.role ? value : null;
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
  useEffect(() => {
    const expireSession = () => {
      localStorage.removeItem("eventora.session");
      setSession(null);
    };
    window.addEventListener("eventora:session-expired", expireSession);
    return () =>
      window.removeEventListener("eventora:session-expired", expireSession);
  }, []);
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-[#e6eae2] bg-white/95">
        <nav
          className="shell flex min-h-15 flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2"
          aria-label="Main navigation"
        >
          <Link
            to="/events"
            className="flex items-center gap-2 text-xl font-black tracking-tight text-[#124b46]"
          >
            <span
              className="flex size-8 items-center justify-center rounded-lg bg-[#145649] text-base text-white"
              aria-hidden="true"
            >
              ✳
            </span>
            <span>
              eventora<span className="text-[#c8704b]">.</span>
            </span>
          </Link>
          <div className="flex flex-wrap items-center gap-1 sm:gap-2">
            <NavLink
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
              to="/events"
            >
              Explore
            </NavLink>
            {session && (
              <NavLink
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active" : ""}`
                }
                to="/bookings"
              >
                My bookings
              </NavLink>
            )}
            {session?.user.role === "admin" && (
              <NavLink
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active" : ""}`
                }
                to="/admin"
              >
                Admin
              </NavLink>
            )}
            {session ? (
              <button className="secondary ml-1" onClick={logout}>
                Sign out
              </button>
            ) : (
              <Link className="primary ml-1" to="/login">
                Sign in
              </Link>
            )}
          </div>
        </nav>
      </header>
      <div className="flex-1">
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
              session ? (
                <Bookings session={session} />
              ) : (
                <Navigate to="/login" />
              )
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
      </div>
      <footer className="mt-10 border-t border-[#e1e6df] bg-white py-5 text-xs text-[#64746d]">
        <div className="shell flex flex-wrap items-center justify-between gap-3">
          <span>
            © {new Date().getFullYear()} Eventora · Make room for moments.
          </span>
          <span>Discover. Reserve. Be there.</span>
        </div>
      </footer>
    </div>
  );
}
