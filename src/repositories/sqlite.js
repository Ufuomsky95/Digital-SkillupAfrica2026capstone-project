export class SQLiteRepository {
  constructor(db) {
    this.db = db;
  }

  // Create a registered user
  async createUser(user) {
    this.db.prepare(`
      INSERT INTO users (
        id,
        email,
        password_hash,
        role
      )
      VALUES (?, ?, ?, ?)
    `).run(
      user.id,
      user.email,
      user.passwordHash,
      user.role
    );

    return {
      id: user.id,
      email: user.email,
      role: user.role,
    };
  }

  // Find a registered user using their email address
  async findUserByEmail(email) {
    const row = this.db.prepare(`
      SELECT
        id,
        email,
        password_hash AS passwordHash,
        role,
        created_at AS createdAt
      FROM users
      WHERE email = ?
    `).get(email);

    return row ?? null;
  }

  // Find a user using their ID
  async findUserById(userId) {
    const row = this.db.prepare(`
      SELECT
        id,
        email,
        password_hash AS passwordHash,
        role,
        created_at AS createdAt
      FROM users
      WHERE id = ?
    `).get(userId);

    return row ?? null;
  }

  // Retain compatibility with existing event and booking services
  ensureUser(userId) {
    this.db.prepare(`
      INSERT INTO users (id)
      VALUES (?)
      ON CONFLICT(id) DO NOTHING
    `).run(userId);
  }

  async saveEvent(event) {
    this.ensureUser(event.organizerId);

    this.db.prepare(`
      INSERT INTO events (
        id, organizer_id, title, city, venue, starts_at, status
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        organizer_id = excluded.organizer_id,
        title = excluded.title,
        city = excluded.city,
        venue = excluded.venue,
        starts_at = excluded.starts_at,
        status = excluded.status
    `).run(
      event.id,
      event.organizerId,
      event.title,
      event.city,
      event.venue ?? '',
      event.startsAt,
      event.status
    );

    return event;
  }

  async findEvent(id) {
    const row = this.db.prepare(`
      SELECT
        id,
        organizer_id AS organizerId,
        title,
        city,
        venue,
        starts_at AS startsAt,
        status
      FROM events
      WHERE id = ?
    `).get(id);

    return row ?? null;
  }

  async listEvents() {
    return this.db.prepare(`
      SELECT
        id,
        organizer_id AS organizerId,
        title,
        city,
        venue,
        starts_at AS startsAt,
        status
      FROM events
    `).all();
  }

  async saveTier(tier) {
    this.db.prepare(`
      INSERT INTO ticket_tiers (
        id, event_id, name, price_cents, capacity, sold
      )
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        event_id = excluded.event_id,
        name = excluded.name,
        price_cents = excluded.price_cents,
        capacity = excluded.capacity,
        sold = excluded.sold
    `).run(
      tier.id,
      tier.eventId,
      tier.name,
      tier.priceCents,
      tier.capacity,
      tier.sold
    );

    return tier;
  }

  async findTier(id) {
    const row = this.db.prepare(`
      SELECT
        id,
        event_id AS eventId,
        name,
        price_cents AS priceCents,
        capacity,
        sold
      FROM ticket_tiers
      WHERE id = ?
    `).get(id);

    return row ?? null;
  }

  reserveSeats(tierId, quantity) {
    const result = this.db.prepare(`
      UPDATE ticket_tiers
      SET sold = sold + ?
      WHERE id = ?
      AND sold + ? <= capacity
    `).run(quantity, tierId, quantity);

    return result.changes;
  }

  createBookingWithReservation(tierId, quantity, booking) {
    this.db.exec('BEGIN IMMEDIATE');

    try {
      const reservation = this.reserveSeats(tierId, quantity);

      if (reservation === 0) {
        this.db.exec('ROLLBACK');
        return null;
      }

      this.ensureUser(booking.userId);

      this.db.prepare(`
        INSERT INTO bookings (
          id,
          reference,
          user_id,
          tier_id,
          quantity,
          amount_cents,
          status,
          created_at,
          payment_transaction_id
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        booking.id,
        booking.reference,
        booking.userId,
        booking.tierId,
        booking.quantity,
        booking.amountCents,
        booking.status,
        booking.createdAt,
        booking.paymentTransactionId ?? null
      );

      this.db.exec('COMMIT');

      return booking;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  async listTiersForEvent(eventId) {
    return this.db.prepare(`
      SELECT
        id,
        event_id AS eventId,
        name,
        price_cents AS priceCents,
        capacity,
        sold
      FROM ticket_tiers
      WHERE event_id = ?
    `).all(eventId);
  }

  async saveBooking(booking) {
    this.ensureUser(booking.userId);

    this.db.prepare(`
      INSERT INTO bookings (
        id,
        reference,
        user_id,
        tier_id,
        quantity,
        amount_cents,
        status,
        created_at,
        payment_transaction_id
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        reference = excluded.reference,
        user_id = excluded.user_id,
        tier_id = excluded.tier_id,
        quantity = excluded.quantity,
        amount_cents = excluded.amount_cents,
        status = excluded.status,
        created_at = excluded.created_at,
        payment_transaction_id = excluded.payment_transaction_id
    `).run(
      booking.id,
      booking.reference,
      booking.userId,
      booking.tierId,
      booking.quantity,
      booking.amountCents,
      booking.status,
      booking.createdAt,
      booking.paymentTransactionId ?? null
    );

    return booking;
  }

  async findBookingByReference(reference) {
    const row = this.db.prepare(`
      SELECT
        id,
        reference,
        user_id AS userId,
        tier_id AS tierId,
        quantity,
        amount_cents AS amountCents,
        status,
        created_at AS createdAt,
        payment_transaction_id AS paymentTransactionId
      FROM bookings
      WHERE reference = ?
    `).get(reference);

    return row ?? null;
  }

  // Retrieve only the bookings belonging to a particular user
  async listBookingsForUser(userId) {
    return this.db.prepare(`
      SELECT
        bookings.id,
        bookings.reference,
        bookings.user_id AS userId,
        bookings.tier_id AS tierId,
        bookings.quantity,
        bookings.amount_cents AS amountCents,
        bookings.status,
        bookings.created_at AS createdAt,
        bookings.payment_transaction_id AS paymentTransactionId,
        ticket_tiers.name AS tierName,
        events.id AS eventId,
        events.title AS eventTitle,
        events.city,
        events.venue,
        events.starts_at AS startsAt
      FROM bookings
      JOIN ticket_tiers
        ON bookings.tier_id = ticket_tiers.id
      JOIN events
        ON ticket_tiers.event_id = events.id
      WHERE bookings.user_id = ?
      ORDER BY bookings.created_at DESC
    `).all(userId);
  }
}
