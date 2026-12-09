import { openDatabase } from '../src/db/connection.js';
import { SQLiteRepository } from '../src/repositories/sqlite.js';

const db = openDatabase();
const repository = new SQLiteRepository(db);

try {
  const event = {
    id: 'seed-event-001',
    organizerId: 'seed-organizer-001',
    title: 'Lagos Technology Conference',
    city: 'Lagos',
    venue: 'Eko Hotel',
    startsAt: '2027-06-15T10:00:00.000Z',
    status: 'published',
  };

  const tier = {
    id: 'seed-tier-001',
    eventId: event.id,
    name: 'Regular',
    priceCents: 250000,
    capacity: 100,
    sold: 0,
  };

  await repository.saveEvent(event);
  await repository.saveTier(tier);

  console.log('Seed completed successfully.');
  console.log('Event:', event.title);
  console.log('Ticket tier:', tier.name);
  console.log('Capacity:', tier.capacity);
  console.log('Tickets sold:', tier.sold);
} finally {
  db.close();
}
