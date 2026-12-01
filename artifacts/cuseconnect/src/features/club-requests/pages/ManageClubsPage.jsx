import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../../../components/StatusBadge.jsx';
import { useAuth } from '../../auth/context/AuthContext.jsx';
import { loadAllFundingRequests, reviewFundingRequest } from '../../forms/data/submissions.js';
import { categoryLabel } from '../../organizations/data/clubCategories.js';
import { loadAllClubRequests, reviewClubRequest } from '../data/clubRequests.js';
import styles from './ManageClubsPage.module.css';

const money = (n) => `$${Number(n).toFixed(2)}`;

/**
 * Staff review queue. Approving a club request adds the club to `clubs`, so it
 * shows on Explore Clubs and in quiz matches. Staff accounts are rows in the
 * `staff` table (see supabase/setup.sql).
 */
export default function ManageClubsPage() {
  const { isStaff } = useAuth();
  const [clubRequests, setClubRequests] = useState(null);
  const [fundingRequests, setFundingRequests] = useState(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(() => {
    Promise.all([loadAllClubRequests(), loadAllFundingRequests()])
      .then(([clubs, funding]) => {
        setClubRequests(clubs);
        setFundingRequests(funding);
      })
      .catch((err) => {
        console.error('Loading requests failed:', err);
        setError("We couldn't load requests right now. Try refreshing the page.");
      });
  }, []);

  useEffect(() => {
    if (isStaff) load();
  }, [isStaff, load]);

  async function review(kind, id, approve) {
    setError('');
    setBusyId(`${kind}-${id}`);
    try {
      await (kind === 'club' ? reviewClubRequest(id, approve) : reviewFundingRequest(id, approve));
      load();
    } catch (err) {
      console.error('Review failed:', err);
      setError("That didn't save. It may have been reviewed already. Try refreshing.");
    } finally {
      setBusyId(null);
    }
  }

  if (!isStaff) {
    return (
      <main className={styles.page}>
        <div className={styles.content}>
          <h1 className={styles.title}>Manage Clubs</h1>
          <p className={styles.subtitle}>
            This page is for staff. To start a club, use{' '}
            <Link to="/start-a-club">Start a Club</Link>.
          </p>
        </div>
      </main>
    );
  }

  const actions = (kind, item, name) =>
    item.status === 'pending' && (
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.approve}
          aria-label={`Approve ${name}`}
          disabled={busyId === `${kind}-${item.id}`}
          onClick={() => review(kind, item.id, true)}
        >
          Approve
        </button>
        <button
          type="button"
          className={styles.reject}
          aria-label={`Reject ${name}`}
          disabled={busyId === `${kind}-${item.id}`}
          onClick={() => review(kind, item.id, false)}
        >
          Reject
        </button>
      </div>
    );

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <h1 className={styles.title}>Manage Clubs</h1>
        <p className={styles.subtitle}>
          Approved clubs are added to Explore Clubs right away.
        </p>

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        <section className={styles.section} aria-labelledby="clubRequestsHeading">
          <h2 className={styles.sectionTitle} id="clubRequestsHeading">
            Club requests{' '}
            <span className={styles.count}>
              ({(clubRequests ?? []).filter((r) => r.status === 'pending').length} pending)
            </span>
          </h2>
          {!clubRequests ? (
            <p className={styles.empty} role="status">
              Loading…
            </p>
          ) : clubRequests.length === 0 ? (
            <p className={styles.empty}>No club requests yet.</p>
          ) : (
            <ul className={styles.list}>
              {clubRequests.map((club) => (
                <li key={club.id}>
                  <article className={styles.card}>
                    <div className={styles.cardText}>
                      <h3 className={styles.name}>
                        {club.name} <StatusBadge status={club.status} />
                      </h3>
                      <p className={styles.description}>{club.description}</p>
                      <p className={styles.meta}>
                        {[
                          categoryLabel(club.category),
                          `Advisor: ${club.advisor}`,
                          club.contact_email,
                          `${club.leadership?.length ?? 0} leaders`,
                          club.constitution_name && `Constitution: ${club.constitution_name}`,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    {actions('club', club, club.name)}
                  </article>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={styles.section} aria-labelledby="fundingRequestsHeading">
          <h2 className={styles.sectionTitle} id="fundingRequestsHeading">
            Funding requests{' '}
            <span className={styles.count}>
              ({(fundingRequests ?? []).filter((r) => r.status === 'pending').length} pending)
            </span>
          </h2>
          {!fundingRequests ? (
            <p className={styles.empty} role="status">
              Loading…
            </p>
          ) : fundingRequests.length === 0 ? (
            <p className={styles.empty}>No funding requests yet.</p>
          ) : (
            <ul className={styles.list}>
              {fundingRequests.map((request) => (
                <li key={request.id}>
                  <article className={styles.card}>
                    <div className={styles.cardText}>
                      <h3 className={styles.name}>
                        {request.event_name} · {money(request.total)}{' '}
                        <StatusBadge status={request.status} />
                      </h3>
                      <p className={styles.meta}>
                        {[
                          request.club?.name,
                          request.purpose,
                          `Needed by ${request.needed_by}`,
                          `${request.requester_name} (${request.email})`,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    {actions('funding', request, `funding for ${request.event_name}`)}
                  </article>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
