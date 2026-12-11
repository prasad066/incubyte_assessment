import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { createDatabase } from '../src/config/db.js';

const request = async (app, method, path, body, token) => {
  const server = app.listen(0);
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  } finally { server.close(); }
};

test('registration, booking, and cancellation preserve inventory', async () => {
  const db = createDatabase(':memory:');
  const app = createApp(db, { jwtSecret: 'test-secret-with-enough-length-123456' });
  const user = await request(app, 'POST', '/api/auth/register', { name: 'A', email: 'a@example.com', password: 'Password123!' });
  assert.equal(user.status, 201);
  const admin = await request(app, 'POST', '/api/auth/login', { email: 'admin@example.com', password: 'Password123!' });
  assert.equal(admin.status, 401);
  const event = db.prepare("INSERT INTO events (code,name,venue,category,starts_at,price_cents,available_seats) VALUES ('SHOW','Show','Hall','concert',?,1000,3) RETURNING id").get(new Date(Date.now()+86400000).toISOString());
  const first = await request(app, 'POST', `/api/events/${event.id}/book`, { tickets: 2 }, user.body.token);
  assert.equal(first.status, 201, JSON.stringify(first.body));
  assert.equal(first.body.totalPriceCents, 2000);
  const denied = await request(app, 'POST', `/api/events/${event.id}/book`, { tickets: 2 }, user.body.token);
  assert.equal(denied.status, 409);
  assert.equal(db.prepare('SELECT available_seats FROM events WHERE id=?').get(event.id).available_seats, 1);
  const cancelled = await request(app, 'POST', `/api/bookings/${first.body.id}/cancel`, {}, user.body.token);
  assert.equal(cancelled.status, 200);
  assert.equal(db.prepare('SELECT available_seats FROM events WHERE id=?').get(event.id).available_seats, 3);
  assert.equal((await request(app, 'POST', `/api/bookings/${first.body.id}/cancel`, {}, user.body.token)).status, 409);
  db.close();
});
