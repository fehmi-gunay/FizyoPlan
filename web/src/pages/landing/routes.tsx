import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { lazyPage } from '../lazyPage.tsx';

const LandingPage = lazyPage(() => import('./LandingPage.tsx'), 'LandingPage');
const LegalPage = lazyPage(() => import('./LegalPage.tsx'), 'LegalPage');

// LA-1 and AU-6: open to everybody, drawn in the shell of whoever looks (signed-out bar, user shell, panel shell)
export const routes: AreaRoutes = {
  public: [
    { path: paths.landing, element: <LandingPage /> },
    { path: paths.legal, element: <LegalPage /> },
  ],
};
