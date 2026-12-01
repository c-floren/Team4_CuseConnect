
import { Link, NavLink } from 'react-router-dom';
import logo from '../assets/cuseconnect-logo.png';
import styles from './Sidebar.module.css';

/**
 * Pages without a `to` aren't built yet.
 * They render as plain text rather than links.
 */

const navItems = [
  { label: 'Home', to: '/', end: true },
  { label: 'Events', to: '/events' },
  { label: 'Saved Orgs', to: '/saved' },
  { label: 'Forms' },
  { label: 'Friends' },
  { label: 'Quiz', to: '/quiz' },
  { label: 'My Matches', to: '/results' },
];

export default function Sidebar() {
  return (
    <aside className={styles.sidebar}>
      <Link className={styles.brand} to="/">
        <img className={styles.logo} src={logo} alt="CuseConnect home" />
      </Link>

      <nav aria-label="Main">
        <ul className={styles.navList}>
          {navItems.map(({ label, to, end }) => (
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
