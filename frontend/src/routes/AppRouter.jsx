import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute, PublicOnlyRoute } from './ProtectedRoute';
import { useAuth } from '../hooks/useAuth';
import { ROLES, ROLE_HOME_PATHS } from '../utils/constants';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { ManageStoresPage } from '../pages/admin/ManageStoresPage';
import { ManageUsersPage } from '../pages/admin/ManageUsersPage';
import { AddStorePage } from '../pages/admin/AddStorePage';
import { AddUserPage } from '../pages/admin/AddUserPage';
import { StoreDirectoryPage } from '../pages/user/StoreDirectoryPage';
import { OwnerDashboardPage } from '../pages/owner/OwnerDashboardPage';
import { AccountSettingsPage } from '../pages/shared/AccountSettingsPage';
import { NotFoundPage } from '../pages/shared/NotFoundPage';

function RootRedirect() {
  const { user, isAuthenticated, initializing } = useAuth();
  if (initializing) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={ROLE_HOME_PATHS[user.role] || '/login'} replace />;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RootRedirect />} />

        {/* Public Auth Routes */}
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        {/* System Administrator Routes */}
        <Route element={<ProtectedRoute allowedRoles={[ROLES.SYSTEM_ADMIN]} />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/stores" element={<ManageStoresPage />} />
          <Route path="/admin/stores/new" element={<AddStorePage />} />
          <Route path="/admin/users" element={<ManageUsersPage />} />
          <Route path="/admin/users/new" element={<AddUserPage />} />
          <Route path="/admin/settings" element={<AccountSettingsPage />} />
        </Route>

        {/* Normal User Routes */}
        <Route element={<ProtectedRoute allowedRoles={[ROLES.NORMAL_USER]} />}>
          <Route path="/stores" element={<StoreDirectoryPage />} />
          <Route path="/stores/settings" element={<AccountSettingsPage />} />
        </Route>

        {/* Store Owner Routes */}
        <Route element={<ProtectedRoute allowedRoles={[ROLES.STORE_OWNER]} />}>
          <Route path="/owner" element={<OwnerDashboardPage />} />
          <Route path="/owner/settings" element={<AccountSettingsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
