import { test, expect } from "@playwright/test";

test.describe("Claims Operations Hub", () => {
  test("renders telemetry cards, statutory DPDP badge, and claim roster", async ({ page }) => {
    await page.goto("/claims");

    // Header & Hospital Context
    await expect(page.locator("h1")).toContainText("Claims Operations Hub");
    await expect(page.getByText(/Nashik Insurance Desk/i)).toBeVisible();

    // DPDP Act 2023 India Hosting Badge
    await expect(page.getByText(/DPDP Audit Trail: Active \(Mumbai Region\)/i)).toBeVisible();

    // 4 Key Telemetry Cards
    await expect(page.getByText("₹1,36,000")).toBeVisible();
    await expect(page.getByText("Deductions Prevented (Est.)")).toBeVisible();
    await expect(page.getByText("1 Open")).toBeVisible();
    await expect(page.getByText("Urgent TPA Queries")).toBeVisible();
    await expect(page.getByText("2.2 hrs")).toBeVisible();
    await expect(page.getByText("Avg Discharge Wait")).toBeVisible();

    // Benchmark Claims Roster (CLM-3381, CLM-3382, CLM-3385)
    await expect(page.getByText("CLM-3381").first()).toBeVisible();
    await expect(page.getByText("Rajendra Pawar").first()).toBeVisible();
    await expect(page.getByText("CLM-3382", { exact: true })).toBeVisible();
    await expect(page.getByText("Sunita Deshmukh").first()).toBeVisible();
    await expect(page.getByText("CLM-3385", { exact: true })).toBeVisible();
    await expect(page.getByText("Imran Shaikh").first()).toBeVisible();
  });

  test("filters claim table by operational status", async ({ page }) => {
    await page.goto("/claims");

    // Filter by Queries Open
    await page.getByRole("button", { name: /Queries Open/i }).click();
    await expect(page.getByText("CLM-3381").first()).toBeVisible();
    await expect(page.getByText("Showing 1 of 3 claims")).toBeVisible();

    // Reset to All
    await page.getByRole("button", { name: /All Active Claims/i }).click();
    await expect(page.getByText("Showing 3 of 3 claims")).toBeVisible();
  });
});
