
export class Router {
  constructor() {
    this.routes = [];
  }

  add(method, pattern, handler) {
    const names = [];

    const segments = pattern.split('/').map((segment) => {
      if (segment.startsWith(':')) {
        names.push(segment.slice(1));
        return '([^/]+)';
      }

      return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    });

    const regex = new RegExp(`^${segments.join('/')}/?$`);

    this.routes.push({
      method: method.toUpperCase(),
      regex,
      names,
      handler,
    });
  }

  get(pattern, handler) {
    this.add('GET', pattern, handler);
  }

  post(pattern, handler) {
    this.add('POST', pattern, handler);
  }

  put(pattern, handler) {
    this.add('PUT', pattern, handler);
  }

  delete(pattern, handler) {
    this.add('DELETE', pattern, handler);
  }

  match(method, pathname) {
    for (const route of this.routes) {
      if (route.method !== method.toUpperCase()) continue;

      const result = pathname.match(route.regex);
      if (!result) continue;

      const params = {};

      route.names.forEach((name, index) => {
        params[name] = decodeURIComponent(result[index + 1]);
      });

      return {
        handler: route.handler,
        params,
      };
    }

    return null;
  }
}
