import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { createDatabase } from "../src/config/db.js";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import jwt from "jsonwebtoken";

const request = async (app, method, path, body, token) => {
  const server = app.listen(0);
  try {
    const response = await fetch(
      `http://127.0.0.1:${server.address().port}${path}`,
      {
        method,
        headers: {
          "content-type": "application/json",
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      },
    );
    return { status: response.status, body: await response.json() };
  } finally {
    server.close();
  }
};

test("registration, booking, and cancellation preserve inventory", async () => {
  const db = createDatabase(":memory:");
  const app = createApp(db, {
    jwtSecret: "test-secret-with-enough-length-123456",
  });
  const user = await request(app, "POST", "/api/auth/register", {
    name: "A",
    email: "a@example.com",
    password: "Password123!",
  });
  assert.equal(user.status, 201);
  const admin = await request(app, "POST", "/api/auth/login", {
    email: "admin@example.com",
    password: "Password123!",
  });
  assert.equal(admin.status, 401);
  const event = db
    .prepare(
      "INSERT INTO events (code,name,venue,category,starts_at,price_cents,available_seats) VALUES ('SHOW','Show','Hall','concert',?,1000,3) RETURNING id",
    )
    .get(new Date(Date.now() + 86400000).toISOString());
  const first = await request(
    app,
    "POST",
    `/api/events/${event.id}/book`,
    { tickets: 2 },
    user.body.token,
  );
  assert.equal(first.status, 201, JSON.stringify(first.body));
  assert.equal(first.body.totalPriceCents, 2000);
  const denied = await request(
    app,
    "POST",
    `/api/events/${event.id}/book`,
    { tickets: 2 },
    user.body.token,
  );
  assert.equal(denied.status, 409);
  assert.equal(
    db.prepare("SELECT available_seats FROM events WHERE id=?").get(event.id)
      .available_seats,
    1,
  );
  const cancelled = await request(
    app,
    "POST",
    `/api/bookings/${first.body.id}/cancel`,
    {},
    user.body.token,
  );
  assert.equal(cancelled.status, 200);
  assert.equal(
    db.prepare("SELECT available_seats FROM events WHERE id=?").get(event.id)
      .available_seats,
    3,
  );
  assert.equal(
    (
      await request(
        app,
        "POST",
        `/api/bookings/${first.body.id}/cancel`,
        {},
        user.body.token,
      )
    ).status,
    409,
  );
  db.close();
});

test("admin permissions, event code uniqueness, search, and booking history", async () => {
  const db = createDatabase(":memory:");
  const app = createApp(db, {
    jwtSecret: "test-secret-with-enough-length-123456",
  });
  const member = await request(app, "POST", "/api/auth/register", {
    name: "Member",
    email: "member@example.com",
    password: "Password123!",
  });
  assert.equal(
    (
      await request(
        app,
        "POST",
        "/api/events",
        { name: "Test" },
        member.body.token,
      )
    ).status,
    403,
  );
  db.prepare(
    "UPDATE users SET role='admin' WHERE email='member@example.com'",
  ).run();
  const admin = await request(app, "POST", "/api/auth/login", {
    email: "member@example.com",
    password: "Password123!",
  });
  const input = {
    code: "E1",
    name: "Jazz Night",
    venue: "West Hall",
    category: "concert",
    startsAt: new Date(Date.now() + 86400000).toISOString(),
    priceCents: 1200,
    availableSeats: 5,
  };
  const created = await request(
    app,
    "POST",
    "/api/events",
    input,
    admin.body.token,
  );
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const pastInput = {
    ...input,
    code: "PAST",
    startsAt: new Date(Date.now() - 86400000).toISOString(),
  };
  assert.equal(
    (await request(app, "POST", "/api/events", pastInput, admin.body.token))
      .status,
    400,
  );
  const { availableSeats: _seats, ...pastUpdate } = pastInput;
  assert.equal(
    (
      await request(
        app,
        "PUT",
        `/api/events/${created.body.id}`,
        pastUpdate,
        admin.body.token,
      )
    ).status,
    400,
  );
  assert.equal(
    (await request(app, "POST", "/api/events", input, admin.body.token)).status,
    409,
  );
  const dateRange = new URLSearchParams({
    from: new Date(Date.now() + 3600000).toISOString(),
    to: new Date(Date.now() + 2 * 86400000).toISOString(),
  });
  assert.equal(
    (
      await request(
        app,
        "GET",
        `/api/events/search?name=jazz&venue=west&category=concert&minPrice=1000&maxPrice=1500&${dateRange}`,
        undefined,
        member.body.token,
      )
    ).body.length,
    1,
  );
  assert.equal(
    (
      await request(
        app,
        "GET",
        "/api/events/search?minPrice=2000&maxPrice=1000",
        undefined,
        member.body.token,
      )
    ).status,
    400,
  );
  const booked = await request(
    app,
    "POST",
    `/api/events/${created.body.id}/book`,
    { tickets: 1 },
    member.body.token,
  );
  assert.equal(booked.status, 201);
  assert.equal(
    (
      await request(
        app,
        "DELETE",
        `/api/events/${created.body.id}`,
        undefined,
        admin.body.token,
      )
    ).status,
    409,
  );
  const updated = await request(
    app,
    "PUT",
    `/api/events/${created.body.id}`,
    { ...input, priceCents: 2500, availableSeats: undefined },
    admin.body.token,
  );
  assert.equal(updated.status, 200, JSON.stringify(updated.body));
  assert.equal(
    (
      await request(
        app,
        "GET",
        "/api/bookings/me",
        undefined,
        member.body.token,
      )
    ).body[0].totalPriceCents,
    1200,
  );
  assert.equal(
    (
      await request(
        app,
        "POST",
        `/api/events/${created.body.id}/add-seats`,
        { seats: 2 },
        admin.body.token,
      )
    ).body.availableSeats,
    6,
  );
  db.close();
});

test("invalid ticket quantities and expired events leave inventory intact", async () => {
  const db = createDatabase(":memory:");
  const app = createApp(db, {
    jwtSecret: "test-secret-with-enough-length-123456",
  });
  const user = await request(app, "POST", "/api/auth/register", {
    name: "Buyer",
    email: "buyer@example.com",
    password: "Password123!",
  });
  const future = db
    .prepare(
      "INSERT INTO events(code,name,venue,category,starts_at,price_cents,available_seats) VALUES('F','Future','Hall','concert',?,100,2) RETURNING id",
    )
    .get(new Date(Date.now() + 86400000).toISOString());
  const past = db
    .prepare(
      "INSERT INTO events(code,name,venue,category,starts_at,price_cents,available_seats) VALUES('P','Past','Hall','concert',?,100,2) RETURNING id",
    )
    .get(new Date(Date.now() - 86400000).toISOString());
  const expensive = db
    .prepare(
      "INSERT INTO events(code,name,venue,category,starts_at,price_cents,available_seats) VALUES('X','Expensive','Hall','concert',?,9007199254740991,2) RETURNING id",
    )
    .get(new Date(Date.now() + 86400000).toISOString());
  for (const tickets of [0, -1, 1.5, "2"])
    assert.equal(
      (
        await request(
          app,
          "POST",
          `/api/events/${future.id}/book`,
          { tickets },
          user.body.token,
        )
      ).status,
      400,
    );
  assert.equal(
    (
      await request(
        app,
        "POST",
        `/api/events/${past.id}/book`,
        { tickets: 1 },
        user.body.token,
      )
    ).status,
    409,
  );
  assert.equal(
    (
      await request(
        app,
        "POST",
        `/api/events/${expensive.id}/book`,
        { tickets: 2 },
        user.body.token,
      )
    ).status,
    400,
  );
  assert.equal(
    db.prepare("SELECT available_seats FROM events WHERE id=?").get(future.id)
      .available_seats,
    2,
  );
  assert.equal(
    db.prepare("SELECT available_seats FROM events WHERE id=?").get(past.id)
      .available_seats,
    2,
  );
  assert.equal(
    db
      .prepare("SELECT available_seats FROM events WHERE id=?")
      .get(expensive.id).available_seats,
    2,
  );
  db.close();
});

test("independent database connections cannot oversell or restore twice", async () => {
  const directory = mkdtempSync(join(tmpdir(), "eventora-"));
  const path = join(directory, "booking.sqlite");
  const firstDb = createDatabase(path);
  const secondDb = createDatabase(path);
  try {
    const firstApp = createApp(firstDb, {
      jwtSecret: "test-secret-with-enough-length-123456",
    });
    const secondApp = createApp(secondDb, {
      jwtSecret: "test-secret-with-enough-length-123456",
    });
    const user = await request(firstApp, "POST", "/api/auth/register", {
      name: "One",
      email: "one@example.com",
      password: "Password123!",
    });
    const event = firstDb
      .prepare(
        "INSERT INTO events(code,name,venue,category,starts_at,price_cents,available_seats) VALUES('ONE','One Seat','Hall','concert',?,100,1) RETURNING id",
      )
      .get(new Date(Date.now() + 86400000).toISOString());
    const attempts = await Promise.all([
      request(
        firstApp,
        "POST",
        `/api/events/${event.id}/book`,
        { tickets: 1 },
        user.body.token,
      ),
      request(
        secondApp,
        "POST",
        `/api/events/${event.id}/book`,
        { tickets: 1 },
        user.body.token,
      ),
    ]);
    assert.deepEqual(attempts.map((x) => x.status).sort(), [201, 409]);
    assert.equal(
      firstDb
        .prepare("SELECT available_seats FROM events WHERE id=?")
        .get(event.id).available_seats,
      0,
    );
    const id = attempts.find((x) => x.status === 201).body.id;
    const cancels = await Promise.all([
      request(
        firstApp,
        "POST",
        `/api/bookings/${id}/cancel`,
        {},
        user.body.token,
      ),
      request(
        secondApp,
        "POST",
        `/api/bookings/${id}/cancel`,
        {},
        user.body.token,
      ),
    ]);
    assert.deepEqual(cancels.map((x) => x.status).sort(), [200, 409]);
    assert.equal(
      firstDb
        .prepare("SELECT available_seats FROM events WHERE id=?")
        .get(event.id).available_seats,
      1,
    );
  } finally {
    firstDb.close();
    secondDb.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test("token failures and booking ownership are enforced", async () => {
  const db = createDatabase(":memory:");
  const app = createApp(db, {
    jwtSecret: "test-secret-with-enough-length-123456",
  });
  const owner = await request(app, "POST", "/api/auth/register", {
    name: "Owner",
    email: "owner@example.com",
    password: "Password123!",
  });
  const other = await request(app, "POST", "/api/auth/register", {
    name: "Other",
    email: "other@example.com",
    password: "Password123!",
  });
  const event = db
    .prepare(
      "INSERT INTO events(code,name,venue,category,starts_at,price_cents,available_seats) VALUES('OWN','Owner Test','Hall','concert',?,100,2) RETURNING id",
    )
    .get(new Date(Date.now() + 86400000).toISOString());
  assert.equal((await request(app, "GET", "/api/events")).status, 401);
  assert.equal(
    (await request(app, "GET", "/api/events", undefined, "invalid")).status,
    401,
  );
  const booking = await request(
    app,
    "POST",
    `/api/events/${event.id}/book`,
    { tickets: 1 },
    owner.body.token,
  );
  assert.equal(
    (
      await request(
        app,
        "POST",
        `/api/bookings/${booking.body.id}/cancel`,
        {},
        other.body.token,
      )
    ).status,
    403,
  );
  assert.equal(
    (await request(app, "GET", "/api/bookings/me", undefined, other.body.token))
      .body.length,
    0,
  );
  assert.equal(
    db.prepare("SELECT available_seats FROM events WHERE id=?").get(event.id)
      .available_seats,
    1,
  );
  db.close();
});

test("booking insertion failure rolls back seat deduction", async () => {
  const db = createDatabase(":memory:");
  const app = createApp(db, {
    jwtSecret: "test-secret-with-enough-length-123456",
  });
  const user = await request(app, "POST", "/api/auth/register", {
    name: "Buyer",
    email: "rollback@example.com",
    password: "Password123!",
  });
  const event = db
    .prepare(
      "INSERT INTO events(code,name,venue,category,starts_at,price_cents,available_seats) VALUES('ROLL','Rollback','Hall','concert',?,100,2) RETURNING id",
    )
    .get(new Date(Date.now() + 86400000).toISOString());
  db.exec(
    "CREATE TRIGGER fail_booking BEFORE INSERT ON bookings BEGIN SELECT RAISE(ABORT, 'forced failure'); END",
  );
  assert.equal(
    (
      await request(
        app,
        "POST",
        `/api/events/${event.id}/book`,
        { tickets: 1 },
        user.body.token,
      )
    ).status,
    500,
  );
  assert.equal(
    db.prepare("SELECT available_seats FROM events WHERE id=?").get(event.id)
      .available_seats,
    2,
  );
  assert.equal(
    db.prepare("SELECT COUNT(*) AS count FROM bookings").get().count,
    0,
  );
  db.close();
});

test("authentication attempts are rate limited", async () => {
  const db = createDatabase(":memory:");
  const app = createApp(db, {
    jwtSecret: "test-secret-with-enough-length-123456",
  });
  let response;
  for (let attempt = 0; attempt < 31; attempt++) {
    response = await request(app, "POST", "/api/auth/login", {
      email: "missing@example.com",
      password: "wrong-password",
    });
  }
  assert.equal(response.status, 429);
  db.close();
});

test("duplicate emails, expired tokens, and cancellation after event start", async () => {
  const secret = "test-secret-with-enough-length-123456";
  const db = createDatabase(":memory:");
  const app = createApp(db, { jwtSecret: secret });
  const owner = await request(app, "POST", "/api/auth/register", {
    name: "Owner",
    email: "Case@Example.com",
    password: "Password123!",
  });
  assert.equal(
    (
      await request(app, "POST", "/api/auth/register", {
        name: "Other",
        email: "case@example.com",
        password: "Password123!",
      })
    ).status,
    409,
  );
  const expired = jwt.sign({ sub: String(owner.body.user.id) }, secret, {
    expiresIn: -1,
  });
  assert.equal(
    (await request(app, "GET", "/api/events", undefined, expired)).status,
    401,
  );
  const event = db
    .prepare(
      "INSERT INTO events(code,name,venue,category,starts_at,price_cents,available_seats) VALUES('CLOCK','Clock','Hall','concert',?,100,2) RETURNING id",
    )
    .get(new Date(Date.now() + 86400000).toISOString());
  const booking = await request(
    app,
    "POST",
    `/api/events/${event.id}/book`,
    { tickets: 1 },
    owner.body.token,
  );
  assert.equal(booking.status, 201);
  db.prepare("UPDATE events SET starts_at=? WHERE id=?").run(
    new Date(Date.now() - 1000).toISOString(),
    event.id,
  );
  assert.equal(
    (
      await request(
        app,
        "POST",
        `/api/bookings/${booking.body.id}/cancel`,
        {},
        owner.body.token,
      )
    ).status,
    409,
  );
  assert.equal(
    db.prepare("SELECT available_seats FROM events WHERE id=?").get(event.id)
      .available_seats,
    1,
  );
  assert.equal(
    (
      await request(
        app,
        "POST",
        `/api/events/${event.id}/book`,
        { tickets: 1 },
        owner.body.token,
      )
    ).status,
    409,
  );
  db.close();
});
