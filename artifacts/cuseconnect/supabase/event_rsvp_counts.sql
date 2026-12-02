
-- TM04-169: Display Event Attendance Counts

CREATE OR REPLACE FUNCTION public.get_event_rsvp_counts(
    p_event_ids bigint[]
)
RETURNS TABLE (
    event_id bigint,
    rsvp_count bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        requested.event_id,
        COUNT(r.id)::bigint AS rsvp_count
    FROM (
        SELECT DISTINCT unnest(p_event_ids) AS event_id
    ) AS requested
    LEFT JOIN public.event_rsvps AS r
        ON r.event_id = requested.event_id
    GROUP BY requested.event_id;
$$;

-- Restrict access to authenticated students
REVOKE ALL ON FUNCTION
    public.get_event_rsvp_counts(bigint[])
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION
    public.get_event_rsvp_counts(bigint[])
TO authenticated;
