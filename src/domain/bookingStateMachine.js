
import { DomainError } from './errors.js';

export const BOOKING_STATES = Object.freeze({
  PENDING: 'pending',
  PAID: 'paid',
  CANCELLED: 'cancelled',
  REFUNDED: 'refunded',
  CHECKED_IN: 'checked_in',
});

const ALLOWED_TRANSITIONS = {
  pending: ['paid', 'cancelled'],
  paid: ['checked_in', 'refunded', 'cancelled'],
  cancelled: [],
  refunded: [],
  checked_in: [],
};

export function canTransition(currentState, nextState) {
  return ALLOWED_TRANSITIONS[currentState]?.includes(nextState) ?? false;
}

export function assertTransition(currentState, nextState) {
  if (!canTransition(currentState, nextState)) {
    throw new DomainError(
      'INVALID_TRANSITION',
      `Cannot change booking from ${currentState} to ${nextState}`,
      { currentState, nextState }
    );
  }

  return true;
}
