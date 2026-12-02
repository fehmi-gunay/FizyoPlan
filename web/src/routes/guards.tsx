import { Navigate, Outlet, useLocation } from 'react-router';
import { LoadingState } from '../components/ui';
import { useAuth } from '../context/useAuth';
import type { Role } from '../types/api';

// Sends a logged-out user to /giris and brings them back to the original page afterwards.
export function RequireAuth({ roles }: { roles?: Role[] }) {
  const { user, status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <LoadingState label="Oturum kontrol ediliyor…" />;
  if (!user) return <Navigate to="/giris" replace state={{ from: location.pathname + location.search }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <Outlet />;
}

// A logged-in user should not see the login/register page
export function GuestOnly() {
  const { user, status } = useAuth();
  if (status === 'loading') return <LoadingState label="Oturum kontrol ediliyor…" />;
  if (user) return <Navigate to="/" replace />;
  return <Outlet />;
}
