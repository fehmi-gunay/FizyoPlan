import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { SusPage } from './SusPage.tsx';

// SU-1 "Kullanılabilirlik anketi" (the `user` role only; no menu item is selected on it). The offer card of TD-1 is
// `SusOfferCard`, drawn by the Today page's slot.
export const routes: AreaRoutes = {
  user: [{ path: paths.sus, element: <SusPage /> }],
};
