import {
  createHmac,
  timingSafeEqual,
} from 'node:crypto';

import { DomainError } from '../domain/errors.js';

const DEFAULT_EXPIRY_SECONDS = 60 * 60;

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function getSigningKey(secret) {
  if (
    typeof secret !== 'string' ||
    Buffer.byteLength(secret, 'utf8') < 32
  ) {
    throw new TypeError(
      'Token secret must contain at least 32 bytes'
    );
  }

  return secret;
}

function createSignature(input, secret) {
  return createHmac('sha256', secret)
    .update(input)
    .digest();
}

export function signToken(
  user,
  secret,
  expiresInSeconds = DEFAULT_EXPIRY_SECONDS
) {
  const signingKey = getSigningKey(secret);

  if (
    !user ||
    typeof user.id !== 'string' ||
    !user.id.trim() ||
    typeof user.role !== 'string' ||
    !user.role.trim()
  ) {
    throw new TypeError('A valid user ID and role are required');
  }

  if (
    !Number.isSafeInteger(expiresInSeconds) ||
    expiresInSeconds <= 0
  ) {
    throw new TypeError('Token expiry must be a positive integer');
  }

  const now = Math.floor(Date.now() / 1000);

  const header = {
    alg: 'HS256',
    typ: 'JWT',
  };

  const payload = {
    sub: user.id,
    role: user.role,
    iat: now,
    exp: now + expiresInSeconds,
  };

  const unsignedToken = `${encode(header)}.${encode(payload)}`;

  const signature = createSignature(
    unsignedToken,
    signingKey
  ).toString('base64url');

  return `${unsignedToken}.${signature}`;
}

export function verifyToken(token, secret, now = Math.floor(Date.now() / 1000)) {
  const signingKey = getSigningKey(secret);

  try {
    if (typeof token !== 'string') {
      throw new Error('Invalid token');
    }

    const parts = token.split('.');

    if (
      parts.length !== 3 ||
      parts.some((part) => !/^[A-Za-z0-9_-]+$/.test(part))
    ) {
      throw new Error('Invalid token');
    }

    const [encodedHeader, encodedPayload, encodedSignature] = parts;

    const header = JSON.parse(
      Buffer.from(encodedHeader, 'base64url').toString('utf8')
    );

    if (header.alg !== 'HS256' || header.typ !== 'JWT') {
      throw new Error('Unsupported token algorithm');
    }

    const unsignedToken = `${encodedHeader}.${encodedPayload}`;

    const expectedSignature = createSignature(
      unsignedToken,
      signingKey
    );

    const actualSignature = Buffer.from(
      encodedSignature,
      'base64url'
    );

    if (
      actualSignature.length !== expectedSignature.length ||
      !timingSafeEqual(actualSignature, expectedSignature)
    ) {
      throw new Error('Invalid signature');
    }

    const payload = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    );

    if (
      typeof payload.sub !== 'string' ||
      !payload.sub.trim() ||
      typeof payload.role !== 'string' ||
      !payload.role.trim() ||
      !Number.isSafeInteger(payload.iat) ||
      !Number.isSafeInteger(payload.exp) ||
      payload.exp <= payload.iat
    ) {
      throw new Error('Invalid token claims');
    }

    if (payload.exp <= now) {
      throw new Error('Token has expired');
    }

    return payload;
  } catch {
    throw new DomainError(
      'UNAUTHENTICATED',
      'Authentication token is invalid or has expired'
    );
  }
}
