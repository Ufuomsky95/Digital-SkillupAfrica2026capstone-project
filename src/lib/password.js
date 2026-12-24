import {
  randomBytes,
  scrypt,
  timingSafeEqual,
} from 'node:crypto';

import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);

const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

export async function hashPassword(password) {
  if (typeof password !== 'string' || password.length === 0) {
    throw new TypeError('Password must be a non-empty string');
  }

  const salt = randomBytes(SALT_LENGTH).toString('hex');

  const derivedKey = await scryptAsync(
    password,
    salt,
    KEY_LENGTH
  );

  return `scrypt$${salt}$${derivedKey.toString('hex')}`;
}

export async function verifyPassword(password, storedHash) {
  if (
    typeof password !== 'string' ||
    typeof storedHash !== 'string'
  ) {
    return false;
  }

  const parts = storedHash.split('$');

  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }

  const [, salt, storedKey] = parts;

  if (
    !/^[a-f0-9]{32}$/i.test(salt) ||
    !/^[a-f0-9]{128}$/i.test(storedKey)
  ) {
    return false;
  }

  const derivedKey = await scryptAsync(
    password,
    salt,
    KEY_LENGTH
  );

  const storedBuffer = Buffer.from(storedKey, 'hex');

  return timingSafeEqual(derivedKey, storedBuffer);
}
