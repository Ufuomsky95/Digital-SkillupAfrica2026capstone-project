
import { newId, referenceCode } from '../domain/ids.js';
import { DomainError } from '../domain/errors.js';
import { assertTransition } from '../domain/bookingStateMachine.js';
import { charge } from '../lib/mockPaymentGateway.js';

const MAX_TICKETS_PER_BOOKING = 10;

export function createBookingService(repository, paymentGateway = charge) {
  return {
        async listMyBookings(userId) {
      return repository.listBookingsForUser(userId);
    },

    async createBooking({ tierId, quantity, userId }) {
      if (
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > MAX_TICKETS_PER_BOOKING
      ) {
        throw new DomainError(
          'VALIDATION',
          `quantity must be between 1 and ${MAX_TICKETS_PER_BOOKING}`
        );
      }

      if (!userId) {
        throw new DomainError('VALIDATION', 'User ID is required');
      }

      const tier = await repository.findTier(tierId);

      if (!tier) {
        throw new DomainError('NOT_FOUND', 'Ticket tier not found');
      }

      const event = await repository.findEvent(tier.eventId);

      if (!event || event.status !== 'published') {
        throw new DomainError(
          'INVALID_STATE',
          'This event is not available'
        );
      }

      let reference;

      do {
        reference = referenceCode();
      } while (await repository.findBookingByReference(reference));

      const booking = {
        id: newId(),
        reference,
        userId,
        tierId,
        quantity,
        amountCents: tier.priceCents * quantity,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };

      // Reserve tickets and save the booking in one database transaction.
      const savedBooking = repository.createBookingWithReservation(
        tierId,
        quantity,
        booking
      );

      if (!savedBooking) {
        const latestTier = await repository.findTier(tierId);

        const seatsLeft = latestTier
          ? latestTier.capacity - latestTier.sold
          : 0;

        throw new DomainError(
          'SOLD_OUT',
          `Only ${seatsLeft} ticket(s) left`,
          { seatsLeft }
        );
      }

      return savedBooking;
    },

    async payBooking(reference, userId, { decline = false } = {}) {
      const booking = await repository.findBookingByReference(reference);

      if (!booking) {
        throw new DomainError('NOT_FOUND', 'Booking not found');
      }

      if (booking.userId !== userId) {
        throw new DomainError(
          'FORBIDDEN',
          'This booking belongs to another user'
        );
      }

      assertTransition(booking.status, 'paid');

      const payment = await paymentGateway({ decline });

      if (!payment.approved) {
        throw new DomainError('PAYMENT_DECLINED', 'Payment was declined');
      }

      booking.status = 'paid';
      booking.paymentTransactionId = payment.transactionId;

      return repository.saveBooking(booking);
    },

    async cancelBooking(reference, userId) {
      const booking = await repository.findBookingByReference(reference);

      if (!booking) {
        throw new DomainError('NOT_FOUND', 'Booking not found');
      }

      if (booking.userId !== userId) {
        throw new DomainError(
          'FORBIDDEN',
          'This booking belongs to another user'
        );
      }

      if (booking.status !== 'pending') {
        throw new DomainError(
          'INVALID_TRANSITION',
          'Only pending bookings can be cancelled in Build 4'
        );
      }

      assertTransition(booking.status, 'cancelled');

      const tier = await repository.findTier(booking.tierId);

      if (!tier) {
        throw new DomainError('NOT_FOUND', 'Ticket tier not found');
      }

      tier.sold -= booking.quantity;
      booking.status = 'cancelled';

      await repository.saveTier(tier);

      return repository.saveBooking(booking);
    },
  };
}
