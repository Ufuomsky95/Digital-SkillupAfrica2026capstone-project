
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  canTransition,
  assertTransition,
} from '../src/domain/bookingStateMachine.js';

test('allows pending booking to become paid', () => {
  assert.equal(canTransition('pending', 'paid'), true);
});

test('allows pending booking to become cancelled', () => {
  assert.equal(canTransition('pending', 'cancelled'), true);
});

test('allows paid booking to become checked in', () => {
  assert.equal(canTransition('paid', 'checked_in'), true);
});

test('allows paid booking to become refunded', () => {
  assert.equal(canTransition('paid', 'refunded'), true);
});

test('allows paid booking to become cancelled', () => {
  assert.equal(canTransition('paid', 'cancelled'), true);
});

test('does not allow cancelled booking to become paid', () => {
  assert.equal(canTransition('cancelled', 'paid'), false);
});

test('does not allow refunded booking to become paid', () => {
  assert.equal(canTransition('refunded', 'paid'), false);
});

test('does not allow checked-in booking to become refunded', () => {
  assert.equal(canTransition('checked_in', 'refunded'), false);
});

test('throws INVALID_TRANSITION for an invalid change', () => {
  assert.throws(
    () => assertTransition('cancelled', 'paid'),
    (error) => error.code === 'INVALID_TRANSITION'
  );
});

test('accepts a valid transition', () => {
  assert.equal(assertTransition('pending', 'paid'), true);
});
