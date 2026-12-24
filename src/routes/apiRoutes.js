
import { Router } from '../http/router.js';
import { DomainError } from '../domain/errors.js';
import { requireUser, requireRole } from '../http/guards.js';

export function createApiRouter(eventService, bookingService, tokenSecret) {
  const router = new Router();

  // Only organizers can create events.
  router.post('/api/events', async ({ request, body, response }) => {
    const user = requireRole(
      requireUser(request, tokenSecret),
      'organizer'
    );

    const event = await eventService.createEvent(body, user.id);

    response.statusCode = 201;
    return { event };
  });

  // Only the event's owner can add ticket tiers.
  router.post('/api/events/:id/tiers', async ({ request, params, body, response }) => {
    const user = requireRole(
      requireUser(request, tokenSecret),
      'organizer'
    );

    const tier = await eventService.addTier(
      params.id,
      body,
      user.id
    );

    response.statusCode = 201;
    return { tier };
  });

  // Only the event's owner can publish it.
  router.post('/api/events/:id/publish', async ({ request, params }) => {
    const user = requireRole(
      requireUser(request, tokenSecret),
      'organizer'
    );

    const event = await eventService.publishEvent(
      params.id,
      user.id
    );

    return { event };
  });

    // List events belonging to the logged-in organizer
  router.get('/api/organizer/events', async ({ request }) => {
    const user = requireRole(requireUser(request, tokenSecret), 'organizer');
    const events = await eventService.listOrganizerEvents(user.id);
    return { events };
  });

    // Unpublish an event owned by the logged-in organizer
  router.post('/api/events/:id/unpublish', async ({ request, params }) => {
    const user = requireRole(requireUser(request, tokenSecret), 'organizer');
    const event = await eventService.unpublishEvent(params.id, user.id);
    return { event };
  });


  // Public event search.
  router.get('/api/events', async ({ query }) => {
    const criteria = {};

    for (const key of ['q', 'city', 'from', 'to']) {
      if (query[key] !== undefined) {
        criteria[key] = query[key];
      }
    }

    if (query.maxPriceCents !== undefined) {
      const price = Number(query.maxPriceCents);

      if (!Number.isInteger(price)) {
        throw new DomainError(
          'VALIDATION',
          'maxPriceCents must be a whole number'
        );
      }

      criteria.maxPriceCents = price;
    }

    if (query.onlyAvailable !== undefined) {
      if (!['true', 'false'].includes(query.onlyAvailable)) {
        throw new DomainError(
          'VALIDATION',
          'onlyAvailable must be true or false'
        );
      }

      criteria.onlyAvailable = query.onlyAvailable === 'true';
    }

    const events = await eventService.listEvents(
      criteria,
      query.sort ?? 'date'
    );

    return { events };
  });

  // Public details of a published event.
  router.get('/api/events/:id', async ({ params }) => {
    return eventService.getPublishedEvent(params.id);
  });

  // Only attendees can create bookings.
  router.post('/api/bookings', async ({ request, body, response }) => {
    const user = requireRole(
      requireUser(request, tokenSecret),
      'attendee'
    );

    const booking = await bookingService.createBooking({
      tierId: body.tierId,
      quantity: body.quantity,
      userId: user.id,
    });

    response.statusCode = 201;
    return { booking };
  });

  // An attendee can retrieve only their own bookings.
  router.get('/api/bookings', async ({ request }) => {
    const user = requireRole(
      requireUser(request, tokenSecret),
      'attendee'
    );

    const bookings = await bookingService.listMyBookings(user.id);

    return { bookings };
  });

  // Only the booking owner can pay.
  router.post('/api/bookings/:reference/pay', async ({ request, params, body }) => {
    const user = requireRole(
      requireUser(request, tokenSecret),
      'attendee'
    );

    const booking = await bookingService.payBooking(
      params.reference,
      user.id,
      { decline: body.decline === true }
    );

    return { booking };
  });

  // Only the booking owner can cancel.
  router.post('/api/bookings/:reference/cancel', async ({ request, params }) => {
    const user = requireRole(
      requireUser(request, tokenSecret),
      'attendee'
    );

    const booking = await bookingService.cancelBooking(
      params.reference,
      user.id
    );

    return { booking };
  });

  return router;
}
