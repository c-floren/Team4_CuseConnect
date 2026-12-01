import { query } from '../../../lib/db.js';

/** The signed-in student's row in `profiles`, or empty fields if they have none yet. */
export async function loadProfile(userId) {
  const row = await query((db) =>
    db.from('profiles').select('full_name, major, birthdate').eq('id', userId).maybeSingle(),
  );
  return {
    name: row?.full_name ?? '',
    major: row?.major ?? '',
    birthdate: row?.birthdate ?? '',
  };
}

export function saveProfile(userId, { name, major, birthdate }) {
  return query((db) =>
    db.from('profiles').upsert({
      id: userId,
      full_name: name || null,
      major: major || null,
      birthdate: birthdate || null,
      updated_at: new Date().toISOString(),
    }),
  );
}
