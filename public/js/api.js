import { mockEvents, mockBookings } from './mockData.js';

const HOLD_DURATION_MS = 10 * 60 * 1000;
const MOCK_USER_ID = 'attendee-1';

function delay(data) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(data), 100);
  });
}

function summarizeEvent(event) {
  const tiers = event.tiers;

  return {
    id: event.id,
    title: event.title,
    city: event.city,
    venue: event.venue,
    startsAt: event.startsAt,
    status: event.status,
    tierCount: tiers.length,
    minPriceCents: tiers.length
      ? Math.min(...tiers.map((tier) => tier.priceCents))
      : null,
    seatsLeft: tiers.reduce(
      (total, tier) => total + tier.capacity - tier.sold,
      0
    )
  };
}

export async function listEvents(criteria = {}, sortBy = 'date') {
  let events = mockEvents
    .filter((event) => event.status === 'published')
    .map(summarizeEvent);

  const query = criteria.q?.trim().toLowerCase();
  const city = criteria.city?.trim().toLowerCase();
  const maxPrice = criteria.maxPriceCents === undefined ||
    criteria.maxPriceCents === ''
      ? undefined
      : Number(criteria.maxPriceCents);

  if (query) {
    events = events.filter((event) =>
      `${event.title} ${event.venue}`.toLowerCase().includes(query)
    );
  }

  if (city) {
    events = events.filter((event) =>
      event.city.toLowerCase() === city
    );
  }

  if (maxPrice !== undefined) {
    events = events.filter((event) =>
      event.minPriceCents !== null && event.minPriceCents <= maxPrice
    );
  }

  if (criteria.onlyAvailable) {
    events = events.filter((event) => event.seatsLeft > 0);
  }

  const comparators = {
    date: (a, b) => new Date(a.startsAt) - new Date(b.startsAt),
    price: (a, b) => a.minPriceCents - b.minPriceCents,
    availability: (a, b) => b.seatsLeft - a.seatsLeft
  };

  const compare = comparators[sortBy];

  if (!compare) {
    throw new Error('Invalid sorting option.');
  }

  events = [...events].sort((a, b) =>
    compare(a, b) || a.title.localeCompare(b.title) || a.id.localeCompare(b.id)
  );

  return delay({ events });
}

export async function getEvent(eventId) {
  const event = mockEvents.find((item) => item.id === eventId);

  if (!event || event.status !== 'published') {
    throw new Error('Event not found.');
  }

  return delay({
    event: summarizeEvent(event),
    tiers: event.tiers.map((tier) => ({ ...tier }))
  });
}

export async function createBooking({ tierId, quantity }) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
    throw new Error('Choose between 1 and 10 tickets.');
  }

  const event = mockEvents.find((item) =>
    item.tiers.some((tier) => tier.id === tierId)
  );

  const tier = event?.tiers.find((item) => item.id === tierId);

  if (!tier) {
    throw new Error('Ticket tier not found.');
  }

  const seatsLeft = tier.capacity - tier.sold;

  if (quantity > seatsLeft) {
    throw new Error(`Only ${seatsLeft} ticket(s) are available.`);
  }

  tier.sold += quantity;

  const booking = {
    id: `booking-${Date.now()}`,
    reference: `MOCK-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    userId: MOCK_USER_ID,
    tierId,
    quantity,
    amountCents: tier.priceCents * quantity,
    status: 'pending',
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + HOLD_DURATION_MS).toISOString()
  };

  mockBookings.push(booking);

  return delay({ booking: { ...booking } });
}

export async function pay(reference, { decline = false } = {}) {
  const booking = mockBookings.find((item) => item.reference === reference);

  if (!booking) {
    throw new Error('Booking not found.');
  }

  if (booking.status !== 'pending') {
    throw new Error('This booking is no longer awaiting payment.');
  }

  if (Date.now() >= new Date(booking.expiresAt).getTime()) {
    await cancelBooking(reference);
    throw new Error('Your ticket hold has expired. Please book again.');
  }

  if (decline) {
    throw new Error('Payment was declined. Please try again.');
  }

  booking.status = 'paid';
  booking.paymentTransactionId = `MOCK-PAY-${Date.now()}`;

  return delay({ booking: { ...booking } });
}

export async function cancelBooking(reference) {
  const booking = mockBookings.find((item) => item.reference === reference);

  if (!booking || booking.status !== 'pending') {
    return delay({ booking: null });
  }

  const event = mockEvents.find((item) =>
    item.tiers.some((tier) => tier.id === booking.tierId)
  );

  const tier = event?.tiers.find((item) => item.id === booking.tierId);

  if (tier) {
    tier.sold = Math.max(0, tier.sold - booking.quantity);
  }

  booking.status = 'cancelled';

  return delay({ booking: { ...booking } });
}
