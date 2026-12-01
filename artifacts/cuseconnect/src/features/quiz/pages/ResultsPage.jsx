import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import SaveButton from '../../../components/SaveButton.jsx';
import { getRecommendations } from '../data/getRecommendations.js';
import { loadResults, saveResults } from '../data/resultsStorage.js';
import styles from './ResultsPage.module.css';

/** What to show without a new submission: the last saved results, if any. */
function savedOrEmpty() {
  const saved = loadResults();
  return saved ? { status: 'done', ...saved } : { status: 'empty' };
}

export default function ResultsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  // Only set when arriving from the quiz's "See my matches" button.
  const submittedAnswers = location.state?.submittedAnswers;

  const [result, setResult] = useState(() =>
    submittedAnswers ? { status: 'loading' } : savedOrEmpty(),
  );

  useEffect(() => {
    if (!submittedAnswers) return undefined;

    let active = true;
    getRecommendations(submittedAnswers)
      .then((data) => {
        if (!active) return;
        saveResults(data);
        setResult({ status: 'done', ...data });
        // Drop the submission from history, so a refresh shows the saved
        // results instead of asking for recommendations again.
        navigate('/results', { replace: true, state: null });
      })
      .catch(() => active && setResult({ status: 'error' }));

    return () => {
      active = false;
    };
  }, [submittedAnswers, navigate]);

  // No results yet: never taken the quiz, or browser storage was cleared.
  if (result.status === 'empty') {
    return (
      <main className={styles.page}>
        <div className={styles.message}>
          <h1 className={styles.heading}>Take the quiz to see your matches</h1>
          <p className={styles.copy}>Three quick questions, then we'll suggest clubs for you.</p>
          <Link className={styles.link} to="/quiz/1">
            Start the quiz
          </Link>
        </div>
      </main>
    );
  }

  if (result.status === 'loading') {
    return (
      <main className={styles.page}>
        <div className={styles.message} role="status">
          <span className={styles.spinner} aria-hidden="true" />
          <h1 className={styles.heading}>Finding your matches…</h1>
        </div>
      </main>
    );
  }

  if (result.status === 'error') {
    return (
      <main className={styles.page}>
        <div className={styles.message}>
          <h1 className={styles.heading}>We couldn't load clubs right now</h1>
          <p className={styles.copy}>Check your connection and try again in a moment.</p>
          <Link className={styles.link} to="/quiz/1">
            Retake the quiz
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.results}>
      <p className={styles.eyebrow}>Results</p>
      <h1 className={styles.heading}>Your club matches</h1>
      <p className={styles.copy}>
        {result.source === 'fallback'
          ? 'Matched to the interests you picked.'
          : 'Picked for you by AI, based on your quiz answers.'}
        {result.savedAt && (
          <>
            {' '}From your quiz on{' '}
            {new Date(result.savedAt).toLocaleDateString(undefined, {
              month: 'long',
              day: 'numeric',
            })}
            .
          </>
        )}
      </p>

      <ul className={styles.list}>
        {result.clubs.map((club) => (
          <li key={club.id}>
            <article className={styles.card}>
              <div className={styles.cardText}>
                <h2 className={styles.name}>{club.name}</h2>
                <p className={styles.reason}>{club.reason}</p>
              </div>
              <SaveButton clubId={club.id} clubName={club.name} />
            </article>
          </li>
        ))}
      </ul>

      <div className={styles.actions}>
        <Link className={styles.link} to="/saved">
          View saved clubs
        </Link>
        <Link className={styles.textLink} to="/quiz/1">
          Retake the quiz
        </Link>
      </div>
    </main>
  );
}
