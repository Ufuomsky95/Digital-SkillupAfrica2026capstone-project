import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DomainError } from '../domain/errors.js';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const defaultPublicDirectory = path.resolve(currentDirectory, '../../public');

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

function sendJson(response, statusCode, data) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
  });

  response.end(JSON.stringify(data));
}

async function readJson(request) {
  let body = '';

  try {
    for await (const chunk of request) {
      body += chunk;

      if (body.length > 1_000_000) {
        throw new DomainError(
          'PAYLOAD_TOO_LARGE',
          'Request body is too large'
        );
      }
    }
  } catch (error) {
    if (error instanceof DomainError) {
      throw error;
    }

    throw new DomainError(
      'BAD_REQUEST',
      'Could not read request body'
    );
  }

  if (!body.trim()) return {};

  try {
    return JSON.parse(body);
  } catch {
    throw new DomainError(
      'BAD_JSON',
      'Request body must contain valid JSON'
    );
  }
}

async function serveStaticFile(response, pathname, publicDirectory) {
  let decodedPath;

  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    return false;
  }

  const requestedPath = decodedPath === '/' ? '/index.html' : decodedPath;

  const publicRoot = path.resolve(publicDirectory);
  const filePath = path.resolve(publicRoot, `.${requestedPath}`);
  const relativePath = path.relative(publicRoot, filePath);

  // Reject paths that escape the public directory.
  if (
    relativePath.startsWith('..') ||
    path.isAbsolute(relativePath)
  ) {
    return false;
  }

  try {
    const content = await readFile(filePath);
    const extension = path.extname(filePath).toLowerCase();

    response.writeHead(200, {
      'Content-Type': CONTENT_TYPES[extension] ?? 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
    });

    response.end(content);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'EISDIR') {
      return false;
    }

    throw error;
  }
}

export function createApp({
  router,
  publicDirectory = defaultPublicDirectory,
}) {
  return createServer(async (request, response) => {
    try {
      const requestUrl = new URL(
        request.url,
        `http://${request.headers.host ?? 'localhost'}`
      );

      const pathname = requestUrl.pathname;

      if (pathname === '/health' && request.method === 'GET') {
        return sendJson(response, 200, { status: 'ok' });
      }

      const matchedRoute = router?.match(request.method, pathname);

      if (matchedRoute) {
        const body = ['POST', 'PUT', 'PATCH'].includes(request.method)
          ? await readJson(request)
          : {};

        const result = await matchedRoute.handler({
          request,
          response,
          params: matchedRoute.params,
          query: Object.fromEntries(requestUrl.searchParams),
          body,
        });

        if (!response.writableEnded) {
          sendJson(response, response.statusCode || 200, result ?? {});
        }

        return;
      }

      if (pathname.startsWith('/api/')) {
        return sendJson(response, 404, {
          error: {
            code: 'NOT_FOUND',
            message: 'API route not found',
          },
        });
      }

      if (request.method === 'GET') {
        const served = await serveStaticFile(
          response,
          pathname,
          publicDirectory
        );

        if (served) return;
      }

      return sendJson(response, 404, {
        error: {
          code: 'NOT_FOUND',
          message: 'Resource not found',
        },
      });
    } catch (error) {
      if (response.writableEnded) return;

      const knownError = error instanceof DomainError;

      const STATUS_CODES = {
        BAD_JSON: 400,
        BAD_REQUEST: 400,
        VALIDATION: 400,
        INVALID_STATE: 400,
        INVALID_TRANSITION: 400,
        PAYMENT_DECLINED: 402,
        UNAUTHENTICATED: 401,
        FORBIDDEN: 403,
        NOT_FOUND: 404,
        SOLD_OUT: 409,
        INVALID_CREDENTIALS: 401,
        EMAIL_TAKEN: 409,
        PAYLOAD_TOO_LARGE: 413,
      };

      const statusCode = knownError
        ? STATUS_CODES[error.code] ?? 400
        : 500;

      sendJson(response, statusCode, {
        error: {
          code: knownError ? error.code : 'INTERNAL_ERROR',
          message: knownError
            ? error.message
            : 'An unexpected error occurred',
        },
      });
    }
  });
}
