import { query } from '../../../lib/db.js';

/**
 * New-club requests in Supabase: "Start a Club" adds them as pending, and
 * staff approve or reject them on "Manage Clubs". Approving adds the club to
 * `clubs` (see review_club_request in supabase/setup.sql), so it appears on
 * Explore Clubs and in quiz recommendations.
 */

const COLUMNS =
  'id, name, description, category, leadership, advisor, contact_email, meeting, social, constitution_name, status, created_at';

export function submitClubRequest(request) {
  return query((db) =>
    db.from('club_requests').insert({
      name: request.name,
      description: request.description,
      category: request.category,
      leadership: request.leadership,
      advisor: request.advisor,
      contact_email: request.email,
      meeting: request.meeting || null,
      social: request.social || null,
      constitution_name: request.constitutionName,
    }),
  );
}

/** The signed-in student's own requests, newest first. */
export function loadMyClubRequests(userId) {
  return query((db) =>
    db
      .from('club_requests')
      .select(COLUMNS)
      .eq('submitted_by', userId)
      .order('created_at', { ascending: false }),
  );
}

/** Staff only (RLS returns just the student's own rows to everyone else). */
export function loadAllClubRequests() {
  return query((db) => db.from('club_requests').select(COLUMNS).order('created_at', { ascending: false }));
}

export function reviewClubRequest(id, approve) {
  return query((db) => db.rpc('review_club_request', { request_id: id, approve }));
}
