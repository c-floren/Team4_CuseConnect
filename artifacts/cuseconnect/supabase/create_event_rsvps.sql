
-- ============================================================
-- CuseConnect: Event RSVP Database Schema
-- Jira: TM04-166
-- ============================================================

-- Store student registrations for organization events.
CREATE TABLE IF NOT EXISTS public.event_rsvps (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    event_id bigint NOT NULL
        REFERENCES public.events(id)
        ON DELETE CASCADE,

    user_id uuid NOT NULL
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    created_at timestamptz NOT NULL DEFAULT now(),

    -- A student can RSVP to an event only once.
    CONSTRAINT event_rsvps_event_user_unique
        UNIQUE (event_id, user_id)
);

-- Efficiently retrieve a student's RSVPs.
CREATE INDEX IF NOT EXISTS event_rsvps_user_id_idx
    ON public.event_rsvps(user_id);

-- Efficiently retrieve registrations for an event.
CREATE INDEX IF NOT EXISTS event_rsvps_event_id_idx
    ON public.event_rsvps(event_id);

-- ============================================================
-- End of TM04-166
-- ============================================================
