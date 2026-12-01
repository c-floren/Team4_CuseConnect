import { quizQuestions } from '../../quiz/data/quizQuestions.js';

/**
 * The categories a club can have. They're the options from quiz question 1,
 * which is what lets quiz answers be matched to clubs. The `clubs.category`
 * check constraint in supabase/setup.sql allows exactly these ids.
 */
export const clubCategories = quizQuestions
  .find((question) => question.id === 'interests')
  .options.map(({ id, label }) => ({ id, label }));

export const categoryLabel = (id) => clubCategories.find((c) => c.id === id)?.label ?? id;
