import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { ExpertDetailPage } from './ExpertDetailPage.tsx';
import { ExpertFormPage } from './ExpertFormPage.tsx';
import { LoginLogsPage } from './LoginLogsPage.tsx';
import { OverviewPage } from './OverviewPage.tsx';
import { SetPasswordPage } from './SetPasswordPage.tsx';
import { UsersPage } from './UsersPage.tsx';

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
