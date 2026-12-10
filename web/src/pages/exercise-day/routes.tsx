import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { lazyPage } from '../lazyPage.tsx';

const ExerciseDayPage = lazyPage(() => import('./ExerciseDayPage.tsx'), 'ExerciseDayPage');

// EX-1 "Egzersiz detayı ve video" with EX-2 "Nasıldı?" as its window (ekranlar.md § 10, § 11)
export const routes: AreaRoutes = {
  user: [{ path: paths.exerciseDetail, element: <ExerciseDayPage /> }],
};
