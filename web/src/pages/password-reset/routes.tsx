import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { ResetConfirmPage } from './ResetConfirmPage.tsx';
import { ResetRequestPage } from './ResetRequestPage.tsx';

// Routes of the "password-reset" area: AU-3, AU-4 (AU-5 comes with İP-34b)
export const routes: AreaRoutes = {
  guest: [
    { path: paths.resetRequest, element: <ResetRequestPage /> },
    { path: paths.resetCode, element: <ResetConfirmPage /> },
  ],
};
