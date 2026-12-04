
export class MemoryRepository {
  constructor() {
    this.events = new Map();
    this.tiers = new Map();
    this.bookings = new Map();
    this.bookingsByReference = new Map();
  }

  async saveEvent(event) {
    this.events.set(event.id, event);
    return event;
  }

  async findEvent(id) {
    return this.events.get(id) ?? null;
  }

  async listEvents() {
    return [...this.events.values()];
  }

  async saveTier(tier) {
    this.tiers.set(tier.id, tier);
    return tier;
  }

  async findTier(id) {
    return this.tiers.get(id) ?? null;
  }

  async listTiersForEvent(eventId) {
    return [...this.tiers.values()].filter(
      (tier) => tier.eventId === eventId
    );
  }

  async saveBooking(booking) {
    this.bookings.set(booking.id, booking);
    this.bookingsByReference.set(booking.reference, booking);
    return booking;
  }

  async findBookingByReference(reference) {
    return this.bookingsByReference.get(reference) ?? null;
  }
}
