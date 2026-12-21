import { expect, test } from "@playwright/test";

const MOCK_API_URL = "http://localhost:4010";

test.describe.configure({ mode: "serial" });

test.describe("Changelog page", () => {
  test("renders version headings and entries from the SSR-fetched changelog", async ({ page }) => {
    await page.goto("/changelog");

    await expect(page.getByRole("heading", { level: 1, name: "Changelog" })).toBeVisible();
    await expect(page.getByText("v1.2.0")).toBeVisible();
    await expect(page.getByText("v1.1.0")).toBeVisible();
    await expect(page.getByText("Added the contributor leaderboard endpoint.")).toBeVisible();
    await expect(page.getByText("Changed rate limits for the Hobby tier.")).toBeVisible();
  });

  test("falls back to the empty state when the backend returns 500", async ({ page }) => {
    await fetch(`${MOCK_API_URL}/__control__/changelog-fail`, { method: "PUT" });
    // The page's fetch uses `revalidate: 300`, so the previous test's 200 response
    // is in Next's data cache. In dev, a `cache-control: no-cache` request header
    // (i.e. a hard refresh) bypasses that cache so the forced 500 is actually seen.
    await page.setExtraHTTPHeaders({ "cache-control": "no-cache" });
    try {
      await page.goto("/changelog");
      await expect(page.getByText("No changelog entries yet.")).toBeVisible();
    } finally {
      await fetch(`${MOCK_API_URL}/__control__/changelog-fail`, { method: "DELETE" });
    }
  });
});
