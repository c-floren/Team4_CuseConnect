import { useEffect, useState } from 'react';
import { getClubs } from '../../organizations/data/getClubs.js';

/**
 * Dropdown of real clubs, so submissions link to a club by id instead of a
 * typed name. Its value is the club id.
 */
export default function ClubSelect({ id, name = 'clubId' }) {
  const [clubs, setClubs] = useState(null);

  useEffect(() => {
    let active = true;
    getClubs()
      .then((data) => active && setClubs(data))
      .catch(() => active && setClubs([]));
    return () => {
      active = false;
    };
  }, []);

  return (
    <select id={id} name={name} defaultValue="" required disabled={!clubs}>
      <option value="">{clubs ? 'Select a club' : 'Loading clubs…'}</option>
      {(clubs ?? []).map((club) => (
        <option key={club.id} value={club.id}>
          {club.name}
        </option>
      ))}
    </select>
  );
}
