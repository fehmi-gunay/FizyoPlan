import type { AreaRoutes } from '../areaRoutes.ts';
import { TodayPage } from './TodayPage.tsx';

// TD-1 "Bugün": the user's home (ekranlar.md § 4)
export const routes: AreaRoutes = {
  user: [{ index: true, element: <TodayPage /> }],
};
