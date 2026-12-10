import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { SurveyPage } from './SurveyPage.tsx';

// SV-1
export const routes: AreaRoutes = {
  user: [{ path: paths.survey, element: <SurveyPage /> }],
};
