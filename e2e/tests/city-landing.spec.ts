import { expect, test } from "@playwright/test";

test.describe("City landing page", () => {
  test("renders heading, pub count and pub links for a known city slug", async ({ page }) => {
    await page.goto("/pubs/in/leeds");

    await expect(
      page.getByRole("heading", { level: 1, name: "Pubs in Leeds" })
    ).toBeVisible();
    await expect(page.getByText("2 pubs in Leeds on Pub DB.")).toBeVisible();

    await expect(
      page.getByRole("link", { name: /the mock angel/i }).first()
    ).toHaveAttribute("href", "/pubs/mock-pub-1");
    await expect(
      page.getByRole("link", { name: /the mock oak/i }).first()
    ).toHaveAttribute("href", "/pubs/mock-pub-2");

    await expect(page).toHaveTitle("Pubs in Leeds | Pub DB");
  });

  test("404s for a slug that matches no known city", async ({ page }) => {
    const response = await page.goto("/pubs/in/nonexistent-city-xyz");

    expect(response?.status()).toBe(404);
  });
});
