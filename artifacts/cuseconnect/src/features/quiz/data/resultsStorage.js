import { isDemoMode } from '../../../lib/demoMode.js';

/**
 * Keeps the student's latest quiz results in the browser, so "My Matches"
 * shows them again later — after a refresh or on another visit — without
 * calling the AI again. Same approach as saved clubs (FavoritesStorage.js).
 */

// Demo and live clubs can share ids, so each mode gets its own key.
const LIVE_KEY = 'cuseconnect.quizResults';
const DEMO_KEY = 'cuseconnect.quizResults.demo';

const storageKey = () => (isDemoMode() ? DEMO_KEY : LIVE_KEY);

/** Returns { source, clubs, savedAt }, or null if there's nothing usable. */
export function loadResults() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(storageKey()));
    if (!Array.isArray(stored?.clubs) || stored.clubs.length === 0) return null;
    return stored;
  } catch {
    return null;
  }
}

/** Best effort: if the browser blocks storage, the results just aren't kept. */
export function saveResults({ source, clubs }) {
  try {
    window.localStorage.setItem(
      storageKey(),
      JSON.stringify({ source, clubs, savedAt: new Date().toISOString() }),
    );
  } catch {
    // Private window or full storage. Nothing else to do.
  }
}
