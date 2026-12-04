
import { Router } from '../http/router.js';
import { DomainError } from '../domain/errors.js';

function requireUserId(request) {
  const userId = request.headers['x-user-id'];

  if (!userId || !String(userId).trim()) {
    throw new DomainError('UNAUTHENTICATED', 'The x-user-id header is required');
  }

  return String(userId).trim();
}

export function createApiRouter(eventService, bookingService) {
  const router = new Router();

  router.post('/api/events', async ({ request, body, response }) => {
    const event = await eventService.createEvent(body, requireUserId(request));
    response.statusCode = 201;
    return { event };
  });

  router.post('/api/events/:id/tiers', async ({ request, params, body, response }) => {
    const tier = await eventService.addTier(
      params.id,
      body,
      requireUserId(request)
    );
    response.statusCode = 201;
    return { tier };
  });

  router.post('/api/events/:id/publish', async ({ request, params }) => {
    const event = await eventService.publishEvent(
      params.id,
      requireUserId(request)
    );
    return { event };
  });

  router.get('/api/events', async ({ query }) => {
    const criteria = {};

    for (const key of ['q', 'city', 'from', 'to']) {
      if (query[key] !== undefined) criteria[key] = query[key];
    }

    if (query.maxPriceCents !== undefined) {
      const price = Number(query.maxPriceCents);
      if (!Number.isInteger(price)) {
        throw new DomainError('VALIDATION', 'maxPriceCents must be a whole number');
      }
      criteria.maxPriceCents = price;
    }

    if (query.onlyAvailable !== undefined) {
      if (!['true', 'false'].includes(query.onlyAvailable)) {
        throw new DomainError('VALIDATION', 'onlyAvailable must be true or false');
      }
      criteria.onlyAvailable = query.onlyAvailable === 'true';
    }

    const events = await eventService.listEvents(criteria, query.sort ?? 'date');
    return { events };
  });

  router.post('/api/bookings', async ({ request, body, response }) => {
    const booking = await bookingService.createBooking({
      tierId: body.tierId,
      quantity: body.quantity,
      userId: requireUserId(request),
    });
    response.statusCode = 201;
    return { booking };
  });

  router.post('/api/bookings/:reference/pay', async ({ request, params, body }) => {
    const booking = await bookingService.payBooking(
      params.reference,
      requireUserId(request),
      { decline: body.decline === true }
    );
    return { booking };
  });

  router.post('/api/bookings/:reference/cancel', async ({ request, params }) => {
    const booking = await bookingService.cancelBooking(
      params.reference,
      requireUserId(request)
    );
    return { booking };
  });

  return router;
}
