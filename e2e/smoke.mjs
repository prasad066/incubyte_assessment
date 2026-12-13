import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { chromium } from "playwright";

const windowsChrome =
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const executablePath =
  process.env.CHROME_PATH ||
  (process.platform === "win32" && existsSync(windowsChrome)
    ? windowsChrome
    : undefined);
const browser = await chromium.launch({
  headless: true,
  ...(executablePath ? { executablePath } : {}),
});
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
});
const origin = process.env.E2E_ORIGIN || "http://localhost:5173";
const browserErrors = [];
page.on("pageerror", (error) => browserErrors.push(error.message));
page.on("console", (message) => {
  if (
    message.type() === "error" &&
    !message.text().startsWith("Failed to load resource:")
  )
    browserErrors.push(message.text());
});
page.on("response", (response) => {
  if (response.status() < 400) return;
  if (
    response.status() === 401 &&
    new URL(response.url()).pathname === "/api/auth/login"
  )
    return;
  browserErrors.push(`${response.status()} ${response.url()}`);
});
try {
  const buyerPassword = randomBytes(18).toString("base64url");
  const buyerEmail = `browser-${Date.now()}@example.test`;
  await page.goto(`${origin}/register`);
  await page.getByLabel("Name").fill("Browser Tester");
  await page.getByLabel("Email").fill(buyerEmail);
  await page.getByLabel("Password").fill(buyerPassword);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByRole("heading", { name: "Find your next moment." }).waitFor();
  await page.goto(`${origin}/admin`);
  await page.waitForURL("**/events");
  assert.equal(new URL(page.url()).pathname, "/events");
  await page.getByLabel("Event name").fill("Midnight");
  await page.getByRole("button", { name: "Search" }).click();
  await page.waitForFunction(
    () => document.querySelectorAll("article").length === 1,
  );
  assert.equal(await page.getByRole("article").count(), 1);
  await page.getByRole("button", { name: "Reset" }).click();
  await page.waitForFunction(
    () => document.querySelectorAll("article").length >= 3,
  );
  await page.screenshot({ path: "screenshots/events.png", fullPage: true });
  const card = page
    .getByRole("article")
    .filter({ hasText: "The Midnight Sessions" });
  await card.getByLabel("Tickets for The Midnight Sessions").fill("2");
  await card.getByRole("button", { name: /Book/ }).click();
  await page.getByText("Booked 2 tickets for The Midnight Sessions.").waitFor();
  await card.getByText("118 seats left").waitFor();
  await page.getByRole("link", { name: "My bookings" }).click();
  await page.getByRole("heading", { name: "The Midnight Sessions" }).waitFor();
  await page.screenshot({ path: "screenshots/bookings.png", fullPage: true });
  await page.getByRole("button", { name: "Cancel booking" }).click();
  await page
    .getByRole("dialog", { name: "Cancel this booking?" })
    .getByRole("button", { name: "Keep booking" })
    .click();
  await page.getByText("confirmed", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Cancel booking" }).click();
  await page
    .getByRole("dialog", { name: "Cancel this booking?" })
    .getByRole("button", { name: "Cancel booking" })
    .click();
  await page
    .getByText("Booking cancelled. Seats have been released.")
    .waitFor();
  await page.getByRole("link", { name: "Explore", exact: true }).click();
  await card.getByText("120 seats left").waitFor();
  await page.getByRole("button", { name: "Sign out" }).click();
  assert.equal(new URL(page.url()).pathname, "/login");
  await page.getByLabel("Email").fill(buyerEmail);
  await page.getByLabel("Password").fill("incorrect-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByText("Invalid credentials").waitFor();
  await page.getByLabel("Password").fill(buyerPassword);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("heading", { name: "Find your next moment." }).waitFor();
  await page.getByRole("link", { name: "My bookings" }).click();
  await page.getByRole("heading", { name: "The Midnight Sessions" }).waitFor();
  await page.getByText("cancelled", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Sign out" }).click();
  if (process.env.E2E_ADMIN_EMAIL && process.env.E2E_ADMIN_PASSWORD) {
    await page.getByLabel("Email").fill(process.env.E2E_ADMIN_EMAIL);
    await page.getByLabel("Password").fill(process.env.E2E_ADMIN_PASSWORD);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.getByRole("link", { name: "Admin" }).click();
    await page.getByRole("heading", { name: "Admin studio" }).waitFor();
    const code = `BROWSER-${Date.now()}`;
    await page.getByLabel("Code").fill(code);
    await page.getByLabel("Name").fill("Browser Created Event");
    await page.getByLabel("Venue").fill("Browser Hall");
    await page
      .getByLabel("Start date and time")
      .fill(new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 16));
    await page.getByLabel("Ticket price (₹)").fill("25");
    await page.getByLabel("Available seats").fill("2");
    await page.getByRole("button", { name: "Create event" }).click();
    await page.getByText("Event created.").waitFor();
    const created = page.getByRole("article").filter({ hasText: code });
    await created.getByRole("button", { name: "Edit" }).click();
    await page.getByLabel("Name").fill("Browser Updated Event");
    await page.getByRole("button", { name: "Save changes" }).click();
    await page.getByText("Event updated.").waitFor();
    await created.getByRole("button", { name: "Add seats" }).click();
    await page.keyboard.press("Escape");
    await created.getByRole("button", { name: "Add seats" }).click();
    await page
      .getByRole("dialog", { name: "Add seats" })
      .getByLabel("Seats to add")
      .fill("3");
    await page
      .getByRole("dialog", { name: "Add seats" })
      .getByRole("button", { name: "Add seats" })
      .click();
    await page.getByText("Seats added.").waitFor();
    await created.getByText("5 seats").waitFor();
    await created.getByRole("button", { name: "Delete" }).click();
    await page
      .getByRole("dialog", { name: "Delete event?" })
      .getByRole("button", { name: "Delete event" })
      .click();
    await page.getByText("Event deleted.").waitFor();
    assert.equal(await created.count(), 0);
    await page.getByRole("button", { name: "Dismiss message" }).click();
    await page.screenshot({ path: "screenshots/admin.png", fullPage: true });
    const soldOutName = `Sold Out Browser Event ${Date.now()}`;
    await page.getByLabel("Code").fill(`SOLD-${Date.now()}`);
    await page.getByLabel("Name").fill(soldOutName);
    await page.getByLabel("Venue").fill("Browser Hall");
    await page
      .getByLabel("Start date and time")
      .fill(new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 16));
    await page.getByLabel("Ticket price (₹)").fill("10");
    await page.getByLabel("Available seats").fill("0");
    await page.getByRole("button", { name: "Create event" }).click();
    await page.getByRole("link", { name: "Explore", exact: true }).click();
    const soldOut = page.getByRole("article").filter({ hasText: soldOutName });
    await soldOut.getByRole("heading", { name: soldOutName }).waitFor();
    assert.equal(
      await soldOut.getByRole("button", { name: "Sold out" }).isDisabled(),
      true,
    );
    await page.getByRole("link", { name: "Admin" }).click();
    await page
      .getByRole("article")
      .filter({ hasText: soldOutName })
      .getByRole("button", { name: "Delete" })
      .click();
    await page
      .getByRole("dialog", { name: "Delete event?" })
      .getByRole("button", { name: "Delete event" })
      .click();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${origin}/events`);
    await page
      .getByRole("heading", { name: "Find your next moment." })
      .waitFor();
    await page.screenshot({
      path: "screenshots/mobile-events.png",
      fullPage: true,
    });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      true,
    );
    await page.setViewportSize({ width: 320, height: 640 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      true,
    );
  }
  assert.deepEqual(browserErrors, []);
  console.log(
    "Browser smoke passed: search, inventory, booking, cancellation, login, admin CRUD, sold-out controls, and console check.",
  );
} finally {
  await browser.close();
}
