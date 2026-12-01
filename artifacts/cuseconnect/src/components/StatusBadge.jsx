import styles from './StatusBadge.module.css';

const LABELS = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' };

/** Review status of a submitted request. */
export default function StatusBadge({ status }) {
  return <span className={`${styles.badge} ${styles[status] ?? ''}`}>{LABELS[status] ?? status}</span>;
}
