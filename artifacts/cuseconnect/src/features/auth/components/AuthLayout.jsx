import logo from '../../../assets/cuseconnect-logo.png';
import styles from './AuthLayout.module.css';

/** Centered card with the logo, shared by the sign-in and register pages. */
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <img className={styles.logo} src={logo} alt="CuseConnect" />
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.subtitle}>{subtitle}</p>
        <div className={styles.form}>{children}</div>
        <p className={styles.footer}>{footer}</p>
      </div>
    </main>
  );
}
