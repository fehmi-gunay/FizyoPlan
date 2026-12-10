import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { lazyPage } from '../lazyPage.tsx';

const ExpertDetailPage = lazyPage(() => import('./ExpertDetailPage.tsx'), 'ExpertDetailPage');
const ExpertFormPage = lazyPage(() => import('./ExpertFormPage.tsx'), 'ExpertFormPage');
const LoginLogsPage = lazyPage(() => import('./LoginLogsPage.tsx'), 'LoginLogsPage');
const OverviewPage = lazyPage(() => import('./OverviewPage.tsx'), 'OverviewPage');
const SetPasswordPage = lazyPage(() => import('./SetPasswordPage.tsx'), 'SetPasswordPage');
const UsersPage = lazyPage(() => import('./UsersPage.tsx'), 'UsersPage');

// AD-1 to AD-4 (admin only, full addresses replace the GE-2 placeholders) and AU-5 (every signed-in visitor lands
// there while the temporary password stands; it draws its own bar, see `SessionShell`)
export const routes: AreaRoutes = {
  admin: [
    { path: paths.panel.overview, element: <OverviewPage /> },
    { path: paths.panel.users, element: <UsersPage /> },
    { path: paths.panel.expertNew, element: <ExpertFormPage /> },
    { path: paths.panel.expertDetail, element: <ExpertDetailPage /> },
    { path: paths.panel.loginLogs, element: <LoginLogsPage /> },
  ],
  public: [{ path: paths.firstSignIn, element: <SetPasswordPage /> }],
};
