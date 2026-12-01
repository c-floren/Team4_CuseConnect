import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/context/AuthContext.jsx';
import DemoBanner from './DemoBanner.jsx';
import Sidebar from './Sidebar.jsx';
import styles from './AppLayout.module.css';

/**
 * The shell every page shares. React Router renders the current page into
 * <Outlet />, so the sidebar and top bar stay mounted between pages.
 */
export default function AppLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const initials = (user?.email ?? '?').slice(0, 2).toUpperCase();

  async function handleSignOut() {
    try {
      await signOut();
    } finally {
      navigate('/login', { replace: true });
    }
  }

  return (
    <div className={styles.app}>
      <Sidebar />

      <div className={styles.main}>
        <DemoBanner />

        <header className={styles.topbar}>
          <button type="button" className={styles.signOut} onClick={handleSignOut}>
            Log out
          </button>
          <Link className={styles.avatar} to="/profile" aria-label="My profile">
            {initials}
          </Link>
        </header>

        <Outlet />
      </div>
    </div>
  );
}
