import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { MyDataPage } from './MyDataPage.tsx';
import { ProfilePage } from './ProfilePage.tsx';
import { SettingsPage } from './SettingsPage.tsx';

// ST-1 Profil, ST-2a Ayarlar (user), ST-3 Verilerim ve hesap silme; ST-2b Ayarlar in the expert and admin panel
export const routes: AreaRoutes = {
  user: [
    { path: paths.profile, element: <ProfilePage /> },
    { path: paths.settings, element: <SettingsPage /> },
    { path: paths.myData, element: <MyDataPage /> },
  ],
  panel: [{ path: paths.panel.settings, element: <SettingsPage panel /> }],
};
