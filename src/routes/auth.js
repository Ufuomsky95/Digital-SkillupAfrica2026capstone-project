import { requireUser } from '../http/guards.js';

export function registerAuthRoutes(router, authService, tokenSecret) {
  router.post('/api/auth/signup', async ({ body, response }) => {
    const result = await authService.signup(body);

    response.statusCode = 201;

    return result;
  });

  router.post('/api/auth/login', async ({ body }) => {
    return authService.login(body);
  });

  router.get('/api/auth/me', async ({ request }) => {
    const user = requireUser(request, tokenSecret);

    return authService.getCurrentUser(user.id);
  });

  return router;
}
