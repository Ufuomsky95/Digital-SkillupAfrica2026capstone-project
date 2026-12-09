import { openDatabase } from '../src/db/connection.js';

const db = openDatabase();

try {
  const events = db.prepare(
    'SELECT id, title, status FROM events'
  ).all();

  const tiers = db.prepare(
    'SELECT id, name, capacity, sold FROM ticket_tiers'
  ).all();

  console.log('Events:', events);
  console.log('Ticket tiers:', tiers);
} finally {
  db.close();
}
