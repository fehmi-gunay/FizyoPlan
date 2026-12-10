import type { RouteObject } from 'react-router';

// The routes of one page area (`pages/<area>/routes.tsx` exports one `routes: AreaRoutes`), by the shell they live
// in. `router.tsx` imports every area and spreads each slot into its place; it keeps the guards and the shells.
// Addresses come from `paths` in `routes.ts` (use full addresses, e.g. `path: paths.plan`).
export interface AreaRoutes {
  // AU-1, AU-2 and the like: signed-out pages (a signed-in user is sent on), in the signed-out top bar
  guest?: RouteObject[];
  // Pages of the `user` role in the user shell (an `index: true` route is the user's home)
  user?: RouteObject[];
  // Pages of `expert` and `admin` in the panel shell (full addresses under /panel)
  panel?: RouteObject[];
  // Admin-only panel pages: a page registered here replaces its GE-2 placeholder in the router
  admin?: RouteObject[];
  // Pages every visitor may open, drawn in the shell of whoever looks at them (LA-1, AU-6)
  public?: RouteObject[];
}
