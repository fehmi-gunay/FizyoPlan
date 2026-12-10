import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { ProgressPage } from './ProgressPage.tsx';

// PR-1 "İlerleme"
export const routes: AreaRoutes = {
  user: [{ path: paths.progress, element: <ProgressPage /> }],
};
