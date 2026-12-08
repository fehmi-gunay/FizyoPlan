import { createBrowserRouter } from 'react-router';
import { NotFoundPage } from './pages/GeErrorPages.tsx';
import { SignInPage } from './pages/auth/SignInPage.tsx';
import { SignUpPage } from './pages/auth/SignUpPage.tsx';
import { SurveyPage } from './pages/survey/SurveyPage.tsx';
import { RootErrorPage, RouteErrorPage } from './pages/RouteErrorPage.tsx';
import { TodayPlaceholderPage } from './pages/TodayPlaceholderPage.tsx';
import { paths } from './routes.ts';
import { GuestOnly, PanelHomeRedirect, RequireRole, SessionShell } from './session/guards.tsx';
import { PanelShell } from './shell/PanelShell.tsx';
import { RootLayout } from './shell/RootLayout.tsx';
import { UserShell } from './shell/UserShell.tsx';

// Admin-only panel pages not built yet: an admin sees GE-2 "Bulunamadı", an expert GE-2 "izin yok" (KAPSAM § 4.3 K-2).
// The package that builds a page replaces its entry here.
const adminPaths = [paths.panel.overview, paths.panel.users, paths.panel.loginLogs, paths.panel.statistics];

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
            children: [
              { path: paths.signIn, element: <SignInPage /> },
              { path: paths.signUp, element: <SignUpPage /> },
            ],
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
                  {
                    element: <RequireRole allow={['admin']} nested />,
                    children: adminPaths.map((path) => ({ path, element: <NotFoundPage shell="panel" /> })),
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
                  { index: true, element: <TodayPlaceholderPage /> },
                  { path: paths.survey, element: <SurveyPage /> },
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
            children: [{ path: '*', element: <NotFoundPage /> }],
          },
        ],
      },
    ],
  },
]);
