import { useState } from 'react';
import { Link } from 'react-router-dom';
import MySubmissions from '../components/MySubmissions.jsx';
import { formCategories, formsCatalog } from '../data/formsCatalog.js';
import styles from './FormsPage.module.css';

export default function FormsPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');

  const visible = formsCatalog.filter(
    (form) =>
      form.title.toLowerCase().includes(query.trim().toLowerCase()) &&
      (!category || form.category === category),
  );

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Forms</h1>

      <div className={styles.layout}>
        <div className={styles.filters}>
          <label className={styles.label} htmlFor="formSearch">
            Search available forms
          </label>
          <input
            id="formSearch"
            type="search"
            className={styles.control}
            placeholder="Search by form name…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />

          <label className={styles.label} htmlFor="formCategory">
            Category
          </label>
          <select
            id="formCategory"
            className={styles.control}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="">All categories</option>
            {formCategories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <section className={styles.list} aria-labelledby="formsCount">
          <p className={styles.count} id="formsCount">
            {visible.length} available {visible.length === 1 ? 'form' : 'forms'}
          </p>

          {visible.length === 0 ? (
            <p className={styles.empty}>No forms match your search.</p>
          ) : (
            <ul className={styles.items}>
              {visible.map((form) => (
                <li key={form.id} className={styles.item}>
                  <div>
                    <h2 className={styles.formTitle}>{form.title}</h2>
                    <p className={styles.description}>{form.description}</p>
                    <p className={styles.owner}>{form.owner}</p>
                  </div>
                  <Link
                    className={styles.start}
                    to={form.to}
                    aria-label={`Start ${form.title}`}
                  >
                    Start
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <MySubmissions />
    </main>
  );
}
