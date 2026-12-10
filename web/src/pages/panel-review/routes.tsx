import type { AreaRoutes } from '../areaRoutes.ts';
import { paths } from '../../routes.ts';
import { PlanReviewPage } from './PlanReviewPage.tsx';
import { PlansPage } from './PlansPage.tsx';

// Routes of the "panel-review" area: XP-1 "Planlar" and XP-2 "Plan inceleme" in the panel shell (expert and admin).
export const routes: AreaRoutes = {
  panel: [
    { path: paths.panel.plans, element: <PlansPage /> },
    { path: paths.panel.planReview, element: <PlanReviewPage /> },
  ],
};
