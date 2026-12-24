// Minimal stub HTTP server standing in for pub-api during e2e tests.
//
// Server components (e.g. src/app/leaderboard/page.tsx) call `fetch()`
// directly against `getServerApiUrl()` during SSR, on the Next.js server
// process itself — Playwright's `page.route()` only intercepts requests
// made by the browser, so it can't mock these. Pointing the Next webServer's
// `API_URL` env var at this stub instead lets SSR-fetching pages be tested
// end to end with canned data.
//
// Plain CommonJS with no dependencies so it can run directly via `node`,
// started as its own Playwright `webServer` entry (see playwright.config.ts).
const http = require("node:http");

const PORT = process.env.MOCK_API_PORT ? Number(process.env.MOCK_API_PORT) : 4010;

const LEADERBOARD_PERIOD = {
  since: "2026-01-01T00:00:00.000Z",
  leaderboard: [
    {
      rank: 1,
      userId: "mock-1",
      displayName: "Alice Mock",
      username: "alicemock",
      totalAdded: 42,
      totalEdits: 8,
      totalContributions: 50,
      streak: 3,
      badges: [],
      nextBadges: [],
      rankChange: 1,
      previousRank: 2,
      previousTotalContributions: 40,
    },
    {
      rank: 2,
      userId: "mock-2",
      displayName: "Bob Mock",
      username: "bobmock",
      totalAdded: 20,
      totalEdits: 15,
      totalContributions: 35,
      streak: 0,
      badges: [],
      nextBadges: [],
      rankChange: -1,
      previousRank: 1,
      previousTotalContributions: 45,
    },
    {
      rank: 3,
      userId: "mock-3",
      displayName: "Carol Mock",
      username: "carolmock",
      totalAdded: 10,
      totalEdits: 5,
      totalContributions: 15,
      streak: 1,
      badges: [],
      nextBadges: [],
      rankChange: 0,
      previousRank: 3,
      previousTotalContributions: 15,
    },
  ],
};

const CHANGELOG = {
  data: [
    {
      version: "1.2.0",
      date: "2026-01-01",
      items: [
        { type: "added", text: "Added the contributor leaderboard endpoint." },
        { type: "fixed", text: "Fixed pagination on large result sets." },
      ],
    },
    {
      version: "1.1.0",
      date: "2025-12-01",
      items: [{ type: "changed", text: "Changed rate limits for the Hobby tier." }],
    },
  ],
};

const ROUTES = {
  "/api/v1/contributors/leaderboard": {
    data: {
      generatedAt: "2026-01-01T12:00:00.000Z",
      periods: {
        "7d": LEADERBOARD_PERIOD,
        "30d": LEADERBOARD_PERIOD,
        "90d": LEADERBOARD_PERIOD,
        all: LEADERBOARD_PERIOD,
      },
    },
  },
  // src/app/pubs/in/[city]/page.tsx resolves a city slug via /filters, then
  // fetches that city's pubs; "Leeds" matches the "leeds" slug under test.
  "/api/v1/filters": {
    data: { cities: ["Leeds"] },
  },
  "/api/v1/pubs?city=Leeds&limit=50": {
    data: [
      { id: "mock-pub-1", name: "The Mock Angel", city: "Leeds", area: "City Centre" },
      { id: "mock-pub-2", name: "The Mock Oak", city: "Leeds" },
    ],
    pagination: { total: 2 },
  },
  "/api/v1/changelog": CHANGELOG,
};

// Toggled by e2e/tests/changelog.spec.ts (via the /__control__/changelog-fail
// endpoint below) to exercise the SSR page's backend-500 fallback, since
// Playwright's page.route() can't intercept the Next.js server's own fetch.
let changelogFailing = false;

const server = http.createServer((req, res) => {
  req.resume();

  if (req.url === "/__control__/changelog-fail") {
    changelogFailing = req.method === "PUT";
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url === "/api/v1/changelog" && changelogFailing) {
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "mock-api-server: forced failure" }));
    return;
  }

  const body = req.url ? ROUTES[req.url] : undefined;
  if (!body) {
    // Deliberately not 404: SSR callers like src/app/pubs/[id]/layout.tsx
    // treat a 404 as "this resource doesn't exist" and call notFound(). For
    // routes we don't stub, mimic an unavailable backend instead so pages
    // fall back to their client-side fetch (which tests mock via page.route).
    res.writeHead(503, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "not stubbed by mock-api-server" }));
    return;
  }
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
});

server.listen(PORT, () => {
  // biome-ignore lint/suspicious/noConsole: startup confirmation for a test-only server
  console.log(`mock-api-server listening on :${PORT}`);
});
