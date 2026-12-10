import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { SignInPage } from './SignInPage.tsx';
import { SignUpPage } from './SignUpPage.tsx';

// AU-1, AU-2
export const routes: AreaRoutes = {
  guest: [
    { path: paths.signIn, element: <SignInPage /> },
    { path: paths.signUp, element: <SignUpPage /> },
  ],
};
