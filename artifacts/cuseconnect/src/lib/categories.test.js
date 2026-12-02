import { describe, expect, it } from 'vitest';
import { demoClubs } from '../features/organizations/data/demoClubs.js';
import { quizQuestions } from '../features/quiz/data/quizQuestions.js';
import { CATEGORIES } from './categories.js';

const categoryIds = CATEGORIES.map((category) => category.id);

describe('CATEGORIES', () => {
  it('has a unique id for every category', () => {
    expect(new Set(categoryIds).size).toBe(categoryIds.length);
  });

  it('matches the interest options in quiz question 1', () => {
    const interests = quizQuestions.find((question) => question.id === 'interests');
    const quizIds = interests.options.map((option) => option.id);

    expect([...categoryIds].sort()).toEqual([...quizIds].sort());
  });

  it('covers the category of every demo club', () => {
    for (const club of demoClubs) {
      expect(categoryIds).toContain(club.category);
    }
  });
});
