import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { lazyPage } from '../lazyPage.tsx';

const SurveyPage = lazyPage(() => import('./SurveyPage.tsx'), 'SurveyPage');

// SV-1
export const routes: AreaRoutes = {
  user: [{ path: paths.survey, element: <SurveyPage /> }],
};
