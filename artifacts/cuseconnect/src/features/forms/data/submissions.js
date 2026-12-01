import { query } from '../../../lib/db.js';

/** Event Request: posts straight to the Supabase `events` table. */
export function postEvent({ clubId, title, date, time, location, category, description }) {
  return query((db) =>
    db.from('events').insert({
      club_id: Number(clubId),
      title,
      description: description || '',
      location,
      category: category || null,
      // Local date + time, so the Events page shows the time that was entered.
      event_date: new Date(`${date}T${time}`).toISOString(),
    }),
  );
}

export function submitFundingRequest(request) {
  return query((db) =>
    db.from('funding_requests').insert({
      club_id: Number(request.clubId),
      requester_name: request.requester,
      email: request.email,
      event_name: request.eventName,
      purpose: request.purpose,
      funding_source: request.fundingSource,
      needed_by: request.neededBy,
      items: request.items,
      total: request.total,
      links: request.links,
      file_names: request.fileNames,
    }),
  );
}

const FUNDING_COLUMNS =
  'id, event_name, purpose, total, needed_by, status, created_at, requester_name, email, club:clubs(name)';

/** The signed-in student's own funding requests, newest first. */
export function loadMyFundingRequests(userId) {
  return query((db) =>
    db
      .from('funding_requests')
      .select(FUNDING_COLUMNS)
      .eq('submitted_by', userId)
      .order('created_at', { ascending: false }),
  );
}

/** Staff only (RLS returns just the student's own rows to everyone else). */
export function loadAllFundingRequests() {
  return query((db) =>
    db.from('funding_requests').select(FUNDING_COLUMNS).order('created_at', { ascending: false }),
  );
}

export function reviewFundingRequest(id, approve) {
  return query((db) => db.rpc('review_funding_request', { request_id: id, approve }));
}
