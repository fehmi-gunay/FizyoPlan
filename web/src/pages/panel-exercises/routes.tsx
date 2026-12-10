import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { lazyPage } from '../lazyPage.tsx';

const ExerciseDetailPage = lazyPage(() => import('./ExerciseDetailPage.tsx'), 'ExerciseDetailPage');
const ExerciseFormPage = lazyPage(() => import('./ExerciseFormPage.tsx'), 'ExerciseFormPage');
const ExerciseListPage = lazyPage(() => import('./ExerciseListPage.tsx'), 'ExerciseListPage');

// XP-3 list, XP-4 form (new and edit), XP-7 detail. Expert and admin (the panel shell); the server checks the role again.
export const routes: AreaRoutes = {
  panel: [
    { path: paths.panel.exercises, element: <ExerciseListPage /> },
    { path: paths.panel.exerciseNew, element: <ExerciseFormPage mode="new" /> },
    { path: paths.panel.exerciseDetail, element: <ExerciseDetailPage /> },
    { path: paths.panel.exerciseEdit, element: <ExerciseFormPage mode="edit" /> },
  ],
};
