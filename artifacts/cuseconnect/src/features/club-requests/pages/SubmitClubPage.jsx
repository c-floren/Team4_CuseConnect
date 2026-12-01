import { useCallback, useEffect, useState } from 'react';
import FormLayout, { Field, FormFooter } from '../../../components/FormLayout.jsx';
import StatusBadge from '../../../components/StatusBadge.jsx';
import { useAuth } from '../../auth/context/AuthContext.jsx';
import { categoryLabel, clubCategories } from '../../organizations/data/clubCategories.js';
import { loadMyClubRequests, submitClubRequest } from '../data/clubRequests.js';
import styles from './SubmitClubPage.module.css';

const MIN_LEADERS = 3;
const MAX_FILE_BYTES = 2 * 1024 * 1024;

let nextLeaderId = 1;
const newLeader = () => ({ id: nextLeaderId++, name: '', email: '' });
const startingLeaders = () => Array.from({ length: MIN_LEADERS }, newLeader);

export default function SubmitClubPage() {
  const [leaders, setLeaders] = useState(startingLeaders);
  const [constitution, setConstitution] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();
  const [myRequests, setMyRequests] = useState(null);

  const refreshMyRequests = useCallback(() => {
    if (!user?.id) return;
    loadMyClubRequests(user.id)
      .then(setMyRequests)
      .catch(() => setMyRequests([]));
  }, [user?.id]);

  useEffect(refreshMyRequests, [refreshMyRequests]);

  function updateLeader(id, field, value) {
    setLeaders((current) => current.map((l) => (l.id === id ? { ...l, [field]: value } : l)));
  }

  function handleConstitution(event) {
    const file = event.target.files?.[0];
    setConstitution('');
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setError('That file is larger than 2MB. Please choose a smaller file.');
      event.target.value = '';
      return;
    }
    setError('');
    setConstitution(file.name);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess(false);

    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const text = (key) => String(data[key] ?? '').trim();

    if (!text('name') || !text('description') || !text('category') || !text('advisor') || !text('email')) {
      setError('Please fill in all required fields.');
      return;
    }

    const filled = leaders
      .map((l) => ({ name: l.name.trim(), email: l.email.trim() }))
      .filter((l) => l.name || l.email);
    if (filled.some((l) => !l.name || !l.email)) {
      setError('Please enter both a name and a SYR email for every leader listed.');
      return;
    }
    const nonSyr = filled.find((l) => !l.email.toLowerCase().endsWith('@syr.edu'));
    if (nonSyr) {
      setError(`"${nonSyr.email}" isn't a syr.edu email. Please use each leader's SYR email.`);
      return;
    }
    if (filled.length < MIN_LEADERS) {
      setError(`Please list at least ${MIN_LEADERS} club leaders.`);
      return;
    }
    if (!constitution) {
      setError('Please attach a club constitution.');
      return;
    }

    setSubmitting(true);
    try {
      await submitClubRequest({
        name: text('name'),
        description: text('description'),
        leadership: filled,
        advisor: text('advisor'),
        email: text('email'),
        category: text('category'),
        meeting: text('meeting'),
        social: text('social'),
        // File name only: there's no file storage yet.
        constitutionName: constitution,
      });
      form.reset();
      setLeaders(startingLeaders());
      setConstitution('');
      setSuccess(true);
      refreshMyRequests();
    } catch (err) {
      console.error('Club request failed:', err);
      setError("Couldn't submit your club. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <FormLayout
      title="Start a Club"
      subtitle="Submit your club for staff review. It's listed once it's approved."
    >
      <form onSubmit={handleSubmit}>
        <Field label="Club name" htmlFor="clubName" required>
          <input id="clubName" name="name" placeholder="e.g. Chess Club" required />
        </Field>

        <Field label="Club mission / description" htmlFor="clubMission" required>
          <textarea
            id="clubMission"
            name="description"
            rows={3}
            placeholder="What does your club do, and who is it for?"
            required
          />
        </Field>

        <Field label="Club leadership" required hint="(at least 3 people, with SYR email)">
          <ul className={styles.leaders}>
            {leaders.map((leader, index) => (
              <li key={leader.id} className={styles.leaderRow}>
                <input
                  aria-label={`Leader ${index + 1} name`}
                  placeholder={`Leader ${index + 1} name`}
                  value={leader.name}
                  onChange={(e) => updateLeader(leader.id, 'name', e.target.value)}
                  required={index < MIN_LEADERS}
                />
                <input
                  aria-label={`Leader ${index + 1} SYR email`}
                  type="email"
                  placeholder="abc123@syr.edu"
                  value={leader.email}
                  onChange={(e) => updateLeader(leader.id, 'email', e.target.value)}
                  required={index < MIN_LEADERS}
                />
                {index >= MIN_LEADERS && (
                  <button
                    type="button"
                    className={styles.remove}
                    aria-label={`Remove leader ${index + 1}`}
                    onClick={() => setLeaders((current) => current.filter((l) => l.id !== leader.id))}
                  >
                    ×
                  </button>
                )}
              </li>
            ))}
          </ul>
          <button
            type="button"
            className={styles.addButton}
            onClick={() => setLeaders((current) => [...current, newLeader()])}
          >
            + Add another leader
          </button>
        </Field>

        <Field label="Faculty / staff advisor" htmlFor="clubAdvisor" required>
          <input id="clubAdvisor" name="advisor" placeholder="e.g. Dr. Jane Smith" required />
        </Field>

        <Field label="Contact email" htmlFor="clubEmail" required>
          <input id="clubEmail" name="email" type="email" placeholder="club@syr.edu" required />
        </Field>

        <Field label="Category" htmlFor="clubCategory" required hint="(used to match students to your club)">
          <select id="clubCategory" name="category" defaultValue="" required>
            <option value="">Select a category</option>
            {clubCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Planned meeting time / location" htmlFor="clubMeeting">
          <input id="clubMeeting" name="meeting" placeholder="e.g. Thursdays at 6pm, HBC 101" />
        </Field>

        <Field label="Club social media" htmlFor="clubSocial">
          <input id="clubSocial" name="social" placeholder="e.g. @cuseconnectclub on Instagram" />
        </Field>

        <Field label="Club constitution" htmlFor="clubConstitution" required hint="(PDF or Word, under 2MB)">
          <input id="clubConstitution" type="file" accept=".pdf,.doc,.docx" onChange={handleConstitution} />
          {constitution && <span className={styles.fileName}>Selected: {constitution}</span>}
        </Field>

        <FormFooter
          submitLabel="Submit for Approval"
          submitting={submitting}
          error={error}
          success={success && 'Your club has been submitted and is pending staff approval.'}
        />
      </form>

      <section className={styles.mine} aria-labelledby="myClubRequests">
        <h2 className={styles.mineTitle} id="myClubRequests">
          Your club requests
        </h2>
        {myRequests === null ? (
          <p className={styles.muted} role="status">
            Loading…
          </p>
        ) : myRequests.length === 0 ? (
          <p className={styles.muted}>You haven't submitted a club yet.</p>
        ) : (
          <ul className={styles.mineList}>
            {myRequests.map((request) => (
              <li key={request.id} className={styles.mineRow}>
                <span>
                  <strong>{request.name}</strong>
                  <span className={styles.muted}> · {categoryLabel(request.category)}</span>
                </span>
                <StatusBadge status={request.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </FormLayout>
  );
}
