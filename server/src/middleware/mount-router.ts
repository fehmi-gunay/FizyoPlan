import type { Express, RequestHandler, Router } from 'express';

/**
 * Mounts a router and remembers its fixed mount pattern (e.g. `/api/users/:userId/plans`) for the error handler:
 * Express resets `req.baseUrl` before an error handler runs, so without this the log would only show the
 * router-relative route. Use it for every `use(path, router)`; nested mounts add up.
 */
export function mountRouter(parent: Express | Router, path: string, router: Router): void {
  const rememberMountPath: RequestHandler = (_req, res, next) => {
    res.locals.mountPath = `${(res.locals.mountPath as string | undefined) ?? ''}${path}`;
    next();
  };
  (parent as Router).use(path, rememberMountPath, router);
}
