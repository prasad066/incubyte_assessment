// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "./App.jsx";

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});
afterEach(() => cleanup());

test("guests are sent to the sign-in screen", async () => {
  render(
    <MemoryRouter initialEntries={["/bookings"]}>
      <App />
    </MemoryRouter>,
  );
  expect(await screen.findByRole("heading", { name: "Sign in" })).toBeTruthy();
});

test("an expired session returns the user to sign in", async () => {
  localStorage.setItem(
    "eventora.session",
    JSON.stringify({ token: "expired", user: { role: "user" } }),
  );
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: "Invalid or expired token" }),
    }),
  );
  render(
    <MemoryRouter initialEntries={["/events"]}>
      <App />
    </MemoryRouter>,
  );
  expect(await screen.findByRole("heading", { name: "Sign in" })).toBeTruthy();
  expect(localStorage.getItem("eventora.session")).toBeNull();
});

test("sold-out events cannot be booked", async () => {
  localStorage.setItem(
    "eventora.session",
    JSON.stringify({ token: "test", user: { role: "user" } }),
  );
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [
        {
          id: 1,
          code: "X",
          name: "Full House",
          venue: "Hall",
          category: "concert",
          startsAt: new Date(Date.now() + 86400000).toISOString(),
          priceCents: 100,
          availableSeats: 0,
        },
      ],
    }),
  );
  render(
    <MemoryRouter initialEntries={["/events"]}>
      <App />
    </MemoryRouter>,
  );
  await waitFor(() =>
    expect(screen.getByRole("heading", { name: "Full House" })).toBeTruthy(),
  );
  expect(screen.getByRole("button", { name: "Sold out" }).disabled).toBe(true);
});

test("ticket quantity changes the booking total preview", async () => {
  localStorage.setItem(
    "eventora.session",
    JSON.stringify({ token: "test", user: { role: "user" } }),
  );
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [
        {
          id: 2,
          code: "SEATS",
          name: "Two Seats",
          venue: "Hall",
          category: "concert",
          startsAt: new Date(Date.now() + 86400000).toISOString(),
          priceCents: 2500,
          availableSeats: 3,
        },
      ],
    }),
  );
  render(
    <MemoryRouter initialEntries={["/events"]}>
      <App />
    </MemoryRouter>,
  );
  await screen.findByRole("heading", { name: "Two Seats" });
  fireEvent.change(screen.getByLabelText("Tickets for Two Seats"), {
    target: { value: "2" },
  });
  expect(screen.getByRole("button", { name: /Book.*₹50\.00/ }).disabled).toBe(
    false,
  );
});
