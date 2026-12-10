import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { lazyPage } from '../lazyPage.tsx';

const SignInPage = lazyPage(() => import('./SignInPage.tsx'), 'SignInPage');
const SignUpPage = lazyPage(() => import('./SignUpPage.tsx'), 'SignUpPage');

// AU-1, AU-2
export const routes: AreaRoutes = {
  guest: [
    { path: paths.signIn, element: <SignInPage /> },
    { path: paths.signUp, element: <SignUpPage /> },
  ],
};
