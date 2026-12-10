import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { lazyPage } from '../lazyPage.tsx';

const PlanCreatePage = lazyPage(() => import('./PlanCreatePage.tsx'), 'PlanCreatePage');
const PlanPreviewPage = lazyPage(() => import('./PlanPreviewPage.tsx'), 'PlanPreviewPage');

// PL-1 … PL-3 (one address: the waiting block and its results) and PL-4. PL-5 and PL-6 belong to the reassessment area.
export const routes: AreaRoutes = {
  user: [
    { path: paths.planCreate, element: <PlanCreatePage /> },
    { path: paths.planPreview, element: <PlanPreviewPage /> },
  ],
};
