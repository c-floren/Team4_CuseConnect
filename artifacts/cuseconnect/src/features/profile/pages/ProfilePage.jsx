import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/context/AuthContext.jsx';
import { useFavorites } from '../../organizations/context/FavoritesContext.jsx';
import { getClubs } from '../../organizations/data/getClubs.js';
import { loadProfile, saveProfile } from '../data/profile.js';
import styles from './ProfilePage.module.css';

/**
 * The student's own page: account email, editable details (Supabase
 * `profiles`), and shortcuts to their saved clubs and quiz matches.
 */
export default function ProfilePage() {
  const { user } = useAuth();
  const { favoriteIds } = useFavorites();
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [clubs, setClubs] = useState(null);

  useEffect(() => {
    if (!user?.id) return undefined;
    let active = true;
    loadProfile(user.id)
      .then((data) => active && setProfile(data))
      .catch(() => active && setProfile({ name: '', major: '', birthdate: '' }));
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    let active = true;
    getClubs()
      .then((data) => active && setClubs(data))
      .catch(() => active && setClubs([]));
    return () => {
      active = false;
    };
  }, []);

  const savedClubs = (clubs ?? []).filter((club) => favoriteIds.includes(club.id));

  async function handleSave(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const next = {
      name: String(data.name).trim(),
      major: String(data.major).trim(),
      birthdate: String(data.birthdate),
    };
    setSaving(true);
    try {
      await saveProfile(user.id, next);
      setError('');
      setProfile(next);
      setEditing(false);
    } catch (err) {
      console.error('Saving profile failed:', err);
      setError("Couldn't save your profile. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <h1 className={styles.title}>My Profile</h1>

        <section className={styles.card} aria-label="Your details">
          {!profile ? (
            <p className={styles.muted} role="status">
              Loading…
            </p>
          ) : editing ? (
            <form onSubmit={handleSave} className={styles.form}>
              <label className={styles.label} htmlFor="profileName">
                Name
              </label>
              <input id="profileName" name="name" className={styles.input} defaultValue={profile.name} />

              <label className={styles.label} htmlFor="profileMajor">
                Major
              </label>
              <input
                id="profileMajor"
                name="major"
                className={styles.input}
                placeholder="e.g. Computer Science"
                defaultValue={profile.major}
              />

              <label className={styles.label} htmlFor="profileBirthdate">
                Birthdate
              </label>
              <input
                id="profileBirthdate"
                name="birthdate"
                type="date"
                className={styles.input}
                defaultValue={profile.birthdate}
              />

              {error && (
                <p className={styles.error} role="alert">
                  {error}
                </p>
              )}

              <div className={styles.actions}>
                <button type="submit" className={styles.primary} disabled={saving}>
                  {saving ? 'Saving…' : 'Save'}
                </button>
                <button type="button" className={styles.secondary} onClick={() => setEditing(false)}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <dl className={styles.details}>
                <dt>Name</dt>
                <dd>{profile.name || 'Not set'}</dd>
                <dt>Email</dt>
                <dd>{user?.email ?? 'Not set'}</dd>
                <dt>Major</dt>
                <dd>{profile.major || 'Not set'}</dd>
                <dt>Birthdate</dt>
                <dd>
                  {profile.birthdate
                    ? new Date(`${profile.birthdate}T00:00`).toLocaleDateString(undefined, {
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : 'Not set'}
                </dd>
              </dl>
              <button type="button" className={styles.primary} onClick={() => setEditing(true)}>
                Edit profile
              </button>
            </>
          )}
        </section>

        <section aria-labelledby="savedHeading">
          <h2 className={styles.sectionTitle} id="savedHeading">
            Your saved clubs
          </h2>
          {clubs === null ? (
            <p className={styles.muted} role="status">
              Loading…
            </p>
          ) : savedClubs.length === 0 ? (
            <p className={styles.muted}>
              No saved clubs yet. <Link to="/">Browse clubs</Link> or{' '}
              <Link to="/quiz/1">take the quiz</Link>.
            </p>
          ) : (
            <ul className={styles.clubList}>
              {savedClubs.map((club) => (
                <li key={club.id}>{club.name}</li>
              ))}
            </ul>
          )}
          <p className={styles.links}>
            <Link to="/saved">Saved Orgs</Link>
            <Link to="/results">My quiz matches</Link>
          </p>
        </section>
      </div>
    </main>
  );
}
