import type { AreaRoutes } from '../areaRoutes.ts';
import { paths } from '../../routes.ts';
import { lazyPage } from '../lazyPage.tsx';

const PlanReviewPage = lazyPage(() => import('./PlanReviewPage.tsx'), 'PlanReviewPage');
const PlansPage = lazyPage(() => import('./PlansPage.tsx'), 'PlansPage');

// Routes of the "panel-review" area: XP-1 "Planlar" and XP-2 "Plan inceleme" in the panel shell (expert and admin).
export const routes: AreaRoutes = {
  panel: [
    { path: paths.panel.plans, element: <PlansPage /> },
    { path: paths.panel.planReview, element: <PlanReviewPage /> },
  ],
};
