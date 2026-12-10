import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { lazyPage } from '../lazyPage.tsx';

const ProgressPage = lazyPage(() => import('./ProgressPage.tsx'), 'ProgressPage');

// PR-1 "İlerleme"
export const routes: AreaRoutes = {
  user: [{ path: paths.progress, element: <ProgressPage /> }],
};
