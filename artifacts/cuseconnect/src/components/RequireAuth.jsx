import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../features/auth/context/AuthContext.jsx';

/**
 * Guards every page inside the app shell. Logged-out visitors go to /login,
 * which sends them back to the page they asked for after signing in.
 */
export default function RequireAuth() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <p role="status" style={{ padding: 'var(--space-6)', textAlign: 'center' }}>
        Loading…
      </p>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
