/**
 * The one list of club categories. The Explore page's category filter reads
 * it, and the `category` column on the `clubs` table uses the same ids.
 *
 * Each id must match an option id in quiz question 1 (interests) in
 * src/features/quiz/data/quizQuestions.js, so quiz answers can be matched to
 * clubs. categories.test.js fails if the two lists drift apart. `label` is the
 * short name shown in the filter; the quiz keeps its own longer wording.
 */
export const CATEGORIES = [
  { id: 'tech', label: 'Technology' },
  { id: 'media', label: 'Media' },
  { id: 'outdoors', label: 'Outdoors' },
  { id: 'service', label: 'Community Service' },
  { id: 'business', label: 'Business' },
  { id: 'culture', label: 'Culture' },
  { id: 'arts', label: 'Arts' },
  { id: 'sports', label: 'Sports' },
];
