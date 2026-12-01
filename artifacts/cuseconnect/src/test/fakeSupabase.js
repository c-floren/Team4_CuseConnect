/**
 * An in-memory stand-in for the Supabase client, for tests that exercise real
 * flows (submit a form → it shows up somewhere else) without the network.
 *
 * Supports the query shapes the app uses: select / insert / upsert with eq,
 * gte, order and maybeSingle, plus the review_* RPCs from setup.sql. Rows
 * inserted get an id, `submitted_by`/`created_by` of the test user, and status
 * 'pending' where the real table defaults would set them.
 *
 *   const fake = createFakeSupabase({ clubs: [...] });
 *   vi.mock('../lib/supabaseClient.js', () => ({ supabase: fake.client }));
 */
export function createFakeSupabase(initialTables = {}, { userId = 'test-user' } = {}) {
  const tables = structuredClone(initialTables);
  let nextId = 1000;
  const table = (name) => (tables[name] ??= []);

  // Resolves `club:clubs(name)` style joins on rows that have a club_id.
  function withJoins(rows, columns) {
    if (!columns?.includes('club:clubs')) return rows;
    return rows.map((row) => {
      const club = table('clubs').find((c) => c.id === row.club_id);
      return { ...row, club: club ? { name: club.name } : null };
    });
  }

  function from(name) {
    let op = 'select';
    let payload = null;
    let columns = '*';
    let single = false;
    let sort = null;
    const filters = [];

    const run = () => {
      if (op === 'insert' || op === 'upsert') {
        for (const raw of payload) {
          const row = {
            id: raw.id ?? nextId++,
            created_at: new Date().toISOString(),
            ...(name === 'events' ? { created_by: userId } : {}),
            ...(['club_requests', 'funding_requests'].includes(name)
              ? { submitted_by: userId, status: 'pending' }
              : {}),
            ...raw,
          };
          const existing = op === 'upsert' && table(name).findIndex((r) => r.id === row.id);
          if (existing !== false && existing >= 0) table(name)[existing] = { ...table(name)[existing], ...row };
          else table(name).push(row);
        }
        return { data: null, error: null };
      }

      let rows = table(name).filter((row) => filters.every((f) => f(row)));
      if (sort) {
        const [col, asc] = sort;
        rows = [...rows].sort((a, b) => (a[col] > b[col] ? 1 : a[col] < b[col] ? -1 : 0) * (asc ? 1 : -1));
      }
      rows = withJoins(structuredClone(rows), columns);
      return { data: single ? (rows[0] ?? null) : rows, error: null };
    };

    const builder = {
      select(cols = '*') {
        columns = cols;
        return builder;
      },
      insert(rows) {
        op = 'insert';
        payload = Array.isArray(rows) ? rows : [rows];
        return builder;
      },
      upsert(rows) {
        op = 'upsert';
        payload = Array.isArray(rows) ? rows : [rows];
        return builder;
      },
      eq(col, value) {
        filters.push((row) => row[col] === value);
        return builder;
      },
      gte(col, value) {
        filters.push((row) => row[col] >= value);
        return builder;
      },
      order(col, { ascending = true } = {}) {
        sort = [col, ascending];
        return builder;
      },
      maybeSingle() {
        single = true;
        return builder;
      },
      then(resolve, reject) {
        return Promise.resolve().then(run).then(resolve, reject);
      },
    };
    return builder;
  }

  function review(tableName, { request_id, approve }) {
    const row = table(tableName).find((r) => r.id === request_id && r.status === 'pending');
    if (!row) return { data: null, error: new Error('not found or already reviewed') };
    row.status = approve ? 'approved' : 'rejected';
    if (approve && tableName === 'club_requests') {
      table('clubs').push({
        id: nextId++,
        name: row.name,
        description: row.description,
        category: row.category,
        meets: row.meeting,
        tags: [],
      });
    }
    return { data: null, error: null };
  }

  const client = {
    from,
    rpc: async (fn, args) => {
      if (fn === 'review_club_request') return review('club_requests', args);
      if (fn === 'review_funding_request') return review('funding_requests', args);
      return { data: null, error: new Error(`Unknown rpc ${fn}`) };
    },
    functions: { invoke: async () => ({ data: null, error: new Error('no functions in tests') }) },
  };

  return { client, tables };
}
