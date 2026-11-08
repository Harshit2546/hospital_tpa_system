import { test, expect } from "@playwright/test";

test.describe("Admin Rules Matrix & TPA Query Inbox", () => {
  test("Scope Inheritance Matrix calculates dynamic checklist rules in real time", async ({ page }) => {
    await page.goto("/admin/rules");

    // Header & Active Rules
    await expect(page.locator("h1")).toContainText(/Checklist Rules & Scope Inheritance Matrix/i);
    await expect(page.getByText(/Live Resolved-Checklist Simulator \(WYSIWYG\)/i)).toBeVisible();

    // 4-Tier Inheritance Priority Badges
    await expect(page.getByText(/Priority 1: Payer \+ Procedure/i).first()).toBeVisible();
    await expect(page.getByText(/Priority 4: Global Default/i).first()).toBeVisible();

    // Verify resolved checklist contains mandatory docs
    await expect(page.getByText("ID_PROOF").first()).toBeVisible();
    await expect(page.getByText("DOCTOR_NOTES").first()).toBeVisible();
  });

  test("TPA Query Inbox displays SLA countdown and auto-reply drafter", async ({ page }) => {
    await page.goto("/queries");

    // Header
    await expect(page.locator("h1")).toContainText(/TPA Query Management Inbox/i);

    // Active Ticket Details
    await expect(page.getByText("CLM-3381").first()).toBeVisible();
    await expect(page.getByText("Rajendra Pawar").first()).toBeVisible();
    await expect(page.getByText(/Company B \(TPA\)/i).first()).toBeVisible();

    // AI Query Summary & Urgency Countdown
    await expect(page.getByText(/AI Extraction: Requested Requirements/i)).toBeVisible();
    await expect(page.getByText(/TPA requires latest USG Abdomen report/i).first()).toBeVisible();

    // Send Reply Action (stops SLA urgency clock)
    const sendReplyBtn = page.getByRole("button", { name: /Send Query Reply & Stop Clock/i });
    await expect(sendReplyBtn).toBeVisible();
    await sendReplyBtn.click();

    // Confirmation Toast & Status Update
    await expect(page.getByText(/Query Reply Sent to Company B \(TPA\)!/i)).toBeVisible();
  });
});
