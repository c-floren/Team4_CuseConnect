import { useEffect, useState } from 'react';
import StatusBadge from '../../../components/StatusBadge.jsx';
import { useAuth } from '../../auth/context/AuthContext.jsx';
import { loadMyFundingRequests } from '../data/submissions.js';
import styles from './MySubmissions.module.css';

const money = (n) => `$${Number(n).toFixed(2)}`;

/** The signed-in student's funding requests and where each one stands. */
export default function MySubmissions() {
  const { user } = useAuth();
  const [requests, setRequests] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!user?.id) return undefined;
    let active = true;
    loadMyFundingRequests(user.id)
      .then((data) => active && setRequests(data))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [user?.id]);

  return (
    <section className={styles.section} aria-labelledby="mySubmissionsHeading">
      <h2 className={styles.title} id="mySubmissionsHeading">
        Your submissions
      </h2>

      {failed ? (
        <p className={styles.muted} role="alert">
          We couldn't load your submissions right now.
        </p>
      ) : !requests ? (
        <p className={styles.muted} role="status">
          Loading…
        </p>
      ) : requests.length === 0 ? (
        <p className={styles.muted}>You haven't submitted any funding requests yet.</p>
      ) : (
        <ul className={styles.list}>
          {requests.map((request) => (
            <li key={request.id} className={styles.row}>
              <div>
                <p className={styles.name}>
                  Funding: {request.event_name}
                  {request.club?.name && ` · ${request.club.name}`}
                </p>
                <p className={styles.meta}>
                  {money(request.total)} · needed by{' '}
                  {new Date(`${request.needed_by}T00:00`).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                  })}
                </p>
              </div>
              <StatusBadge status={request.status} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
