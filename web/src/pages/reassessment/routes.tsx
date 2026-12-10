import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { lazyPage } from '../lazyPage.tsx';

const MyPlanPage = lazyPage(() => import('./MyPlanPage.tsx'), 'MyPlanPage');
const PastPlanPage = lazyPage(() => import('./PastPlanPage.tsx'), 'PastPlanPage');
const PlanSuspendedPage = lazyPage(() => import('./PlanSuspendedPage.tsx'), 'PlanSuspendedPage');
const ReassessPage = lazyPage(() => import('./ReassessPage.tsx'), 'ReassessPage');

// PL-5 "Planım" and PL-5f "Geçmiş plan", PL-6 "Plan askıda" and the reassessment result (İP-24b).
// `paths.planHistory` (/plan/gecmis) has no page of its own in the design: the list is on PL-5, so it is not routed.
export const routes: AreaRoutes = {
  user: [
    { path: paths.plan, element: <MyPlanPage /> },
    { path: paths.planHistoryDetail, element: <PastPlanPage /> },
    { path: paths.planSuspended, element: <PlanSuspendedPage /> },
    { path: paths.planReassess, element: <ReassessPage /> },
  ],
};
