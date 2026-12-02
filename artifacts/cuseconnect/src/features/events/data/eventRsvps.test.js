
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createRsvp,
  getMyRsvps,
  cancelRsvp,
  getEventRsvpCounts,
  RsvpError,
} from './eventRsvps.js';

// Mock Supabase without making real database requests.
const { query, setResult, auth } = vi.hoisted(() => {
  let result = { data: null, error: null };

  const query = {
    from: vi.fn(),
    insert: vi.fn(),
    select: vi.fn(),
    single: vi.fn(),
    delete: vi.fn(),
    eq: vi.fn(),
    order: vi.fn(),
    then: (resolve, reject) =>
      Promise.resolve(result).then(resolve, reject),
      rpc: vi.fn(),
  };

  Object.keys(query).forEach((method) => {
   if (method !== 'then' && method !== 'rpc') {
      query[method] = vi.fn(() => query);
    }
  });

  const auth = {
    getUser: vi.fn(),
  };

  return {
    query,
    auth,
    setResult: (next) => {
      result = next;
    },
  };
});

vi.mock('../../../lib/supabaseClient.js', () => ({
  supabase: {
    ...query,
    auth,
  },
}));

beforeEach(() => {
  vi.stubEnv('VITE_DEMO_MODE', 'false');
  vi.clearAllMocks();

  setResult({ data: null, error: null });

  auth.getUser.mockResolvedValue({
    data: {
      user: { id: 'student-123' },
    },
    error: null,
  });
});

describe('createRsvp', () => {
  it('creates an RSVP for the authenticated student', async () => {
    const rsvp = {
      id: 1,
      event_id: 10,
      user_id: 'student-123',
    };

    setResult({ data: rsvp, error: null });
    query.single.mockResolvedValue({ data: rsvp, error: null });

    expect(await createRsvp(10)).toEqual(rsvp);
    expect(query.from).toHaveBeenCalledWith('event_rsvps');
    expect(query.insert).toHaveBeenCalledWith({
      event_id: 10,
      user_id: 'student-123',
    });
  });

  it('rejects duplicate RSVPs', async () => {
    query.single.mockResolvedValue({
      data: null,
      error: { code: '23505' },
    });

    await expect(createRsvp(10)).rejects.toThrow(
      'You have already RSVP’d to this event.',
    );
  });

  it('requires an event ID', async () => {
    await expect(createRsvp(null)).rejects.toThrow(RsvpError);
  });
});

describe('getMyRsvps', () => {
  it('returns the authenticated student’s RSVPs', async () => {
    const rsvps = [{ id: 1, event_id: 10 }];

    setResult({ data: rsvps, error: null });

    expect(await getMyRsvps()).toEqual(rsvps);
    expect(query.eq).toHaveBeenCalledWith(
      'user_id',
      'student-123',
    );
  });
});

describe('cancelRsvp', () => {
  it('returns true when an RSVP is deleted', async () => {
    setResult({
      data: [{ id: 1 }],
      error: null,
    });

    expect(await cancelRsvp(10)).toBe(true);
    expect(query.delete).toHaveBeenCalled();
  });

  it('returns false when no RSVP exists', async () => {
    setResult({ data: [], error: null });

    expect(await cancelRsvp(10)).toBe(false);
  });

  it('requires an event ID', async () => {
    await expect(cancelRsvp(null)).rejects.toThrow(RsvpError);
  });
});

describe('authentication', () => {
  it('rejects unauthenticated RSVP requests', async () => {
    auth.getUser.mockResolvedValue({
      data: { user: null },
      error: null,
    });

    await expect(createRsvp(10)).rejects.toThrow(
      'You must log in to manage RSVPs.',
    );
  });
});


describe('getEventRsvpCounts', () => {
  it('returns attendance counts for multiple events', async () => {
    query.rpc.mockResolvedValue({
      data: [
        { event_id: 10, rsvp_count: 5 },
        { event_id: 20, rsvp_count: 3 },
      ],
      error: null,
    });

    const counts = await getEventRsvpCounts([10, 20]);

    expect(counts).toEqual({
      10: 5,
      20: 3,
    });

    expect(query.rpc).toHaveBeenCalledWith(
      'get_event_rsvp_counts',
      { p_event_ids: [10, 20] },
    );
  });

  it('returns zero for events without RSVPs', async () => {
    query.rpc.mockResolvedValue({
      data: [{ event_id: 10, rsvp_count: 4 }],
      error: null,
    });

    const counts = await getEventRsvpCounts([10, 20]);

    expect(counts).toEqual({
      10: 4,
      20: 0,
    });
  });

  it('returns an empty object for an empty event list', async () => {
    expect(await getEventRsvpCounts([])).toEqual({});
    expect(query.rpc).not.toHaveBeenCalled();
  });

  it('rejects unauthenticated attendance requests', async () => {
    auth.getUser.mockResolvedValue({
      data: { user: null },
      error: null,
    });

    await expect(
      getEventRsvpCounts([10]),
    ).rejects.toThrow('You must log in to manage RSVPs.');

    expect(query.rpc).not.toHaveBeenCalled();
  });

  it('throws Supabase errors', async () => {
    query.rpc.mockResolvedValue({
      data: null,
      error: new Error('Database error'),
    });

    await expect(
      getEventRsvpCounts([10]),
    ).rejects.toThrow('Database error');
  });

  it('rejects invalid event ID input', async () => {
    await expect(
      getEventRsvpCounts(null),
    ).rejects.toThrow(RsvpError);
  });
});


