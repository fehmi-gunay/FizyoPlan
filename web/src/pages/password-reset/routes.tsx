import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { lazyPage } from '../lazyPage.tsx';

const ResetConfirmPage = lazyPage(() => import('./ResetConfirmPage.tsx'), 'ResetConfirmPage');
const ResetRequestPage = lazyPage(() => import('./ResetRequestPage.tsx'), 'ResetRequestPage');

// Routes of the "password-reset" area: AU-3, AU-4 (AU-5 comes with İP-34b)
export const routes: AreaRoutes = {
  guest: [
    { path: paths.resetRequest, element: <ResetRequestPage /> },
    { path: paths.resetCode, element: <ResetConfirmPage /> },
  ],
};
