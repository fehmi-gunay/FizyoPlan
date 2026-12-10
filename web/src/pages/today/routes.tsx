import type { AreaRoutes } from '../areaRoutes.ts';
import { TodayPlaceholderPage } from './TodayPlaceholderPage.tsx';

// TD-1: the user's home. TEMPORARY placeholder until İP-12b.
export const routes: AreaRoutes = {
  user: [{ index: true, element: <TodayPlaceholderPage /> }],
};
