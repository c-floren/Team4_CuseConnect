
import { Link, NavLink } from 'react-router-dom';
import logo from '../assets/cuseconnect-logo.png';
import { useAuth } from '../features/auth/context/AuthContext.jsx';
import styles from './Sidebar.module.css';

/**
 * Pages without a `to` aren't built yet.
 * They render as plain text rather than links.
 */

const navItems = [
  { label: 'Home', to: '/', end: true },
  { label: 'Events', to: '/events' },
  { label: 'Saved Orgs', to: '/saved' },
  { label: 'Quiz', to: '/quiz' },
  { label: 'My Matches', to: '/results' },
  { label: 'Forms', to: '/forms' },
  { label: 'Start a Club', to: '/start-a-club' },
  { label: 'Manage Clubs', to: '/manage-clubs', staffOnly: true },
  { label: 'Friends' },
];

export default function Sidebar() {
  const { isStaff } = useAuth();
  const visibleItems = navItems.filter((item) => !item.staffOnly || isStaff);

  return (
    <aside className={styles.sidebar}>
      <Link className={styles.brand} to="/">
        <img className={styles.logo} src={logo} alt="CuseConnect home" />
      </Link>

      <nav aria-label="Main">
        <ul className={styles.navList}>
          {visibleItems.map(({ label, to, end }) => (
            <li key={label} className={to ? undefined : styles.unbuilt}>
              {to ? (
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    isActive
                      ? `${styles.navItem} ${styles.active}`
                      : styles.navItem
                  }
                >
                  {label}
                </NavLink>
              ) : (
                <span className={`${styles.navItem} ${styles.disabled}`}>
                  {label}
                  <span className={styles.soon}>Soon</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
