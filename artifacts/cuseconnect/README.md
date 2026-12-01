# CuseConnect

Club-matching app for Syracuse University. Vite + React + React Router, styled with CSS Modules.

This is the **single** app for the whole team — every feature is a folder under `src/features/`,
sharing one `package.json`, one router, and one set of design tokens.

## Getting started

Requires **Node 20+** ([nodejs.org](https://nodejs.org), or `winget install OpenJS.NodeJS.LTS`).

```bash
cd artifacts/cuseconnect
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173). `/` is the organizations page; the
sidebar's Quiz link goes to `/quiz/1`.

Opening `index.html` straight from disk shows a blank page: the browser can't run `.jsx`, so the
app only works through `npm run dev` (or a `npm run build` served by `npm run preview`).

Other scripts: `npm run build`, `npm run preview`, `npm run db:check`.

## Connecting to the database

The team shares one [Supabase](https://supabase.com) project (hosted Postgres). Ask a teammate for
an invite to the **CuseConnect** project if you don't see it in your dashboard.

1. Copy the env template: `cp .env.example .env.local`
2. In the Supabase dashboard, open **Project Settings → API** and paste the **Project URL** and
   **anon public** key into `.env.local`.
3. Check the connection: `npm run db:check` — it should list the seeded clubs.
4. Restart `npm run dev` if it was already running (Vite reads env files on startup).

**Demo mode:** set `VITE_DEMO_MODE=true` in `.env.local` to load clubs from local sample data
(`src/features/organizations/data/demoClubs.js`) instead of Supabase. No keys needed, and a
"Demo mode" banner shows on every page so sample clubs are never mistaken for real ones. Demo and
real data never mix — read clubs through `getClubs()`, which is the only place that checks the flag.

In code, import the shared client — don't create a new one:

```js
import { supabase } from '../../../lib/supabaseClient';

const { data, error } = await supabase.from('clubs').select('*');
```

**Keys:** `.env.local` is git-ignored, so keys stay off GitHub. The anon key ends up in the
browser anyway — Row Level Security is what protects the data. **Never** use or commit the
`service_role` key; it bypasses every security rule.

**Schema:** `supabase/setup.sql` creates the tables, security policies, and sample clubs. It's
already been run on the shared project; re-run it in the SQL Editor after changing it (it's safe
to run twice).

| Table            | What it holds                     | App can…           |
| ---------------- | --------------------------------- | ------------------ |
| `clubs`          | name, description, category, tags | read               |
| `quiz_responses` | quiz answers as JSON              | insert (not read)  |
| `quiz_recommendations` | cached Gemini picks, no student data | nothing (Edge Function only) |
| `events`         | upcoming events                    | read; signed-in students can post |
| `club_requests`, `funding_requests` | form submissions | insert; read own (staff read all) |
| `profiles`       | student name, major, birthdate     | read/write own row |
| `staff`          | staff user ids                     | read own row |

## AI club recommendations

`/results` calls the `recommend-clubs` Supabase Edge Function
(`supabase/functions/recommend-clubs/index.ts`), which asks Google Gemini's **free tier** to pick
3–5 clubs from the `clubs` table for the student's quiz answers.

- **Stays free:** picks are cached in `quiz_recommendations`, so Gemini is only called for a new
  combination of answers. Only quiz answers and club id/name/category/description are sent, and
  the reply is capped at 300 tokens.
- **Never breaks:** if Gemini errors or hits its rate limit, the app matches clubs by category
  instead (`src/features/quiz/data/matchClubs.js`). Demo mode always uses this fallback.
- **Private:** the Gemini key lives only in Supabase secrets, and no student info is sent.

One-time setup (whoever owns the Supabase project):

1. Get a free API key at [Google AI Studio](https://aistudio.google.com/apikey) (no credit card).
2. Re-run `supabase/setup.sql` in the SQL Editor (adds the `quiz_recommendations` table).
3. From `artifacts/cuseconnect`, deploy the function and set the key:

   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase secrets set GEMINI_API_KEY=<your-key>
   npx supabase functions deploy recommend-clubs
   ```

   No CLI? In the dashboard, open **Edge Functions → Deploy a new function → Via editor**, name it
   `recommend-clubs`, paste `index.ts`, and add `GEMINI_API_KEY` under **Edge Functions → Secrets**.

Optional secret `GEMINI_MODEL` overrides the model (default `gemini-flash-lite-latest`). Failures
show in the dashboard under **Edge Functions → recommend-clubs → Logs**. The results page says
"Picked for you by AI" when Gemini answered and "Matched to the interests you picked" for the
fallback.

## Layout

```
src/
  main.jsx              entry — mounts <App/> inside <BrowserRouter>
  App.jsx               every route, for every feature
  styles/
    tokens.css          colors, spacing, type — the single source of design values
    global.css          resets, body styles, the .srOnly helper
  assets/               images imported by components (e.g. the logo)
  components/           shared UI, used by 2+ features
    AppLayout.jsx       sidebar + top bar around every page
    Sidebar.jsx         main navigation
    DemoBanner.jsx      "Demo mode" notice, shown while VITE_DEMO_MODE=true
  lib/
    supabaseClient.js   the one shared database client
    demoMode.js         isDemoMode() — reads VITE_DEMO_MODE
  features/
    organizations/      home page: club listing
      data/             getClubs() and demo-mode sample clubs
      pages/            OrganizationsPage
      components/       OrgCard
    quiz/               3-question matching quiz
      data/             mock question content
      context/          answer state shared across quiz steps
      pages/            QuizPage, ResultsPage
      components/       quiz-only UI
```

## Conventions

- **One CSS Module per component**, colocated next to the `.jsx`. Keeps four people out of each
  other's way in git.
- **No raw hex values** in component CSS — reference `var(--ink)` and friends from `tokens.css`.
- **Feature-first.** New work starts in `src/features/<name>/`. A component moves up to
  `src/components/` only once a second feature needs it.
- **Real form controls.** Selectable cards wrap a real `<input>` hidden with `.srOnly`, so keyboard
  and screen-reader behavior comes from the browser rather than hand-rolled handlers.

## Adding a feature

1. `src/features/<name>/` with `pages/`, `components/`, and `data/` as needed.
2. Add its route to `src/App.jsx`, inside the `<AppLayout />` route so it gets the sidebar.
3. Give its sidebar entry a `to` in `src/components/Sidebar.jsx` (entries without one show as "Soon").
4. Pull design values from `styles/tokens.css`.

## Linking between pages

Pages are components, not separate HTML files. Link to a route with React Router's `<Link>` (or
`<NavLink>` for navigation that highlights the current page), never `<a href="other.html">`:

```jsx
import { Link } from 'react-router-dom';

<Link to="/quiz/1">Take the quiz</Link>
```

A plain `<a href>` reloads the whole app, which wipes in-memory state such as quiz answers.

## Current status

Every page needs a signed-in student; logged-out visitors are sent to `/login`, which returns them
to the page they asked for (or Home). Log out and the profile are in the top bar.

| Route | Page |
| --- | --- |
| `/login`, `/register` | Sign in / create account |
| `/` | Explore Clubs (Supabase `clubs`) |
| `/events` | Upcoming events (Supabase `events` + events posted through the Event Request form) |
| `/saved` | Saved Orgs |
| `/quiz/1`–`/quiz/3` → `/results` | Matching quiz → AI recommendations; `/results` is also "My Matches" |
| `/forms` | Forms list + "Your submissions" → `/forms/event-request`, `/forms/funding-request` |
| `/start-a-club` | Submit a new club for approval; lists your requests and their status |
| `/manage-clubs` | Staff only: approve/reject club and funding requests |
| `/profile` | Account email, editable details, saved clubs |

Everything is stored in Supabase:

| Page | Table | Notes |
| --- | --- | --- |
| Event Request | `events` | Shows on `/events` right away |
| Funding Request | `funding_requests` | Students see their own; staff review |
| Start a Club | `club_requests` | Approving adds the club to `clubs`, so it appears on Explore Clubs and in quiz matches |
| Profile | `profiles` | One row per student |
| — | `staff` | Who can open Manage Clubs |

Uploaded files (constitutions, receipts) are recorded by name only; there's no file storage yet.

**Making someone staff:** run this in the Supabase SQL Editor (they must have signed up first):

```sql
insert into public.staff (user_id)
select id from auth.users where email = 'someone@syr.edu';
```

**Tests** never touch the shared database: `src/test/setup.js` blocks real network requests and
signs tests in as a staff member. Use `src/test/fakeSupabase.js` for an in-memory database.

**Not in the app:** Friends (still "Soon": only placeholder content existed). The standalone HTML
files in `artifacts/` (`forms.html`, `event_request.html`, `funding_request.html`, `submit_club.html`,
`staff.html`, `profile.html`, `friends.html`, `welcome.html`, `Login.html`, `club-discovery_1.html`,
`homescreen/`, `connected_pages/`) are the original mockups. The React pages above replace them;
don't link to them from the app.
