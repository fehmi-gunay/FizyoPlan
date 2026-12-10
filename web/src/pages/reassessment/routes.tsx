import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { MyPlanPage } from './MyPlanPage.tsx';
import { PastPlanPage } from './PastPlanPage.tsx';
import { PlanSuspendedPage } from './PlanSuspendedPage.tsx';
import { ReassessPage } from './ReassessPage.tsx';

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
