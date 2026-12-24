
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { openDatabase } from '../src/db/connection.js';
import { SQLiteRepository } from '../src/repositories/sqlite.js';
import { createEventService } from '../src/services/eventService.js';
import { createBookingService } from '../src/services/bookingService.js';
import { createAuthService } from '../src/services/authService.js';
import { createApiRouter } from '../src/routes/apiRoutes.js';
import { registerAuthRoutes } from '../src/routes/auth.js';
import { createApp } from '../src/http/app.js';
import { signToken } from '../src/lib/token.js';

const TOKEN_SECRET = 'test-secret-that-is-at-least-32-characters-long';

test('Build 7 authentication and authorization integration', async (t) => {
  // Create a temporary folder and database for this test.
  const temporaryDirectory = await mkdtemp(
    path.join(tmpdir(), 'ticketing-build7-')
  );

  const databasePath = path.join(
    temporaryDirectory,
    'test.sqlite'
  );

  const db = openDatabase(databasePath);
  const repository = new SQLiteRepository(db);

  // Initialize the application services.
  const eventService = createEventService(repository);
  const bookingService = createBookingService(repository);
  const authService = createAuthService(repository, {
    tokenSecret: TOKEN_SECRET,
  });

  // Register the API routes.
  const router = createApiRouter(
    eventService,
    bookingService,
    TOKEN_SECRET
  );

  registerAuthRoutes(router, authService, TOKEN_SECRET);

  // Start the HTTP application on an available port.
  const app = createApp({ router });

  await new Promise((resolve) => app.listen(0, resolve));

  const address = app.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  // Helper for sending HTTP requests.
  async function request(route, options = {}) {
    const response = await fetch(`${baseUrl}${route}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    return {
      status: response.status,
      body: await response.json(),
    };
  }

  // Helper for authenticated requests.
  function authenticated(token) {
    return {
      Authorization: `Bearer ${token}`,
    };
  }

  t.after(async () => {
    await new Promise((resolve, reject) => {
      app.close((error) => error ? reject(error) : resolve());
    });

    db.close();

    await rm(temporaryDirectory, {
      recursive: true,
      force: true,
    });
  });

  // --------------------------------------------------
  // 1. SIGNUP
  // --------------------------------------------------

  await t.test('attendee can sign up and receive a token', async () => {
    const result = await request('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({
        email: 'attendee1@example.com',
        password: 'password123',
      }),
    });

    assert.equal(result.status, 201);
    assert.equal(result.body.user.role, 'attendee');
    assert.ok(result.body.token);
    assert.equal('passwordHash' in result.body.user, false);
    assert.equal('password_hash' in result.body.user, false);
  });

  await t.test('organizer can sign up', async () => {
    const result = await request('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({
        email: 'organizer1@example.com',
        password: 'password123',
        role: 'organizer',
      }),
    });

    assert.equal(result.status, 201);
    assert.equal(result.body.user.role, 'organizer');
    assert.ok(result.body.token);
  });

  await t.test('duplicate email is rejected', async () => {
    const result = await request('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({
        email: 'attendee1@example.com',
        password: 'password123',
      }),
    });

    assert.equal(result.status, 409);
    assert.equal(result.body.error.code, 'EMAIL_TAKEN');
  });

  await t.test('public signup cannot create staff accounts', async () => {
    const result = await request('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({
        email: 'staff@example.com',
        password: 'password123',
        role: 'staff',
      }),
    });

    assert.equal(result.status, 400);
    assert.equal(result.body.error.code, 'VALIDATION');
  });

  // --------------------------------------------------
  // 2. LOGIN
  // --------------------------------------------------

  await t.test('registered attendee can log in', async () => {
    const result = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'attendee1@example.com',
        password: 'password123',
      }),
    });

    assert.equal(result.status, 200);
    assert.equal(result.body.user.role, 'attendee');
    assert.ok(result.body.token);
  });

  await t.test('incorrect password returns INVALID_CREDENTIALS', async () => {
    const result = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'attendee1@example.com',
        password: 'wrongpassword',
      }),
    });

    assert.equal(result.status, 401);
    assert.equal(
      result.body.error.code,
      'INVALID_CREDENTIALS'
    );
  });

  await t.test('unknown email returns the same login error', async () => {
    const result = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'unknown@example.com',
        password: 'password123',
      }),
    });

    assert.equal(result.status, 401);
    assert.equal(
      result.body.error.code,
      'INVALID_CREDENTIALS'
    );
    assert.equal(
      result.body.error.message,
      'Email or password is incorrect'
    );
  });

  // --------------------------------------------------
  // 3. TOKEN AUTHENTICATION
  // --------------------------------------------------

  await t.test('protected route rejects a missing token', async () => {
    const result = await request('/api/auth/me');

    assert.equal(result.status, 401);
    assert.equal(result.body.error.code, 'UNAUTHENTICATED');
  });

  await t.test('protected route rejects an invalid token', async () => {
    const result = await request('/api/auth/me', {
      headers: authenticated('invalid-token'),
    });

    assert.equal(result.status, 401);
    assert.equal(result.body.error.code, 'UNAUTHENTICATED');
  });

  await t.test('protected route rejects a modified token', async () => {
  const validToken = signToken(
    { id: 'test-user', role: 'attendee' },
    TOKEN_SECRET
  );

  const [header, payload, signature] = validToken.split('.');

  // Change the first character of the signature.
  const modifiedSignature =
    `${signature.startsWith('A') ? 'B' : 'A'}${signature.slice(1)}`;

  const modifiedToken =
    `${header}.${payload}.${modifiedSignature}`;

  const result = await request('/api/auth/me', {
    headers: authenticated(modifiedToken),
  });

  assert.equal(result.status, 401);
  assert.equal(result.body.error.code, 'UNAUTHENTICATED');
});

await t.test('protected route rejects an expired token', async () => {
  const expiredToken = signToken(
    { id: 'test-user', role: 'attendee' },
    TOKEN_SECRET,
    1
  );

  // Wait until the one-second token has expired.
  await new Promise((resolve) => setTimeout(resolve, 1200));

  const result = await request('/api/auth/me', {
    headers: authenticated(expiredToken),
  });

  assert.equal(result.status, 401);
  assert.equal(result.body.error.code, 'UNAUTHENTICATED');
});



  // --------------------------------------------------
  // 4. ORGANIZER ROLE AND EVENT OWNERSHIP
  // --------------------------------------------------

  const attendeeSignup = await request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: 'attendee1@example.com',
      password: 'password123',
    }),
  });

  const organizerSignup = await request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: 'organizer1@example.com',
      password: 'password123',
    }),
  });

  const attendeeToken = attendeeSignup.body.token;
  const organizerToken = organizerSignup.body.token;

  let eventId;
  let tierId;

  await t.test('attendee cannot create an event', async () => {
    const result = await request('/api/events', {
      method: 'POST',
      headers: authenticated(attendeeToken),
      body: JSON.stringify({
        title: 'Test Event',
        city: 'Lagos',
        startsAt: '2027-06-15T17:00:00Z',
      }),
    });

    assert.equal(result.status, 403);
    assert.equal(result.body.error.code, 'FORBIDDEN');
  });

  await t.test('organizer can create an event', async () => {
    const result = await request('/api/events', {
      method: 'POST',
      headers: authenticated(organizerToken),
      body: JSON.stringify({
        title: 'Build 7 Test Event',
        city: 'Lagos',
        venue: 'Test Venue',
        startsAt: '2027-06-15T17:00:00Z',
      }),
    });

    assert.equal(result.status, 201);
    assert.ok(result.body.event.id);

    eventId = result.body.event.id;
  });

  await t.test('organizer can add a ticket tier', async () => {
    const result = await request(`/api/events/${eventId}/tiers`, {
      method: 'POST',
      headers: authenticated(organizerToken),
      body: JSON.stringify({
        name: 'General Admission',
        priceCents: 5000,
        capacity: 10,
      }),
    });

    assert.equal(result.status, 201);
    assert.ok(result.body.tier.id);

    tierId = result.body.tier.id;
  });

  await t.test('organizer can publish their event', async () => {
    const result = await request(`/api/events/${eventId}/publish`, {
      method: 'POST',
      headers: authenticated(organizerToken),
      body: JSON.stringify({}),
    });

    assert.equal(result.status, 200);
    assert.equal(result.body.event.status, 'published');
  });

  // Create another organizer to test event ownership.
  const secondOrganizer = await request('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({
      email: 'organizer2@example.com',
      password: 'password123',
      role: 'organizer',
    }),
  });

  const secondOrganizerToken = secondOrganizer.body.token;

  await t.test('another organizer cannot modify the event', async () => {
    const result = await request(`/api/events/${eventId}/tiers`, {
      method: 'POST',
      headers: authenticated(secondOrganizerToken),
      body: JSON.stringify({
        name: 'Unauthorized Tier',
        priceCents: 3000,
        capacity: 5,
      }),
    });

    assert.equal(result.status, 403);
    assert.equal(result.body.error.code, 'FORBIDDEN');
  });

    await t.test('organizer can view their own events', async () => {
    const result = await request('/api/organizer/events', {
      headers: authenticated(organizerToken),
    });

    assert.equal(result.status, 200);
    assert.ok(Array.isArray(result.body.events));

    const ownEvent = result.body.events.find(
      (item) => item.event.id === eventId
    );

    assert.ok(ownEvent);
    assert.equal(ownEvent.event.status, 'published');
  });

  await t.test('organizer cannot see another organizer events', async () => {
    const result = await request('/api/organizer/events', {
      headers: authenticated(secondOrganizerToken),
    });

    assert.equal(result.status, 200);
    assert.ok(Array.isArray(result.body.events));

    const otherOrganizerEvent = result.body.events.find(
      (item) => item.event.id === eventId
    );

    assert.equal(otherOrganizerEvent, undefined);
  });
  // --------------------------------------------------
  // 5. BOOKING PRIVACY
  // --------------------------------------------------

  let bookingReference;

  await t.test('attendee can create a booking', async () => {
    const result = await request('/api/bookings', {
      method: 'POST',
      headers: authenticated(attendeeToken),
      body: JSON.stringify({
        tierId,
        quantity: 1,
      }),
    });

    assert.equal(result.status, 201);
    assert.ok(result.body.booking.reference);

    bookingReference = result.body.booking.reference;
  });

  const secondAttendee = await request('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({
      email: 'attendee2@example.com',
      password: 'password123',
    }),
  });

  const secondAttendeeToken = secondAttendee.body.token;

  await t.test('attendee sees only their own bookings', async () => {
    const ownerResult = await request('/api/bookings', {
      headers: authenticated(attendeeToken),
    });

    const otherResult = await request('/api/bookings', {
      headers: authenticated(secondAttendeeToken),
    });

    assert.equal(ownerResult.status, 200);
    assert.equal(otherResult.status, 200);

    assert.equal(ownerResult.body.bookings.length, 1);
    assert.equal(otherResult.body.bookings.length, 0);

    assert.equal(
      ownerResult.body.bookings[0].reference,
      bookingReference
    );
  });

  await t.test('another attendee cannot pay for someone else booking', async () => {
    const result = await request(
      `/api/bookings/${bookingReference}/pay`,
      {
        method: 'POST',
        headers: authenticated(secondAttendeeToken),
        body: JSON.stringify({}),
      }
    );

    assert.equal(result.status, 403);
    assert.equal(result.body.error.code, 'FORBIDDEN');
  });

  await t.test('another organizer cannot unpublish someone else event', async () => {
    const result = await request(`/api/events/${eventId}/unpublish`, {
      method: 'POST',
      headers: authenticated(secondOrganizerToken),
      body: JSON.stringify({}),
    });

    assert.equal(result.status, 403);
    assert.equal(result.body.error.code, 'FORBIDDEN');
  });

  await t.test('organizer can unpublish their own event', async () => {
    const result = await request(`/api/events/${eventId}/unpublish`, {
      method: 'POST',
      headers: authenticated(organizerToken),
      body: JSON.stringify({}),
    });

    assert.equal(result.status, 200);
    assert.equal(result.body.event.status, 'draft');
  });

  await t.test('unpublished event is no longer publicly accessible', async () => {
    const result = await request(`/api/events/${eventId}`);

    assert.equal(result.status, 404);
    assert.equal(result.body.error.code, 'NOT_FOUND');
  });
});
