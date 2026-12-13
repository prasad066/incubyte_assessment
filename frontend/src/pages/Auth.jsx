import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api.js";
export default function Auth({ mode, onLogin }) {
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
    <main className="shell grid items-center gap-5 py-6 lg:grid-cols-[1.05fr_.95fr] lg:gap-7 lg:py-8">
      <div className="hero flex min-h-[260px] flex-col justify-between p-6 sm:min-h-[420px] sm:p-9">
        <div className="relative">
          <div className="text-[.66rem] font-extrabold uppercase tracking-[.18em] text-[#e6b48e]">
            Your next great experience
          </div>
          <h1 className="page-title mt-4 max-w-lg text-4xl sm:text-5xl">
            Be there when it <span className="text-[#efbb89]">happens.</span>
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#dce9e1]">
            Find unforgettable events, reserve your place, and keep every
            booking in one simple space.
          </p>
        </div>
        <div className="relative mt-8 flex items-center gap-2 text-xs font-semibold text-[#e7f0e9]">
          <span className="size-2 rounded-full bg-[#edb47d]" /> Good moments
          start here.
        </div>
      </div>
      <form
        onSubmit={submit}
        className="card mx-auto w-full max-w-sm space-y-3.5 p-6 sm:p-7"
      >
        <div className="eyebrow">Welcome to Eventora</div>
        <h2 className="page-title text-3xl">
          {mode === "register" ? "Create an account" : "Sign in"}
        </h2>
        <p className="-mt-2 text-sm text-[#64746d]">
          {mode === "register"
            ? "A few details and you are ready to explore."
            : "Welcome back. Your next event is waiting."}
        </p>
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">
            {error}
          </p>
        )}
        {mode === "register" && (
          <label className="block text-sm font-semibold">
            Name
            <input
              className="field mt-2"
              autoComplete="name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
        )}
        <label className="block text-sm font-semibold">
          Email
          <input
            className="field mt-2"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </label>
        <label className="block text-sm font-semibold">
          Password
          <input
            className="field mt-2"
            type="password"
            autoComplete={
              mode === "register" ? "new-password" : "current-password"
            }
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
