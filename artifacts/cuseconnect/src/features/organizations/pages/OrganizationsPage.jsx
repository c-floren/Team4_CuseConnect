import { useEffect, useState } from 'react';
import { CATEGORIES } from '../../../lib/categories.js';
import { getClubs } from '../data/getClubs.js';
import { filterClubs } from '../data/filterClubs.js';
import { useFavorites } from '../context/FavoritesContext.jsx';
import OrgCard from '../components/OrgCard.jsx';
import styles from './OrganizationsPage.module.css';

export default function OrganizationsPage() {
  const { errorMessage } = useFavorites();
  const [clubs, setClubs] = useState(null);
  const [failed, setFailed] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    let active = true;

    getClubs()
      .then((data) => active && setClubs(data))
      .catch(() => active && setFailed(true));

    return () => {
      active = false;
    };
  }, []);

  // Keep clubs whose name or tags match the search, within the chosen category.
  const filteredClubs = filterClubs(clubs ?? [], searchTerm, selectedCategory);

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedCategory('all');
  };

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Explore Clubs</h1>

      <div className={styles.filters}>
        <input
          type="search"
          className={styles.searchInput}
          placeholder="Search clubs by name or tag…"
          aria-label="Search clubs by name or tag"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />

        <select
          id="category-filter"
          className={styles.categorySelect}
          aria-label="Filter clubs by category"
          value={selectedCategory}
          onChange={(event) => setSelectedCategory(event.target.value)}
        >
          <option value="all">All Categories</option>
          {CATEGORIES.map((category) => (
            <option key={category.id} value={category.id}>
              {category.label}
            </option>
          ))}
        </select>

        <button type="button" className={styles.clearButton} onClick={clearFilters}>
          Clear Filters
        </button>
      </div>

      {/* Shown when saving or unsaving a club fails */}
      {errorMessage && (
        <p className={styles.saveError} role="alert">
          {errorMessage}
        </p>
      )}

      {failed ? (
        <p className={styles.message} role="alert">
          We couldn't load clubs right now. Try refreshing the page.
        </p>
      ) : !clubs ? (
        <p className={styles.message} role="status">
          Loading clubs…
        </p>
      ) : filteredClubs.length === 0 ? (
        <p className={styles.message} role="status">
          No clubs found. Try a different search or category.
        </p>
      ) : (
        <ul className={styles.grid}>
          {filteredClubs.map((club) => (
            <li key={club.id}>
              <OrgCard
                id={club.id}
                name={club.name}
                description={club.description}
                meets={club.meets}
                tags={club.tags}
              />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
