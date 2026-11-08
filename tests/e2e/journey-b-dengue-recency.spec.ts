import { test, expect } from "@playwright/test";

test.describe("Journey B: Dengue Fever Recency Window (HDFC ERGO)", () => {
  test("enforces strict 24-hour recency constraint on platelet count report", async ({ page }) => {
    // Navigate to Dengue medical admission claim (claim-3)
    await page.goto("/claims/claim-3/docs");

    await expect(page.getByText("CLM-3385").first()).toBeVisible();
    await expect(page.getByText("Imran Shaikh").first()).toBeVisible();
    await expect(page.getByText(/Dengue fever with thrombocytopenia/i).first()).toBeVisible();

    // Verify resolved checklist displays Platelet Count slot with 24h recency badge
    const plateletSlot = page.locator("div", { hasText: "Platelet Count (CBC Lab Report)" }).first();
    await expect(plateletSlot).toBeVisible();
    await expect(plateletSlot.getByText(/Recency < 24h/i)).toBeVisible();

    // Verify unsorted tray holds the fresh repeat report (cbc_fresh_platelets_day3.pdf)
    await expect(page.getByText("cbc_fresh_platelets_day3.pdf").first()).toBeVisible();
  });
});
