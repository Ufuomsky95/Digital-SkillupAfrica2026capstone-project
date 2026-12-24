import { newId } from '../domain/ids.js';
import { DomainError } from '../domain/errors.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { signToken } from '../lib/token.js';

const ALLOWED_ROLES = ['attendee', 'organizer'];

const INVALID_CREDENTIALS_MESSAGE =
  'Email or password is incorrect';

function normalizeEmail(email) {
  if (typeof email !== 'string') {
    throw new DomainError('VALIDATION', 'A valid email address is required');
  }

  const normalized = email.trim().toLowerCase();

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(normalized)) {
    throw new DomainError('VALIDATION', 'A valid email address is required');
  }

  return normalized;
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    ...(user.createdAt ? { createdAt: user.createdAt } : {}),
  };
}

export function createAuthService(repository, { tokenSecret }) {
  if (!tokenSecret) {
    throw new TypeError('TOKEN_SECRET must be configured');
  }

  return {
    async signup({ email, password, role = 'attendee' }) {
      const normalizedEmail = normalizeEmail(email);

      if (typeof password !== 'string' || password.length < 8) {
        throw new DomainError(
          'VALIDATION',
          'Password must contain at least 8 characters'
        );
      }

      if (!ALLOWED_ROLES.includes(role)) {
        throw new DomainError(
          'VALIDATION',
          'Role must be attendee or organizer'
        );
      }

      const existingUser = await repository.findUserByEmail(
        normalizedEmail
      );

      if (existingUser) {
        throw new DomainError(
          'EMAIL_TAKEN',
          'An account with this email already exists'
        );
      }

      const user = {
        id: newId(),
        email: normalizedEmail,
        passwordHash: await hashPassword(password),
        role,
      };

      let savedUser;

      try {
        savedUser = await repository.createUser(user);
      } catch (error) {
        if (
          error.message?.includes('UNIQUE constraint failed')
        ) {
          throw new DomainError(
            'EMAIL_TAKEN',
            'An account with this email already exists'
          );
        }

        throw error;
      }

      const token = signToken(savedUser, tokenSecret);

      return {
        user: publicUser(savedUser),
        token,
      };
    },

    async login({ email, password }) {
      const normalizedEmail = normalizeEmail(email);

      if (typeof password !== 'string') {
        throw new DomainError(
          'INVALID_CREDENTIALS',
          INVALID_CREDENTIALS_MESSAGE
        );
      }

      const user = await repository.findUserByEmail(normalizedEmail);

      if (
        !user ||
        !user.passwordHash ||
        !(await verifyPassword(password, user.passwordHash))
      ) {
        throw new DomainError(
          'INVALID_CREDENTIALS',
          INVALID_CREDENTIALS_MESSAGE
        );
      }

      const token = signToken(user, tokenSecret);

      return {
        user: publicUser(user),
        token,
      };
    },

    async getCurrentUser(userId) {
      const user = await repository.findUserById(userId);

      if (!user || !user.email || !user.passwordHash) {
        throw new DomainError(
          'UNAUTHENTICATED',
          'User account could not be verified'
        );
      }

      return {
        user: publicUser(user),
      };
    },
  };
}
