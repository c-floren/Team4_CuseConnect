// Supabase Edge Function: recommend-clubs
//
// Takes a finished quiz ({ answers }) and returns 3–5 clubs from the `clubs`
// table, each with a one-line reason, picked by Gemini (free tier).
//
// Keeping it free:
//   - Results are cached in `quiz_recommendations` by answers + club list, so
//     Gemini is only called for a combination it hasn't seen.
//   - Answers must be known quiz option ids, so there's a finite number of
//     combinations (and nothing a user types reaches the prompt).
//   - Only club id, name, category and description are sent, and the reply is
//     capped at 300 tokens.
// If Gemini fails, this returns an error and the app falls back to matching
// by category (src/features/quiz/data/matchClubs.js).
//
// Secrets: GEMINI_API_KEY (required), GEMINI_MODEL (optional).
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.

import { createClient } from 'npm:@supabase/supabase-js@2';

const GEMINI_MODEL = Deno.env.get('GEMINI_MODEL') ?? 'gemini-flash-lite-latest';
const MIN_RESULTS = 3;
const MAX_RESULTS = 5;

// Mirrors src/features/quiz/data/quizQuestions.js. Update both together.
const QUIZ = {
  interests: {
    arts: 'Arts & design (studio time, galleries, making things)',
    service: 'Service & volunteering (giving time back around Syracuse)',
    sports: 'Club & intramural sports (compete, or just stay moving)',
    tech: 'Tech & making (hackathons, robotics, side projects)',
    business: 'Business & finance (case comps, startups, investing)',
    culture: 'Culture & identity (community, heritage, belonging)',
    media: 'Media & writing (radio, journalism, film, podcasts)',
    outdoors: 'Outdoors & recreation (hiking, skiing, Adirondack trips)',
  },
  workingStyle: {
    lead: 'Out front: running meetings, organizing the group',
    'small-team': 'On a small team: a handful of people building something together',
    'behind-scenes': 'Behind the scenes: steady work that keeps things running',
    'drop-in': 'Dropping in: show up when it works, no pressure',
  },
  commitment: {
    light: 'An hour or two a month',
    weekly: 'Weekly meetings',
    heavy: 'Several times a week',
    seasonal: 'Bursts around events',
  },
} as const;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

type Answers = { interests: string[]; workingStyle: string; commitment: string };
type Club = { id: number; name: string; category: string; description: string };
type Pick = { id: number; reason: string };

class BadRequest extends Error {}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405);

  try {
    const body = await req.json().catch(() => null);
    const answers = validateAnswers(body?.answers);

    const db = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const { data: clubs, error } = await db
      .from('clubs')
      .select('id, name, category, description')
      .order('id');
    if (error) throw error;
    if (!clubs?.length) throw new Error('No clubs in the database');

    // Changes whenever the answers or any club changes, so edits to the club
    // list never serve stale picks.
    const cacheKey = await sha256(JSON.stringify({ answers, clubs }));

    const { data: cached } = await db
      .from('quiz_recommendations')
      .select('recommendations')
      .eq('cache_key', cacheKey)
      .maybeSingle();
    if (cached) {
      return json({ source: 'cache', clubs: withClubDetails(cached.recommendations, clubs) });
    }

    const picks = await askGemini(answers, clubs);
    const results = withClubDetails(picks, clubs);
    if (results.length < MIN_RESULTS) {
      throw new Error(`Gemini returned only ${results.length} valid clubs`);
    }

    await db
      .from('quiz_recommendations')
      .upsert({ cache_key: cacheKey, recommendations: picks });

    return json({ source: 'ai', clubs: results });
  } catch (err) {
    if (err instanceof BadRequest) return json({ error: err.message }, 400);
    console.error('recommend-clubs failed:', err);
    return json({ error: 'Recommendations unavailable' }, 502);
  }
});

function validateAnswers(raw: unknown): Answers {
  const a = raw as Partial<Answers> | undefined;
  const interests = Array.isArray(a?.interests) ? a.interests : [];
  if (interests.length === 0 || !interests.every((i) => i in QUIZ.interests)) {
    throw new BadRequest('Invalid interests');
  }
  if (typeof a?.workingStyle !== 'string' || !(a.workingStyle in QUIZ.workingStyle)) {
    throw new BadRequest('Invalid workingStyle');
  }
  if (typeof a?.commitment !== 'string' || !(a.commitment in QUIZ.commitment)) {
    throw new BadRequest('Invalid commitment');
  }
  // Sorted and de-duplicated, so the same answers always make the same cache key.
  return {
    interests: [...new Set(interests)].sort(),
    workingStyle: a.workingStyle,
    commitment: a.commitment,
  };
}

async function askGemini(answers: Answers, clubs: Club[]): Promise<Pick[]> {
  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set');

  const label = (group: keyof typeof QUIZ, id: string) =>
    (QUIZ[group] as Record<string, string>)[id];

  const prompt = [
    'A Syracuse University student answered a club-matching quiz.',
    `Interests: ${answers.interests.map((i) => label('interests', i)).join('; ')}`,
    `How they like to take part: ${label('workingStyle', answers.workingStyle)}`,
    `Time they can give: ${label('commitment', answers.commitment)}`,
    '',
    'Clubs (id | name | category | description):',
    ...clubs.map((c) => `${c.id} | ${c.name} | ${c.category} | ${c.description}`),
    '',
    `Pick the ${MIN_RESULTS} to ${MAX_RESULTS} clubs that best fit this student, best match first.`,
    'Use only ids from the list. For each, write one reason under 20 words, addressed to the student as "you".',
  ].join('\n');

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 300,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: { id: { type: 'INTEGER' }, reason: { type: 'STRING' } },
              required: ['id', 'reason'],
            },
          },
        },
      }),
    },
  );

  if (!res.ok) {
    // 429 = free-tier rate limit hit.
    throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }

  const data = await res.json();
  const text = (data.candidates?.[0]?.content?.parts ?? [])
    .map((p: { text?: string }) => p.text ?? '')
    .join('');
  const parsed = JSON.parse(text);
  if (!Array.isArray(parsed)) throw new Error('Gemini reply was not a list');

  return parsed
    .filter((p) => Number.isInteger(p?.id) && typeof p?.reason === 'string')
    .map((p) => ({ id: p.id, reason: p.reason.trim().slice(0, 200) }));
}

/** Keeps only clubs that really exist, drops repeats, and adds display fields. */
function withClubDetails(picks: Pick[], clubs: Club[]) {
  const byId = new Map(clubs.map((c) => [c.id, c]));
  const seen = new Set<number>();
  const results = [];
  for (const pick of picks) {
    const club = byId.get(pick.id);
    if (!club || seen.has(pick.id)) continue;
    seen.add(pick.id);
    results.push({
      id: club.id,
      name: club.name,
      description: club.description,
      category: club.category,
      reason: pick.reason,
    });
    if (results.length === MAX_RESULTS) break;
  }
  return results;
}

async function sha256(text: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}
