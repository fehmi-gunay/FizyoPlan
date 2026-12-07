import type { Express } from 'express';
import { createAuthRouter } from './auth/router.js';
import { mountRouter } from './middleware/mount-router.js';

/** Mounts every feature router of the real server (tests mount the ones they need through `AppDeps.routes`). */
export function mountRoutes(app: Express): void {
  mountRouter(app, '/api/auth', createAuthRouter({ now: () => new Date() }));
}
