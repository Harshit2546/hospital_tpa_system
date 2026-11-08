import { test, expect } from "@playwright/test";

test.describe("Journey C: Doctor Mobile Authorization Portal", () => {
  test("enforces PIN security, single-use token, and digital diagnosis sign-off", async ({ page }) => {
    // 1. Doctor opens the secure token link received via SMS/WhatsApp
    await page.goto("/doctor/sign/tok-dr-singh-9921");

    await expect(page.getByText("Treating Physician Portal")).toBeVisible();
    await expect(page.getByText(/Dr\. Aniruddha Patil/i)).toBeVisible();
    await expect(page.getByText("Single-Use", { exact: true })).toBeVisible();
    await expect(page.getByText("Patient Data Security Check")).toBeVisible();

    const pinInput = page.locator("input[type='password']");
    await expect(pinInput).toBeVisible();

    // 2. Security: Enter incorrect PIN to test brute-force protection
    await pinInput.fill("9999");
    const verifyBtn = page.getByRole("button", { name: /Verify & View Note/i });
    await expect(verifyBtn).toBeEnabled();
    await verifyBtn.click();
    await expect(page.getByText(/Invalid verification code/i)).toBeVisible();

    // 3. Enter authentic 4-digit PIN (1234)
    await pinInput.fill("1234");
    await expect(verifyBtn).toBeEnabled();
    await verifyBtn.click();

    // 4. Clinical notes unlocked for review
    await expect(page.getByText(/Photographed Doctor Note/i)).toBeVisible();
    await expect(page.getByText(/Laparoscopic Cholecystectomy/i)).toBeVisible();

    // 5. Doctor electronically authorizes pre-authorization
    const confirmNoteBtn = page.getByRole("button", { name: /Confirm Note/i });
    await expect(confirmNoteBtn).toBeVisible();
    await confirmNoteBtn.click();

    // Verify confirmation banner & cashless pre-authorization authorization
    await expect(page.getByText(/Diagnosis Confirmed/i)).toBeVisible();
    await expect(page.getByText(/The insurance desk has been authorized to proceed/i)).toBeVisible();
  });
});
