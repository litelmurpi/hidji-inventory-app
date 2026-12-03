import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getHomePathByRole, useAuthStore } from '../../store/authStore';

export default function ProtectedRoute({ allowedRoles = [] }) {
  const location = useLocation();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);

  if (!token || !user?.role) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomePathByRole(user.role)} replace />;
  }

  return <Outlet />;
}
