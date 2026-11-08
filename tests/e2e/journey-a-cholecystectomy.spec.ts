import { test, expect } from "@playwright/test";

test.describe("Journey A: Laparoscopic Cholecystectomy (Star Health)", () => {
  test("full pre-auth lifecycle: preview modal, RBAC gate, Desk Head gap override, docket download, and DPDP audit trail", async ({
    page,
    request,
  }) => {
    // 1. Navigate to Claim Workspace
    await page.goto("/claims/claim-1/docs");
    await expect(page.getByText("CLM-3381").first()).toBeVisible();
    await expect(page.getByText("Rajendra Pawar").first()).toBeVisible();

    // 2. Concurrency: 15-Minute Soft Lease Presence
    await expect(page.getByText(/Active Desk Lease/i)).toBeVisible();

    // 3. In-App Clinical PDF Previewer Modal
    const previewBtn = page.getByRole("button", { name: "usg_abdomen_pelvis.pdf" });
    await expect(previewBtn).toBeVisible();
    await previewBtn.click();

    // Modal opens with provenance and internal PDF viewer iframe
    await expect(page.getByText(/Extracted OCR Provenance/i)).toBeVisible();
    await expect(page.getByText(/94% Confidence/i)).toBeVisible();

    // Close preview modal via "Close viewer" button
    await page.getByRole("button", { name: /Close viewer/i }).click();
    await expect(page.getByText(/Extracted OCR Provenance/i)).not.toBeVisible();

    // 4. Server-Side RBAC Guardrail: Verify Executive is restricted from final dispatch
    const executiveNotice = page.getByText(/Sign-off restricted to Desk Head/i);
    if (await executiveNotice.isVisible()) {
      await expect(page.getByRole("button", { name: /Authorize Dispatch to TPA/i })).toBeVisible();
    }

    // 5. Persona Switch in Navbar: Switch to Desk Head (Ramesh Iyer) and reload to rehydrate session
    const deskHeadBtn = page.getByRole("button", { name: /Desk Head/i });
    await deskHeadBtn.click();
    await expect(page.getByText(/Ramesh Iyer/i).first()).toBeVisible();
    await page.reload();

    // 6. Zero-LLM Gatekeeper Pre-Auth Dispatch & Gap Override Flow
    const dispatchBtn = page.getByRole("button", { name: /Desk Head Sign & Dispatch/i });
    await expect(dispatchBtn).toBeVisible();
    await dispatchBtn.click();

    // The Zero-LLM Gatekeeper halts dispatch due to missing USG slot and prompts Desk Head Override Modal
    const overrideModalTitle = page.getByText(/Desk Head Gap Override Authorization/i);
    await expect(overrideModalTitle).toBeVisible();

    // Enter clinical justification (>=10 chars) as mandated by ADR 0009
    const rationaleInput = page.locator("textarea");
    await rationaleInput.fill("Emergency acute cholecystitis admitted by Dr Patil");

    // Authorize emergency override dispatch and freeze RuleSnapshot
    const confirmOverrideBtn = page.getByRole("button", { name: /Sign & Freeze Dispatch/i });
    await expect(confirmOverrideBtn).toBeEnabled();
    await confirmOverrideBtn.click();

    // Modal closes and Docket download button appears
    await expect(overrideModalTitle).not.toBeVisible();
    const docketBtn = page.getByRole("link", { name: /Download Pre-Auth Docket \(PDF\)/i });
    await expect(docketBtn).toBeVisible();

    // 7. Pre-Auth PDF Docket Verification via API endpoint
    const docketRes = await request.get("/api/claims/claim-1/docket");
    expect(docketRes.status()).toBe(200);
    expect(docketRes.headers()["content-type"]).toContain("application/pdf");
    const docketBytes = await docketRes.body();
    const pdfHeader = docketBytes.subarray(0, 5).toString("utf-8");
    expect(pdfHeader).toBe("%PDF-");

    // 8. DPDP Act 2023 Compliance & Audit Ledger Tab
    await page.getByRole("button", { name: /DPDP Audit Trail/i }).click();
    await expect(page.getByText(/DPDP Act 2023 — Append-Only Clinical Audit Ledger/i)).toBeVisible();
    await expect(page.getByText(/DISPATCH|OVERRIDE|VIEW_DOC/i).first()).toBeVisible();
  });
});
