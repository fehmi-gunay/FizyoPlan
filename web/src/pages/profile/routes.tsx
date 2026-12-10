import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { lazyPage } from '../lazyPage.tsx';

const MyDataPage = lazyPage(() => import('./MyDataPage.tsx'), 'MyDataPage');
const ProfilePage = lazyPage(() => import('./ProfilePage.tsx'), 'ProfilePage');
const SettingsPage = lazyPage(() => import('./SettingsPage.tsx'), 'SettingsPage');

// ST-1 Profil, ST-2a Ayarlar (user), ST-3 Verilerim ve hesap silme; ST-2b Ayarlar in the expert and admin panel
export const routes: AreaRoutes = {
  user: [
    { path: paths.profile, element: <ProfilePage /> },
    { path: paths.settings, element: <SettingsPage /> },
    { path: paths.myData, element: <MyDataPage /> },
  ],
  panel: [{ path: paths.panel.settings, element: <SettingsPage panel /> }],
};
