import test from 'node:test';
import assert from 'node:assert/strict';

import {
  hashPassword,
  verifyPassword,
} from '../src/lib/password.js';

test('hashes a password without storing the original password', async () => {
  const password = 'MySecurePassword123';
  const hashed = await hashPassword(password);

  assert.ok(hashed.startsWith('scrypt$'));
  assert.ok(!hashed.includes(password));
});

test('generates different hashes for the same password', async () => {
  const password = 'MySecurePassword123';

  const firstHash = await hashPassword(password);
  const secondHash = await hashPassword(password);

  assert.notEqual(firstHash, secondHash);
});

test('verifies the correct password', async () => {
  const password = 'MySecurePassword123';
  const hashed = await hashPassword(password);

  assert.equal(await verifyPassword(password, hashed), true);
});

test('rejects an incorrect password', async () => {
  const hashed = await hashPassword('MySecurePassword123');

  assert.equal(
    await verifyPassword('WrongPassword123', hashed),
    false
  );
});

test('rejects an invalid stored hash', async () => {
  assert.equal(
    await verifyPassword('MySecurePassword123', 'invalid-hash'),
    false
  );
});

test('rejects an empty password when hashing', async () => {
  await assert.rejects(
    () => hashPassword(''),
    TypeError
  );
});
