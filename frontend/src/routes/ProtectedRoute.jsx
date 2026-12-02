import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ROLE_HOME_PATHS } from '../utils/constants';

export function ProtectedRoute({ allowedRoles = null }) {
  const { user, isAuthenticated, initializing } = useAuth();

  if (initializing) {
    return <LoadingSpinner fullScreen label="Verifying session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const redirectPath = ROLE_HOME_PATHS[user.role] || '/login';
    return <Navigate to={redirectPath} replace />;
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { user, isAuthenticated, initializing } = useAuth();

  if (initializing) {
    return <LoadingSpinner fullScreen label="Loading application..." />;
  }

  if (isAuthenticated) {
    const redirectPath = ROLE_HOME_PATHS[user.role] || '/stores';
    return <Navigate to={redirectPath} replace />;
  }

  return <Outlet />;
}
