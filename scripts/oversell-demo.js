import { openDatabase } from '../src/db/connection.js';
import { SQLiteRepository } from '../src/repositories/sqlite.js';
import { createBookingService } from '../src/services/bookingService.js';
import { DomainError } from '../src/domain/errors.js';

const db = openDatabase();
const repository = new SQLiteRepository(db);
const bookingService = createBookingService(repository);

const eventId = 'oversell-event-001';
const tierId = 'oversell-tier-001';

try {
  // Remove previous demo records so every run starts fresh.
  db.prepare('DELETE FROM bookings WHERE tier_id = ?').run(tierId);
  db.prepare('DELETE FROM ticket_tiers WHERE id = ?').run(tierId);
  db.prepare('DELETE FROM events WHERE id = ?').run(eventId);

  await repository.saveEvent({
    id: eventId,
    organizerId: 'oversell-organizer',
    title: 'Overselling Demonstration',
    city: 'Lagos',
    venue: 'Test Venue',
    startsAt: '2027-06-15T10:00:00.000Z',
    status: 'published',
  });

  await repository.saveTier({
    id: tierId,
    eventId,
    name: 'Last Ticket',
    priceCents: 10000,
    capacity: 1,
    sold: 0,
  });

  console.log('Starting overselling demonstration...');
  console.log('Available seats: 1');
  console.log('Attendees attempting to book: 50');

  const attempts = Array.from({ length: 50 }, (_, index) =>
    bookingService.createBooking({
      tierId,
      quantity: 1,
      userId: `attendee-${index + 1}`,
    }).then(
      () => ({ success: true }),
      (error) => ({
        success: false,
        code: error instanceof DomainError ? error.code : 'UNKNOWN',
      })
    )
  );

  const results = await Promise.all(attempts);

  const successfulBookings = results.filter(
    (result) => result.success
  ).length;

  const soldOutFailures = results.filter(
    (result) => result.code === 'SOLD_OUT'
  ).length;

  const finalTier = await repository.findTier(tierId);

  console.log('\nRESULTS');
  console.log('Successful bookings:', successfulBookings);
  console.log('SOLD_OUT responses:', soldOutFailures);
  console.log('Seats sold:', finalTier.sold);
  console.log('Ticket capacity:', finalTier.capacity);
  console.log('Overselling occurred:', finalTier.sold > finalTier.capacity);
} finally {
  db.close();
}
