import { DomainError } from '../domain/errors.js';
import { verifyToken } from '../lib/token.js';

export function requireUser(request, tokenSecret) {
  const authorization = request.headers.authorization;

  if (typeof authorization !== 'string') {
    throw new DomainError(
      'UNAUTHENTICATED',
      'Authentication is required'
    );
  }

  const match = authorization.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    throw new DomainError(
      'UNAUTHENTICATED',
      'A valid Bearer token is required'
    );
  }

  const payload = verifyToken(match[1], tokenSecret);

  return {
    id: payload.sub,
    role: payload.role,
  };
}

export function requireRole(user, ...allowedRoles) {
  if (!user || !allowedRoles.includes(user.role)) {
    throw new DomainError(
      'FORBIDDEN',
      'You do not have permission to perform this action'
    );
  }

  return user;
}
