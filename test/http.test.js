
import test from 'node:test';
import assert from 'node:assert/strict';

import { Router } from '../src/http/router.js';
import { createApp } from '../src/http/app.js';

test('router matches a route and extracts URL parameters', () => {
  const router = new Router();

  router.get('/api/bookings/:reference', () => {});

  const result = router.match('GET', '/api/bookings/ABC123');

  assert.ok(result);
  assert.equal(result.params.reference, 'ABC123');
});

test('router does not match the wrong HTTP method', () => {
  const router = new Router();

  router.get('/api/events', () => {});

  assert.equal(router.match('POST', '/api/events'), null);
});

test('health endpoint returns HTTP 200 and status ok', async (t) => {
  const app = createApp({ router: new Router() });

  await new Promise((resolve) => app.listen(0, resolve));

  t.after(() => new Promise((resolve) => app.close(resolve)));

  const address = app.address();
  const response = await fetch(`http://127.0.0.1:${address.port}/health`);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: 'ok' });
});

test('unknown API route returns JSON 404', async (t) => {
  const app = createApp({ router: new Router() });

  await new Promise((resolve) => app.listen(0, resolve));

  t.after(() => new Promise((resolve) => app.close(resolve)));

  const address = app.address();
  const response = await fetch(`http://127.0.0.1:${address.port}/api/unknown`);

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), {
    error: {
      code: 'NOT_FOUND',
      message: 'API route not found',
    },
  });
});

test('invalid JSON returns HTTP 400', async (t) => {
  const router = new Router();

  router.post('/api/test', () => ({ success: true }));

  const app = createApp({ router });

  await new Promise((resolve) => app.listen(0, resolve));

  t.after(() => new Promise((resolve) => app.close(resolve)));

  const address = app.address();

  const response = await fetch(`http://127.0.0.1:${address.port}/api/test`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{invalid json}',
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: {
      code: 'BAD_JSON',
      message: 'Request body must contain valid JSON',
    },
  });
});
