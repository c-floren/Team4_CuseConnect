/**
 * Narrows the club list for the Explore page.
 *
 * A club is kept when it is in the chosen category (or the category is 'all')
 * AND the search text appears in its name or in any of its tags. Matching
 * ignores capitals and leading or trailing spaces, and `tags` may be null.
 */
export function filterClubs(clubs, searchTerm, category) {
  const term = searchTerm.trim().toLowerCase();

  return clubs.filter((club) => {
    const matchesCategory = category === 'all' || club.category === category;

    const matchesSearch =
      term === '' ||
      club.name.toLowerCase().includes(term) ||
      (club.tags ?? []).some((tag) => tag.toLowerCase().includes(term));

    return matchesCategory && matchesSearch;
  });
} // end filterClubs
