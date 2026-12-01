import { quizQuestions } from './quizQuestions.js';

export const MIN_RESULTS = 3;
export const MAX_RESULTS = 5;

const interestLabels = Object.fromEntries(
  quizQuestions
    .find((question) => question.id === 'interests')
    .options.map((option) => [option.id, option.label.toLowerCase()]),
);

/**
 * The no-AI fallback: matches clubs to the student's interests by category.
 * Used when Gemini is unavailable (error, rate limit, demo mode), so the
 * Results page always has something to show.
 *
 * Takes one club per interest in turn, so a student who picked "tech" and
 * "arts" sees both rather than only tech clubs. Pads with other clubs when
 * too few match, so there are always at least MIN_RESULTS.
 */
export function matchClubs(answers, clubs) {
  const interests = answers.interests ?? [];
  const groups = interests.map((interest) =>
    clubs
      .filter((club) => club.category === interest)
      .sort((a, b) => a.name.localeCompare(b.name)),
  );

  const picks = [];
  for (let round = 0; picks.length < MAX_RESULTS; round += 1) {
    const roundPicks = groups.map((group) => group[round]).filter(Boolean);
    if (roundPicks.length === 0) break;
    for (const club of roundPicks) {
      if (picks.length < MAX_RESULTS) {
        picks.push({ ...club, reason: `Matches your interest in ${interestLabels[club.category]}.` });
      }
    }
  }

  const others = clubs
    .filter((club) => !picks.some((pick) => pick.id === club.id))
    .sort((a, b) => a.name.localeCompare(b.name));
  while (picks.length < MIN_RESULTS && others.length > 0) {
    picks.push({ ...others.shift(), reason: 'Outside your picks, but worth a look.' });
  }

  return picks;
}
