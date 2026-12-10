import type { AreaRoutes } from '../areaRoutes.ts';
import { lazyPage } from '../lazyPage.tsx';

const TodayPage = lazyPage(() => import('./TodayPage.tsx'), 'TodayPage');

// TD-1 "Bugün": the user's home (ekranlar.md § 4)
export const routes: AreaRoutes = {
  user: [{ index: true, element: <TodayPage /> }],
};
