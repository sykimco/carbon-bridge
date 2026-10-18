import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { routeForRole, useAuth, type UserRole } from './AuthContext';

export function ProtectedRoute({ role }: { role: UserRole }) {
  const { user, previewRole } = useAuth();
  const location = useLocation();

  if (user) {
    return user.role === role ? <Outlet /> : <Navigate to={routeForRole(user.role)} replace />;
  }

  if (import.meta.env.DEV && previewRole === role) return <Outlet />;

  return <Navigate to="/login" replace state={{ from: location.pathname }} />;
}
