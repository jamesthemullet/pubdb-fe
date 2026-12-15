import { expect, test } from "@playwright/test";

test.describe("Leaderboard page", () => {
  test("renders contributors from the SSR-fetched leaderboard data", async ({ page }) => {
    await page.goto("/leaderboard");

    await expect(
      page.getByRole("heading", { level: 1, name: "Contributor leaderboard" })
    ).toBeVisible();

    const table = page.getByRole("table");
    await expect(table.getByText("Alice Mock")).toBeVisible();
    await expect(table.getByText("Bob Mock")).toBeVisible();
    await expect(table.getByText("Carol Mock")).toBeVisible();
  });
});
