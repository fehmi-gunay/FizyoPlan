import { createBrowserRouter, type RouteObject } from 'react-router';
import { NotFoundPage } from './pages/GeErrorPages.tsx';
import type { AreaRoutes } from './pages/areaRoutes.ts';
import { routes as admin } from './pages/admin/routes.tsx';
import { routes as auth } from './pages/auth/routes.tsx';
import { routes as exerciseDay } from './pages/exercise-day/routes.tsx';
import { routes as landing } from './pages/landing/routes.tsx';
import { routes as panelExercises } from './pages/panel-exercises/routes.tsx';
import { routes as panelReview } from './pages/panel-review/routes.tsx';
import { routes as panelRules } from './pages/panel-rules/routes.tsx';
import { routes as passwordReset } from './pages/password-reset/routes.tsx';
import { routes as plan } from './pages/plan/routes.tsx';
import { routes as profile } from './pages/profile/routes.tsx';
import { routes as progress } from './pages/progress/routes.tsx';
import { routes as reassessment } from './pages/reassessment/routes.tsx';
import { RootErrorPage, RouteErrorPage } from './pages/RouteErrorPage.tsx';
import { routes as statistics } from './pages/statistics/routes.tsx';
import { routes as survey } from './pages/survey/routes.tsx';
import { routes as sus } from './pages/sus/routes.tsx';
import { routes as today } from './pages/today/routes.tsx';
import { paths } from './routes.ts';
import { GuestOnly, PanelHomeRedirect, RequireRole, SessionShell } from './session/guards.tsx';
import { PanelShell } from './shell/PanelShell.tsx';
import { RootLayout } from './shell/RootLayout.tsx';
import { UserShell } from './shell/UserShell.tsx';

// Every page area owns `pages/<area>/routes.tsx`; a package adds its pages there and never edits this file.
const areas: readonly AreaRoutes[] = [
  auth,
  today,
  survey,
  plan,
  exerciseDay,
  reassessment,
  progress,
  passwordReset,
  profile,
  sus,
  panelReview,
  panelExercises,
  panelRules,
  admin,
  statistics,
  landing,
];

function collect(slot: keyof AreaRoutes): RouteObject[] {
  return areas.flatMap((area) => area[slot] ?? []);
}

// Admin-only panel pages: an admin sees GE-2 "Bulunamadı", an expert GE-2 "izin yok" (KAPSAM § 4.3 K-2) at an address
// nobody built yet. A page registered in an area's `admin` slot replaces the placeholder of its address.
const adminPaths = [
  paths.panel.overview,
  paths.panel.users,
  paths.panel.expertNew,
  paths.panel.expertDetail,
  paths.panel.loginLogs,
  paths.panel.statistics,
];
const adminPages = collect('admin');

// Dev only: the placeholder replacement and the one-owner-per-address rule match on full addresses, so say it loudly
// when an area breaks that (a relative path, no path, or two areas on one address).
if (import.meta.env.DEV) {
  const seen = new Map<string, number>();
  for (const slot of ['guest', 'user', 'panel', 'admin', 'public'] as const) {
    for (const route of collect(slot)) {
      if (route.path === undefined) continue;
      seen.set(route.path, (seen.get(route.path) ?? 0) + 1);
      if (slot === 'admin' && !route.path.startsWith('/')) {
        console.error(`[router] admin route "${route.path}" must be a full address (use paths.panel.*)`);
      }
    }
  }
  for (const [path, count] of seen) {
    if (count > 1) console.error(`[router] address "${path}" is registered by ${count} area modules`);
  }
  for (const route of adminPages) {
    if (route.path === undefined) console.error('[router] an admin route has no path; it cannot replace a placeholder');
  }
}

const builtAdminPaths = new Set(adminPages.map((route) => route.path));
const adminPlaceholders: RouteObject[] = adminPaths
  .filter((path) => !builtAdminPaths.has(path))
  .map((path) => ({ path, element: <NotFoundPage shell="panel" /> }));

// One package adds the routes of its own pages; an address nobody routed yet shows GE-2 "Not found".
// Guards (KAPSAM § 4.3 K-2): signed-out → /giris, `user` on user pages, `expert` / `admin` on panel pages, `admin`
// on admin-only pages; the server checks every request again.
export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <RootErrorPage />,
    children: [
      // AU-1, AU-2: the signed-out top bar; a signed-in user is sent on
      {
        element: <UserShell signedIn={false} />,
        children: [
          {
            element: <GuestOnly />,
            // A guest page that crashes (or whose chunk fails to load) shows the server-error box inside the shell
            errorElement: <RouteErrorPage />,
            children: collect('guest'),
          },
        ],
      },
      // Panel pages (expert, admin)
      {
        path: paths.panel.root,
        element: <RequireRole allow={['expert', 'admin']} />,
        children: [
          {
            element: <PanelShell />,
            // A page that crashes shows the server-error box inside the shell
            children: [
              {
                errorElement: <RouteErrorPage />,
                children: [
                  { index: true, element: <PanelHomeRedirect /> },
                  ...collect('panel'),
                  {
                    element: <RequireRole allow={['admin']} nested />,
                    children: [...adminPages, ...adminPlaceholders],
                  },
                  { path: '*', element: <NotFoundPage shell="panel" /> },
                ],
              },
            ],
          },
        ],
      },
      // User pages
      {
        element: <RequireRole allow={['user']} />,
        children: [
          {
            element: <UserShell signedIn />,
            children: [
              {
                errorElement: <RouteErrorPage />,
                children: [
                  ...collect('user'),
                ],
              },
            ],
          },
        ],
      },
      // Everything else: GE-2 "Bulunamadı" in the shell of whoever looks at it
      {
        element: <SessionShell />,
        children: [
          {
            errorElement: <RouteErrorPage />,
            children: [...collect('public'), { path: '*', element: <NotFoundPage /> }],
          },
        ],
      },
    ],
  },
]);
