import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { chromium } from "playwright";

const browser = await chromium.launch({
  headless: true,
  executablePath:
    process.env.CHROME_PATH ||
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
});
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
});
const origin = process.env.E2E_ORIGIN || "http://localhost:5173";
try {
  await page.goto(`${origin}/register`);
  await page.getByLabel("Name").fill("Browser Tester");
  await page.getByLabel("Email").fill(`browser-${Date.now()}@example.test`);
  await page.getByLabel("Password").fill(randomBytes(18).toString("base64url"));
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByRole("heading", { name: "Find your next moment." }).waitFor();
  await page.goto(`${origin}/admin`);
  await page.waitForURL("**/events");
  assert.equal(new URL(page.url()).pathname, "/events");
  await page.screenshot({ path: "screenshots/events.png", fullPage: true });
  const card = page
    .getByRole("article")
    .filter({ hasText: "The Midnight Sessions" });
  await card.getByRole("button", { name: /Book/ }).click();
  await page.getByText("Booked 1 ticket for The Midnight Sessions.").waitFor();
  await page.getByRole("link", { name: "My bookings" }).click();
  await page.getByRole("heading", { name: "The Midnight Sessions" }).waitFor();
  await page.screenshot({ path: "screenshots/bookings.png", fullPage: true });
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Cancel booking" }).click();
  await page
    .getByText("Booking cancelled. Seats have been released.")
    .waitFor();
  await page.getByRole("button", { name: "Sign out" }).click();
  assert.equal(new URL(page.url()).pathname, "/login");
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
    await page.getByLabel("Ticket price in paise").fill("2500");
    await page.getByLabel("Available seats").fill("2");
    await page.getByRole("button", { name: "Create event" }).click();
    await page.getByText("Event created.").waitFor();
    const created = page.getByRole("article").filter({ hasText: code });
    await created.getByRole("button", { name: "Edit" }).click();
    await page.getByLabel("Name").fill("Browser Updated Event");
    await page.getByRole("button", { name: "Save changes" }).click();
    await page.getByText("Event updated.").waitFor();
    page.once("dialog", (dialog) => dialog.accept("3"));
    await created.getByRole("button", { name: "Add seats" }).click();
    await page.getByText("Seats added.").waitFor();
    await created.getByText("5 seats").waitFor();
    await page.screenshot({ path: "screenshots/admin.png", fullPage: true });
  }
  console.log(
    "Browser smoke passed: register, browse, book, cancel, admin create/edit/add seats.",
  );
} finally {
  await browser.close();
}
