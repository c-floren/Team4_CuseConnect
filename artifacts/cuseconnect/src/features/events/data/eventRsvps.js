
import { isDemoMode } from '../../../lib/demoMode.js';
import { demoEvents } from './demoEvents.js';

const DEMO_RSVP_KEY = 'cuseconnect.demo.eventRsvps';

export class RsvpError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'RsvpError';
  }
}

function loadDemoRsvps() {
  try {
    const stored = JSON.parse(
      window.localStorage.getItem(DEMO_RSVP_KEY),
    );

    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

function saveDemoRsvps(rsvps) {
  try {
    window.localStorage.setItem(
      DEMO_RSVP_KEY,
      JSON.stringify(rsvps),
    );
  } catch (cause) {
    throw new RsvpError(
      'Could not save your RSVP in this browser.',
      { cause },
    );
  }
}

async function getAuthenticatedUser(supabase) {
  const { data, error } = await supabase.auth.getUser();

  if (error) throw error;

  if (!data?.user) {
    throw new RsvpError('You must log in to manage RSVPs.');
  }

  return data.user;
}

/**
 * Registers the authenticated student for an event.
 */
export async function createRsvp(eventId) {
  if (eventId == null) {
    throw new RsvpError('An event ID is required.');
  }

  if (isDemoMode()) {
    const rsvps = loadDemoRsvps();

    if (rsvps.some((rsvp) => rsvp.event_id === eventId)) {
      throw new RsvpError('You have already RSVP’d to this event.');
    }

    const rsvp = {
      id: `demo-${eventId}`,
      event_id: eventId,
      created_at: new Date().toISOString(),
    };

    saveDemoRsvps([...rsvps, rsvp]);

    return rsvp;
  }

  const { supabase } = await import('../../../lib/supabaseClient.js');
  const user = await getAuthenticatedUser(supabase);

  const { data, error } = await supabase
    .from('event_rsvps')
    .insert({
      event_id: eventId,
      user_id: user.id,
    })
    .select('id, event_id, user_id, created_at')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new RsvpError('You have already RSVP’d to this event.');
    }

    throw error;
  }

  return data;
}

/**
 * Retrieves RSVPs belonging to the authenticated student.
 */
export async function getMyRsvps() {
  if (isDemoMode()) {
    return loadDemoRsvps().map((rsvp) => ({
      ...rsvp,
      event: demoEvents.find(
        (event) => event.id === rsvp.event_id,
      ) ?? null,
    }));
  }

  const { supabase } = await import('../../../lib/supabaseClient.js');
  const user = await getAuthenticatedUser(supabase);

  const { data, error } = await supabase
    .from('event_rsvps')
    .select(`
      id,
      event_id,
      user_id,
      created_at,
      event:events(id, title, event_date, location)
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return data;
}

/**
 * Cancels the authenticated student's RSVP for an event.
 */
export async function cancelRsvp(eventId) {
  if (eventId == null) {
    throw new RsvpError('An event ID is required.');
  }

  if (isDemoMode()) {
    const rsvps = loadDemoRsvps();
    const updated = rsvps.filter(
      (rsvp) => rsvp.event_id !== eventId,
    );

    saveDemoRsvps(updated);

    return updated.length !== rsvps.length;
  }

  const { supabase } = await import('../../../lib/supabaseClient.js');
  const user = await getAuthenticatedUser(supabase);

  const { data, error } = await supabase
    .from('event_rsvps')
    .delete()
    .eq('event_id', eventId)
    .eq('user_id', user.id)
    .select('id');

  if (error) throw error;

  return data.length > 0;


}




/**
 * Retrieves RSVP attendance counts for requested events.
 */
export async function getEventRsvpCounts(eventIds) {
  if (!Array.isArray(eventIds)) {
    throw new RsvpError('Event IDs must be provided as an array.');
  }

  const uniqueIds = [...new Set(eventIds)];

  if (uniqueIds.length === 0) {
    return {};
  }

  const counts = Object.fromEntries(
    uniqueIds.map((id) => [id, 0]),
  );

  if (isDemoMode()) {
    const rsvps = loadDemoRsvps();

    for (const rsvp of rsvps) {
      if (Object.hasOwn(counts, rsvp.event_id)) {
        counts[rsvp.event_id] += 1;
      }
    }

    return counts;
  }

  const { supabase } = await import(
    '../../../lib/supabaseClient.js'
  );

  await getAuthenticatedUser(supabase);

  const { data, error } = await supabase.rpc(
    'get_event_rsvp_counts',
    { p_event_ids: uniqueIds },
  );

  if (error) throw error;

  for (const row of data ?? []) {
    counts[row.event_id] = Number(row.rsvp_count);
  }

  return counts;
}


