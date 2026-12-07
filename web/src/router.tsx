import { createBrowserRouter, Navigate } from 'react-router';
import { NotFoundPage } from './pages/GeErrorPages.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { RouteErrorPage } from './pages/RouteErrorPage.tsx';
import { panelHome, paths } from './routes.ts';
import { placeholderSession } from './session/placeholderSession.ts';
import { PanelShell } from './shell/PanelShell.tsx';
import { RootLayout } from './shell/RootLayout.tsx';
import { UserShell } from './shell/UserShell.tsx';

// One package adds the routes of its own pages; an address nobody routed yet shows GE-2 "Not found".
// Route guards per role come in İP-07b.
export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        path: paths.panel.root,
        element: <PanelShell />,
        children: [
          { index: true, element: <Navigate to={panelHome(placeholderSession.panelRole)} replace /> },
          { path: '*', element: <NotFoundPage shell="panel" /> },
        ],
      },
      {
        element: <UserShell />,
        children: [
          { index: true, element: <HomePage /> },
          { path: '*', element: <NotFoundPage shell="user" /> },
        ],
      },
    ],
  },
]);
