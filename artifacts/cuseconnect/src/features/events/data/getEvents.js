
import { isDemoMode } from '../../../lib/demoMode.js';
import { demoEvents } from './demoEvents.js';

/** Upcoming only, soonest first. */
function upcoming(events) {
  const now = new Date();
  return events
    .filter((event) => new Date(event.event_date) >= now)
    .sort((a, b) => new Date(a.event_date) - new Date(b.event_date));
}

/**
 * Retrieves upcoming events from demo data or Supabase. Events posted through
 * the Event Request form are rows in the same Supabase table.
 */
export async function getEvents() {
  if (isDemoMode()) {
    return upcoming(demoEvents);
  }

  const { supabase } = await import('../../../lib/supabaseClient.js');

  const { data, error } = await supabase
  .from('events')
  .select('id, title, description, event_date, location, club_id, club:clubs(name)')
  .gte('event_date', new Date().toISOString())
  .order('event_date', { ascending: true });

    if (error) {
    console.error('Supabase events error:', error);
    throw error;
  }

  return data;
}