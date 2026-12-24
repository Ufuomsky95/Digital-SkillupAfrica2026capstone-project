import test from 'node:test';
import assert from 'node:assert/strict';

import {
  signToken,
  verifyToken,
} from '../src/lib/token.js';

const SECRET = 'this-is-a-test-secret-with-more-than-32-bytes';
const USER = {
  id: 'user-123',
  role: 'attendee',
};

test('creates a signed token containing the user ID and role', () => {
  const token = signToken(USER, SECRET);
  const payload = verifyToken(token, SECRET);

  assert.equal(payload.sub, USER.id);
  assert.equal(payload.role, USER.role);
  assert.ok(payload.iat);
  assert.ok(payload.exp > payload.iat);
});

test('rejects a token signed with a different secret', () => {
  const token = signToken(USER, SECRET);

  assert.throws(
    () => verifyToken(token, 'another-secret-with-more-than-32-bytes'),
    (error) => error.code === 'UNAUTHENTICATED'
  );
});

test('rejects a token whose contents have been modified', () => {
  const token = signToken(USER, SECRET);
  const parts = token.split('.');

  parts[1] = Buffer.from(
    JSON.stringify({
      sub: 'another-user',
      role: 'organizer',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
  ).toString('base64url');

  const modifiedToken = parts.join('.');

  assert.throws(
    () => verifyToken(modifiedToken, SECRET),
    (error) => error.code === 'UNAUTHENTICATED'
  );
});

test('rejects an expired token', () => {
  const token = signToken(USER, SECRET, 1);
  const futureTime = Math.floor(Date.now() / 1000) + 2;

  assert.throws(
    () => verifyToken(token, SECRET, futureTime),
    (error) => error.code === 'UNAUTHENTICATED'
  );
});

test('rejects a malformed token', () => {
  assert.throws(
    () => verifyToken('not-a-valid-token', SECRET),
    (error) => error.code === 'UNAUTHENTICATED'
  );
});

test('rejects an unsupported signing secret', () => {
  assert.throws(
    () => signToken(USER, 'short-secret'),
    TypeError
  );
});

test('rejects a user without an ID or role', () => {
  assert.throws(
    () => signToken({ id: 'user-123' }, SECRET),
    TypeError
  );
});

test('rejects an invalid expiry duration', () => {
  assert.throws(
    () => signToken(USER, SECRET, 0),
    TypeError
  );
});
