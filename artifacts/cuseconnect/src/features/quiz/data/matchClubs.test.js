import { describe, expect, it } from 'vitest';
import { demoClubs } from '../../organizations/data/demoClubs.js';
import { MAX_RESULTS, MIN_RESULTS, matchClubs } from './matchClubs.js';

const answers = (interests) => ({ interests, workingStyle: 'small-team', commitment: 'weekly' });

describe('matchClubs (category fallback)', () => {
  it('returns clubs in the chosen categories, with a reason', () => {
    const picks = matchClubs(answers(['tech', 'media', 'arts']), demoClubs);

    expect(picks.length).toBeGreaterThanOrEqual(MIN_RESULTS);
    for (const pick of picks) {
      expect(['tech', 'media', 'arts']).toContain(pick.category);
      expect(pick.reason).toMatch(/^Matches your interest in /);
    }
  });

  it('takes one club per interest in turn instead of filling up on the first', () => {
    const picks = matchClubs(answers(['tech', 'arts']), demoClubs);

    expect(picks.slice(0, 2).map((p) => p.category)).toEqual(['tech', 'arts']);
  });

  it('never returns more than the maximum', () => {
    const everything = ['arts', 'service', 'sports', 'tech', 'business', 'culture', 'media', 'outdoors'];

    expect(matchClubs(answers(everything), demoClubs)).toHaveLength(MAX_RESULTS);
  });

  it('pads with other clubs when too few match', () => {
    const picks = matchClubs(answers(['outdoors']), demoClubs);

    expect(picks).toHaveLength(MIN_RESULTS);
    expect(picks[0].name).toBe('SU Outing Club');
    expect(picks[1].reason).toBe('Outside your picks, but worth a look.');
    expect(new Set(picks.map((p) => p.id)).size).toBe(picks.length);
  });
});
