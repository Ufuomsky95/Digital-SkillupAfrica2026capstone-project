
import test from 'node:test';
import assert from 'node:assert/strict';

import { openDatabase } from '../src/db/connection.js';
import { SQLiteRepository } from '../src/repositories/sqlite.js';
import { createBookingService } from '../src/services/bookingService.js';
import { DomainError } from '../src/domain/errors.js';

test('50 simultaneous booking attempts cannot oversell the last ticket', async () => {
  const db = openDatabase(':memory:');
  const repository = new SQLiteRepository(db);
  const bookingService = createBookingService(repository);

  try {
    await repository.saveEvent({
      id: 'oversell-test-event',
      organizerId: 'oversell-test-organizer',
      title: 'Oversell Test Event',
      city: 'Lagos',
      venue: 'Test Venue',
      startsAt: '2027-06-15T10:00:00.000Z',
      status: 'published',
    });

    await repository.saveTier({
      id: 'oversell-test-tier',
      eventId: 'oversell-test-event',
      name: 'Last Ticket',
      priceCents: 10000,
      capacity: 1,
      sold: 0,
    });

    const attempts = Array.from({ length: 50 }, (_, index) =>
      bookingService.createBooking({
        tierId: 'oversell-test-tier',
        quantity: 1,
        userId: `oversell-attendee-${index + 1}`,
      }).then(
        (booking) => ({ success: true, booking }),
        (error) => ({ success: false, error })
      )
    );

    const results = await Promise.all(attempts);

    const successfulBookings = results.filter(
      (result) => result.success
    );

    const soldOutFailures = results.filter(
      (result) =>
        !result.success &&
        result.error instanceof DomainError &&
        result.error.code === 'SOLD_OUT'
    );

    const tier = await repository.findTier('oversell-test-tier');

    const storedBookings = db.prepare(`
      SELECT COUNT(*) AS total
      FROM bookings
      WHERE tier_id = ?
    `).get('oversell-test-tier');

    assert.equal(successfulBookings.length, 1);
    assert.equal(soldOutFailures.length, 49);
    assert.equal(storedBookings.total, 1);
    assert.equal(tier.sold, 1);
    assert.ok(tier.sold <= tier.capacity);
  } finally {
    db.close();
  }
});
