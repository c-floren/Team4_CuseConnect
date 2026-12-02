import { describe, expect, it } from 'vitest';
import { filterClubs } from './filterClubs.js';

const clubs = [
  { id: 1, name: 'SU Robotics Club', category: 'tech', tags: ['robotics', 'engineering'] },
  { id: 2, name: 'Cuse Hacks', category: 'tech', tags: ['hackathons', 'coding'] },
  { id: 3, name: 'Clay Collective', category: 'arts', tags: ['ceramics', 'studio'] },
  { id: 4, name: 'Bare Club', category: 'arts', tags: null },
];

const names = (list) => list.map((club) => club.name);

describe('filterClubs', () => {
  it('returns every club when there is no search and the category is all', () => {
    expect(filterClubs(clubs, '', 'all')).toHaveLength(4);
  });

  it('matches part of a club name', () => {
    expect(names(filterClubs(clubs, 'hacks', 'all'))).toEqual(['Cuse Hacks']);
  });

  it('matches a tag the name does not contain', () => {
    expect(names(filterClubs(clubs, 'hackathons', 'all'))).toEqual(['Cuse Hacks']);
  });

  it('matches part of a tag', () => {
    expect(names(filterClubs(clubs, 'ceram', 'all'))).toEqual(['Clay Collective']);
  });

  it('ignores capital letters', () => {
    expect(names(filterClubs(clubs, 'HACKATHONS', 'all'))).toEqual(['Cuse Hacks']);
  });

  it('ignores spaces around the search text', () => {
    expect(names(filterClubs(clubs, '  hackathons  ', 'all'))).toEqual(['Cuse Hacks']);
  });

  it('treats a search of only spaces as no search', () => {
    expect(filterClubs(clubs, '   ', 'all')).toHaveLength(4);
  });

  it('limits results to the chosen category', () => {
    expect(names(filterClubs(clubs, '', 'arts'))).toEqual(['Clay Collective', 'Bare Club']);
  });

  it('applies the search and the category together', () => {
    expect(names(filterClubs(clubs, 'club', 'arts'))).toEqual(['Bare Club']);
  });

  it('returns nothing when no name or tag matches', () => {
    expect(filterClubs(clubs, 'zzzz', 'all')).toEqual([]);
  });

  it('does not fail on a club whose tags are null', () => {
    expect(names(filterClubs(clubs, 'bare', 'all'))).toEqual(['Bare Club']);
  });
});
