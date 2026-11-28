import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { routeForRole, type UserRole } from '../features/auth/authApi';
import { useCurrentUser } from '../features/auth/authQueries';

export function ProtectedRoute({ role }: { role: UserRole }) {
  const { data: user, isPending, isError, refetch } = useCurrentUser();
  const location = useLocation();

  if (isPending) return null;
  if (isError) {
    return <div role="alert">로그인 상태를 확인할 수 없습니다. <button onClick={() => refetch()}>다시 시도</button></div>;
  }

  if (user) {
    return user.role === role ? <Outlet /> : <Navigate to={routeForRole(user.role)} replace />;
  }

  return <Navigate to="/login" replace state={{ from: location.pathname }} />;
}
