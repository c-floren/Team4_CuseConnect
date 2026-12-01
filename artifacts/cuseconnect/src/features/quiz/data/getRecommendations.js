import { isDemoMode } from '../../../lib/demoMode.js';
import { demoClubs } from '../../organizations/data/demoClubs.js';
import { getClubs } from '../../organizations/data/getClubs.js';
import { matchClubs } from './matchClubs.js';

// One request per set of answers for the life of the page. Also stops React
// StrictMode's double-run effect from calling Gemini twice in development.
const requests = new Map();

/**
 * Club recommendations for a finished quiz.
 *
 * Resolves to { source, clubs }, where each club has id, name, description
 * and a one-line `reason`. `source` is 'ai' (fresh from Gemini), 'cache'
 * (Gemini's earlier answer for the same quiz answers) or 'fallback'
 * (matched by category, because the AI was unavailable).
 *
 * Only the quiz answers leave the browser. No name, email or user id is sent.
 */
export function getRecommendations(answers) {
  const key = JSON.stringify([
    [...(answers.interests ?? [])].sort(),
    answers.workingStyle,
    answers.commitment,
  ]);

  if (!requests.has(key)) {
    const request = loadRecommendations(answers).catch((error) => {
      requests.delete(key); // let a retry try again
      throw error;
    });
    requests.set(key, request);
  }
  return requests.get(key);
}

/** Test helper: forget earlier requests. */
export function clearRecommendations() {
  requests.clear();
}

async function loadRecommendations(answers) {
  if (isDemoMode()) {
    return { source: 'fallback', clubs: matchClubs(answers, demoClubs) };
  }

  try {
    const { supabase } = await import('../../../lib/supabaseClient.js');
    const { data, error } = await supabase.functions.invoke('recommend-clubs', {
      body: {
        answers: {
          interests: answers.interests,
          workingStyle: answers.workingStyle,
          commitment: answers.commitment,
        },
      },
    });
    if (error) throw error;
    if (!Array.isArray(data?.clubs) || data.clubs.length === 0) {
      throw new Error('recommend-clubs returned no clubs');
    }
    return { source: data.source, clubs: data.clubs };
  } catch (error) {
    console.warn('AI recommendations unavailable; matching by category instead.', error);
    const clubs = await getClubs();
    return { source: 'fallback', clubs: matchClubs(answers, clubs) };
  }
}
