import { RouterProvider as AriaRouterProvider } from 'react-aria-components';
import { Outlet, useHref, useNavigate } from 'react-router';
import { AppToastRegion } from '../components/ToastRegion.tsx';
import { RouteFocus } from './RouteFocus.tsx';

// Root of every route: react-aria links navigate through React Router (no full page load), the toast region and
// the focus rule live here once.
export function RootLayout() {
  const navigate = useNavigate();
  return (
    <AriaRouterProvider navigate={(to, options) => void navigate(to, options)} useHref={useHref}>
      <RouteFocus />
      <Outlet />
      <AppToastRegion />
    </AriaRouterProvider>
  );
}
