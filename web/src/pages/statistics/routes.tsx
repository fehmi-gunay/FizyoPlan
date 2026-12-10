import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { lazyPage } from '../lazyPage.tsx';

const StatisticsPage = lazyPage(() => import('./StatisticsPage.tsx'), 'StatisticsPage');

// AD-5 "İstatistik" (admin only; the full address replaces the GE-2 placeholder in the router)
export const routes: AreaRoutes = {
  admin: [{ path: paths.panel.statistics, element: <StatisticsPage /> }],
};
