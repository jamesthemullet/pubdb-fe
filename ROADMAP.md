# Product Roadmap — PubDB

The core loop already works: search, view a pub's details, add or edit an entry. What's missing
is anything that helps a user discover more pubs once they've found one they like, and structured
data so search engines can index individual pub pages. Everything below is scored against four
jobs:

- **Acquisition** — brings new visitors in
- **Engagement** — deepens a single visit
- **Retention** — earns a repeat visit
- **Fun** — no metric, just delight

Every feature is broken into a **PR sequence** — each step small enough for a human to review in
about 15 minutes. Genuinely atomic changes are left as one PR. Tick a step off once its PR merges. Features needing a `pubdbapi`
change are noted as such — coordinate with that repo's own roadmap rather than treating it as a
frontend-only PR.

## Now (ship in weeks — reuses existing infra)

### 1. Search filters — *Engagement*
Filter search results by amenity (beer garden, dog-friendly, etc.) rather than only free-text
search.

- [x] Filter UI controls added to the existing search page.
- [x] Wire the filters into the existing search request/query params, assuming the `pubdbapi`
  search endpoint already accepts amenity filters — **verify this first**; if it doesn't, this
  step depends on a `pubdbapi` change, not a `pubdb-fe` one.

### 2. Pub structured data — *Acquisition, SEO*
LocalBusiness structured data on each pub's detail page so search engines can show opening
hours/ratings directly.

- [x] **One PR.** A single JSON-LD block added to the pub detail page from fields already fetched.

### 3. Nearby pubs — *Engagement, Retention*
On a pub's detail page, show a few nearby pubs so a visit doesn't dead-end after one entry.

- [x] A distance-sorting pure function (client-side, given the current pub + a list) + tests,
  assuming the `pubdbapi` pub records already carry lat/long — **verify this first**.
- [x] Component rendering the nearby-pubs list on the pub detail page.

## Next (this quarter — depends on `pubdbapi`)

### 4. Save/favourite a pub — *Retention*
Let a user bookmark pubs to come back to — needs persistence, which doesn't exist on the
frontend today.

- [ ] **Depends on `pubdbapi`:** a favourites/bookmarks endpoint scoped to a user — out of scope
  for this repo's PRs; coordinate via `pubdbapi`'s own roadmap.
- [ ] Once available: a "save" button on pub cards/detail pages wired to it.
- [ ] A "my saved pubs" page.

### 5. City & amenity landing pages — *Data quality, Developer sign-ups, SEO*
Server-rendered, indexable pages such as `/pubs/in/manchester` and
`/pubs/in/manchester/dog-friendly`, built entirely from existing pub data. These target the
searches people actually make ("dog-friendly pubs in Leeds", "craft beer pubs in Bristol") and
grow automatically as the database grows — content that needs no writing. Today `/pubs` is a
client component that fetches in the browser, so none of its results are indexable, and
individual pub pages aren't in `sitemap.ts` either.

The visitors these pages attract are mostly pub-goers, who won't buy the API. So every city and
amenity page has two other jobs: **get visitors to improve the data** (fill in missing details,
add missing pubs), and **show developers the API behind the page** (the exact request that
returns this list, with a sign-up link).

- [x] **Depends on `pubdbapi` — verify first:** the pubs endpoint can filter by `city` (amenity
  filters via `amenities[key]=true` already exist), and there's a way to list cities with pub
  counts. If either is missing, that's a `pubdbapi` change, not a `pubdb-fe` one.
- [x] A pure `citySlug` helper (`"Newcastle upon Tyne"` ↔ `newcastle-upon-tyne`) + an amenity
  key ↔ URL slug map built from `PUB_AMENITY_FIELDS` (`isDogFriendly` ↔ `dog-friendly`) + tests.
- [x] `/pubs/in/[city]` server-rendered page: heading, intro line with the pub count, list of pub
  cards linking to `/pubs/[id]`, `generateMetadata` with a unique title/description, and a
  404 for unknown or empty cities.
- [x] "Help improve {city}" panel on the city page: uses the existing `pubCompletenessScore` to
  list the least complete pubs in the city with what each is missing ("missing opening hours,
  phone") and a link to edit each one, plus a "Know a pub we're missing?" link to `/add-pub`.
  Logged-out visitors are sent through sign-up first, which also puts them one step from an API
  key.
- [x] `/add-pub` reads an optional `?city=` query param and prefills the city field, so the
  panel's link lands with the city already filled in.
- [x] "Get this data via the API" panel on the city page: the exact request for this page
  (`GET /pubs?city=Leeds`), a trimmed sample JSON response built from the pubs already on the
  page, a copy button (reuse the docs `CopyButton`), and links to `/docs`, pricing and
  `/register`. Include the pure request-builder helper and its tests in this step.
- [ ] `/pubs/in/[city]/[amenity]` page reusing the city page's components, filtered by one amenity.
  Only render (and only link to) combinations with at least ~3 pubs, to avoid thin pages. Reuse
  both panels: the API panel shows the amenity filter in its request
  (`GET /pubs?city=Leeds&amenities[isDogFriendly]=true`), and the help panel prompts visitors to
  confirm this amenity on pubs where it's still unknown.
- [ ] `ItemList` JSON-LD on both page types, alongside the existing per-pub `pubJsonLd`.
- [ ] Add the city/amenity pages — and individual pub pages — to `sitemap.ts`, generated from the
  city-list endpoint. Split into a sitemap index if it passes Next's per-file limit.
- [ ] Internal links: "More pubs in {city}" on the pub detail page, and a "Browse by city" section
  on the homepage, so crawlers and visitors can reach the new pages.

### 6. Admin user dashboard — *Internal tooling*
An admin-only `/admin` area that shows who has signed up and how they use the API: who never made
a request, who tried it and left, and who keeps hitting their tier's rate limit and is ready for an
upgrade. Today this takes hand-written SQL. `AuthContext` already exposes `isAdmin`. The
API enforces admin access with a 403, so the frontend guard only keeps non-admins from seeing an
empty page.

- [ ] **Depends on `pubdbapi`:** `GET /admin/users` (summary list plus `totals` and an engagement
  label per user) and `GET /admin/users/:id` (per-user detail). These are planned in that repo's
  roadmap as "Admin user dashboard". Don't start the steps below until they ship.
- [ ] `src/app/admin/layout.tsx` guard: redirect to `/` unless `isAdmin`, with `noindex` metadata,
  and keep `/admin` out of `sitemap.ts` and `robots.ts`. Spec tests cover admin, non-admin and
  logged out.
- [ ] `/admin` users page: four summary tiles (users, sign-ups in the last 7 days, active in the last
  7 days, rate-limited in the last 30 days), then a sortable, paginated users table with an
  engagement badge per row (`never-started` / `tried-and-left` / `active` / `hitting-limits`) and a
  filter by badge. Spec tests cover rendering, sorting and the empty state.
- [ ] `/admin/users/[id]` detail page: profile, keys, a breakdown table by endpoint and status code,
  and a 30-day daily-requests chart. Spec tests.
- [ ] Add an "Admin" link to the sidebar (`src/app/components/sidebar/sidebar.tsx`), shown only when
  `isAdmin`. Add an e2e test: an admin can open `/admin` and drill into a user; a non-admin is
  redirected.

### 7. User ratings of pubs — *Engagement, Retention*
Signed-in users give a pub an overall score from 0 to 10, and the pub detail page shows the number
of ratings and the average. There's no rating data anywhere today, so for pub-goers it's a reason
to sign up and come back. This is a **website-only** feature: pub rating data isn't exposed on
`/api/v1`, so it doesn't appear on the docs, playground or pricing pages.

Decided with `pubdbapi` (30 November 2026, see its ROADMAP feature 10 for the full list):

- whole numbers 0–10, one overall score per user per pub, no text reviews
- any signed-in user with a verified email can rate; closed pubs keep their ratings but take no new
  ones (a user can still clear theirs)
- the count is shown to everyone, logged-out visitors included; the average is shown once a pub
  has at least 3 ratings. Individual ratings are private: only the summary and your own score
- ratings are **not** contributions: they never change leaderboard rank or perks. They get their
  own badges (First Round, Pub Crawler, Connoisseur, Well Travelled) and a "Pubs rated" stat

- [ ] **Depends on `pubdbapi`:** feature 10 "User ratings of pubs" in that repo's roadmap: the
  `PubRating` migration and `GET`/`PUT`/`DELETE /pubs/:id/rating`. Don't start the steps below
  until the rating routes ship. The badge and leaderboard steps also need its badge and
  `pubsRated` steps.
- [ ] Route handlers in `src/app/api/pubs/[id]/rating/route.ts` proxying `GET`, `PUT` and `DELETE`
  to the backend, following the existing `src/app/api/pubs/[id]/route.ts` pattern, plus a
  `PubRatingSummary` type (`count`, `average | null`, `myScore?`) in `src/types/`. Spec tests cover
  success, unauthenticated, invalid score, closed pub and unknown pub.
- [ ] A `PubRating` component in `src/app/pubs/[id]/components/`: shows the count and average (or
  "Not enough ratings yet" while the average is `null`), and lets a signed-in user set, change or
  clear their own score with an 11-option 0–10 radio group (not a slider, not clickable spans):
  arrow-key navigable and compact enough to fit on a phone. Closed pubs show the summary with the
  input disabled, except for clearing an existing score. Built against stubbed data, with spec
  tests.
- [ ] Wire `PubRating` into `PubDisplayView`. Logged-out visitors see the summary plus a "Sign in
  to rate" link through the existing auth gate; signed-in users with an unverified email see a
  prompt to verify. Add an e2e test: a signed-in user rates a pub, reloads and sees their score,
  then clears it.
- [ ] Add `aggregateRating` (`ratingValue`, `ratingCount`, `bestRating: 10`, `worstRating: 0`) to
  `pubJsonLd` only when the pub has at least 3 ratings. Leave it out otherwise, since Google
  penalises thin ratings. Tests in `src/lib/pubJsonLd.spec.ts`.
- [ ] Add a "Pubs rated" column to `LeaderboardClient` for each period, from the leaderboard's new
  `pubsRated` field. The ordering doesn't change. Spec tests.
- [ ] Show the four rating badges, and rating badges in "next closest", wherever contribution
  badges are shown today. Spec tests.

---
*PubDB — product roadmap, 2 September 2026 (admin dashboard added 26 October 2026, user ratings added 30 November 2026)*
