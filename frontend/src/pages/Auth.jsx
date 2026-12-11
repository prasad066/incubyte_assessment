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
