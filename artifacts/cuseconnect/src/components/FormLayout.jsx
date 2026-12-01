import { Link } from 'react-router-dom';
import styles from './FormLayout.module.css';

/**
 * Page frame shared by every form (Event Request, Funding Request, Start a
 * Club): optional back link, title, subtitle, then the form itself.
 */
export default function FormLayout({ title, subtitle, backTo, backLabel, children }) {
  return (
    <main className={styles.page}>
      <div className={styles.content}>
        {backTo && (
          <Link className={styles.back} to={backTo}>
            ← {backLabel}
          </Link>
        )}
        <h1 className={styles.title}>{title}</h1>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        {children}
      </div>
    </main>
  );
}

/** One labelled form row. Styles the input, select or textarea inside it. */
export function Field({ label, htmlFor, required, hint, children }) {
  const LabelTag = htmlFor ? 'label' : 'span';
  return (
    <div className={styles.field}>
      <LabelTag className={styles.label} htmlFor={htmlFor}>
        {label}
        {required && (
          <span className={styles.required} aria-hidden="true">
            {' '}*
          </span>
        )}
        {hint && <span className={styles.hint}> {hint}</span>}
      </LabelTag>
      {children}
    </div>
  );
}

/** Submit button plus the error / success line under it. */
export function FormFooter({ submitLabel, submitting, error, success }) {
  return (
    <div className={styles.footer}>
      <button type="submit" className={styles.submit} disabled={submitting}>
        {submitting ? 'Submitting…' : submitLabel}
      </button>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className={styles.success} role="status">
          {success}
        </p>
      )}
    </div>
  );
}
