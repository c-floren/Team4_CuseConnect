// Imported lazily (supabaseClient throws without keys, and demo mode must work
// without them), but only once: every query shares the same import.
let clientModule;

/**
 * Runs a Supabase query and returns its data, throwing its error instead of
 * returning it.
 *
 *   const rows = await query((db) => db.from('clubs').select('*'));
 */
export async function query(build) {
  clientModule ??= import('./supabaseClient.js');
  const { supabase } = await clientModule;
  const { data, error } = await build(supabase);
  if (error) throw error;
  return data;
}
