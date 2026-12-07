import type { Express, RequestHandler, Router } from 'express';

/**
 * Mounts a router and remembers its fixed mount pattern (e.g. `/api/users/:userId/plans`) for the error handler:
 * Express resets `req.baseUrl` before an error handler runs, so without this the log would only show the
 * router-relative route. Use it for every `use(path, router)`; nested mounts add up. When the router passes the
 * request on without an error (nothing in it matched), the previous mount path is put back.
 */
export function mountRouter(parent: Express | Router, path: string, router: Router): void {
  const callRouter: RequestHandler = (req, res, next) => {
    const previous = res.locals.mountPath as string | undefined;
    res.locals.mountPath = `${previous ?? ''}${path}`;
    router(req, res, (err?: unknown) => {
      // next('router') and next('route') call back with a string, not an error
      if (err == null || err === 'router' || err === 'route') res.locals.mountPath = previous;
      next(err);
    });
  };
  (parent as Router).use(path, callRouter);
}
