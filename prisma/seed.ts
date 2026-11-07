import { PrismaClient, Role, PayerType, ProcedureCategory, ClaimStage, ClaimStatus, Requirement, SlotState, ProcessingState, ClockKind, ClockOwner, QueryState, DeadlineSource } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting seed for Cashless Claims OS (Nashik Hospital)...");

  // Clear existing data
  await prisma.aiRun.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.deduction.deleteMany();
  await prisma.doctorVerification.deleteMany();
  await prisma.tpaQuery.deleteMany();
  await prisma.slaClock.deleteMany();
  await prisma.claimEvent.deleteMany();
  await prisma.extractedField.deleteMany();
  await prisma.documentPage.deleteMany();
  await prisma.claimDocument.deleteMany();
  await prisma.gapOverride.deleteMany();
  await prisma.ruleSnapshot.deleteMany();
  await prisma.claim.deleteMany();
  await prisma.checklistRule.deleteMany();
  await prisma.documentType.deleteMany();
  await prisma.procedure.deleteMany();
  await prisma.payer.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.staff.deleteMany();

  const passwordHash = await bcrypt.hash("password123", 10);

  // 1. Staff
  const executive = await prisma.staff.create({
    data: {
      name: "Pooja Sharma",
      email: "pooja.executive@hospital.com",
      role: Role.EXECUTIVE,
      passwordHash,
      canApprove: false,
      dept: "Insurance Desk",
    },
  });

  const deskHead = await prisma.staff.create({
    data: {
      name: "Ramesh Kulkarni",
      email: "ramesh.head@hospital.com",
      role: Role.DESK_HEAD,
      passwordHash,
      canApprove: true,
      dept: "Insurance Desk Head",
    },
  });

  const doctor = await prisma.staff.create({
    data: {
      name: "Dr. Aniruddha Patil",
      email: "dr.patil@hospital.com",
      role: Role.DOCTOR,
      phone: "+919822012345",
      passwordHash,
      dept: "General Surgery",
    },
  });

  console.log("✓ Staff seeded");

  // 2. Payers
  const payerB = await prisma.payer.create({
    data: {
      name: "Company B (TPA)",
      type: PayerType.TPA,
      emailDomain: "companyb-tpa.in",
      preAuthSlaMins: 60,
      dischargeSlaMins: 180,
      defaultQueryReplyMins: 240, // 4 hours
    },
  });

  const payerC = await prisma.payer.create({
    data: {
      name: "Company C (Insurer)",
      type: PayerType.INSURER,
      emailDomain: "companyc-insurance.in",
      preAuthSlaMins: 60,
      dischargeSlaMins: 180,
      defaultQueryReplyMins: 240,
    },
  });

  const payerD = await prisma.payer.create({
    data: {
      name: "Company D (TPA)",
      type: PayerType.TPA,
      emailDomain: "companyd-health.in",
      preAuthSlaMins: 60,
      dischargeSlaMins: 180,
      defaultQueryReplyMins: 240,
    },
  });

  console.log("✓ Payers seeded");

  // 3. Procedures
  const procGallBladder = await prisma.procedure.create({
    data: {
      name: "Gall bladder removal (Laparoscopic Cholecystectomy)",
      category: ProcedureCategory.SURGICAL,
      benchmarkCost: 75000,
    },
  });

  const procKnee = await prisma.procedure.create({
    data: {
      name: "Total knee replacement (Unilateral)",
      category: ProcedureCategory.SURGICAL,
      benchmarkCost: 185000,
    },
  });

  const procDengue = await prisma.procedure.create({
    data: {
      name: "Dengue fever with thrombocytopenia",
      category: ProcedureCategory.MEDICAL,
      benchmarkCost: 45000,
    },
  });

  console.log("✓ Procedures seeded");

  // 4. Document Types
  const dtIdProof = await prisma.documentType.create({
    data: {
      code: "ID_PROOF",
      label: "Government ID Proof (Aadhaar / Voter ID / PAN)",
      keywords: ["aadhaar", "unique identification", "pan", "government of india", "voter id"],
    },
  });

  const dtDoctorNotes = await prisma.documentType.create({
    data: {
      code: "DOCTOR_NOTES",
      label: "Treating Doctor Initial Assessment Notes",
      keywords: ["doctor", "history of present illness", "clinical findings", "pulse", "bp", "vitals", "rx"],
    },
  });

  const dtUltrasound = await prisma.documentType.create({
    data: {
      code: "ULTRASOUND_REPORT",
      label: "Ultrasound Abdomen / Pelvis Report",
      keywords: ["usg", "ultrasound", "calculi", "cholelithiasis", "gallbladder", "distended"],
    },
  });

  const dtImplantSticker = await prisma.documentType.create({
    data: {
      code: "IMPLANT_STICKER",
      label: "Implant Sticker, Barcode & Invoice Copy",
      keywords: ["implant", "femoral component", "tibial tray", "polyethylene", "lot number", "barcode"],
    },
  });

  const dtPolicyCopy = await prisma.documentType.create({
    data: {
      code: "POLICY_COPY",
      label: "Health Insurance Policy Card / Schedule",
      keywords: ["policy number", "sum insured", "tpa id", "valid from", "beneficiary", "insurer"],
    },
  });

  const dtPlateletReport = await prisma.documentType.create({
    data: {
      code: "PLATELET_REPORT",
      label: "Complete Blood Count & Platelet Report",
      keywords: ["platelet count", "cbc", "haemoglobin", "wbc", "thrombocytopenia", "cells/cumm"],
    },
  });

  console.log("✓ Document Types seeded");

  // 5. Checklist Rules (Hierarchy)
  // Priority 4: Global Defaults
  await prisma.checklistRule.create({
    data: {
      scopeKey: "G",
      stage: ClaimStage.PRE_AUTH,
      docTypeId: dtIdProof.id,
      requirement: Requirement.MANDATORY,
      minCount: 1,
      updatedById: deskHead.id,
    },
  });

  await prisma.checklistRule.create({
    data: {
      scopeKey: "G",
      stage: ClaimStage.PRE_AUTH,
      docTypeId: dtDoctorNotes.id,
      requirement: Requirement.MANDATORY,
      minCount: 1,
      updatedById: deskHead.id,
    },
  });

  // Priority 3: Procedure Only
  // Knee Replacement needs implant sticker
  await prisma.checklistRule.create({
    data: {
      scopeKey: `P:${procKnee.id}`,
      procedureId: procKnee.id,
      stage: ClaimStage.PRE_AUTH,
      docTypeId: dtImplantSticker.id,
      requirement: Requirement.MANDATORY,
      minCount: 1,
      updatedById: deskHead.id,
    },
  });

  // Dengue Enhancement needs latest platelet count (maxAgeHours: 24)
  await prisma.checklistRule.create({
    data: {
      scopeKey: `P:${procDengue.id}`,
      procedureId: procDengue.id,
      stage: ClaimStage.ENHANCEMENT,
      docTypeId: dtPlateletReport.id,
      requirement: Requirement.MANDATORY,
      minCount: 1,
      maxAgeHours: 24, // Recency requirement
      updatedById: deskHead.id,
    },
  });

  // Priority 2: Payer Only
  // Company C requires Policy Copy
  await prisma.checklistRule.create({
    data: {
      scopeKey: `I:${payerC.id}`,
      payerId: payerC.id,
      stage: ClaimStage.PRE_AUTH,
      docTypeId: dtPolicyCopy.id,
      requirement: Requirement.MANDATORY,
      minCount: 1,
      updatedById: deskHead.id,
    },
  });

  // Priority 1: Payer + Procedure
  // Company B + Gall Bladder requires Ultrasound Report
  await prisma.checklistRule.create({
    data: {
      scopeKey: `IP:${payerB.id}:${procGallBladder.id}`,
      payerId: payerB.id,
      procedureId: procGallBladder.id,
      stage: ClaimStage.PRE_AUTH,
      docTypeId: dtUltrasound.id,
      requirement: Requirement.MANDATORY,
      minCount: 1,
      updatedById: deskHead.id,
    },
  });

  console.log("✓ Checklist Rules seeded");

  // 6. Patients
  const patient1 = await prisma.patient.create({
    data: {
      name: "Rajendra Pawar",
      age: 48,
      gender: "Male",
      policyNumber: "POL-B-892314",
      memberId: "MEM-9901",
      phone: "+919823012345",
    },
  });

  const patient2 = await prisma.patient.create({
    data: {
      name: "Sunita Deshmukh",
      age: 62,
      gender: "Female",
      policyNumber: "POL-C-109283",
      memberId: "MEM-7721",
      phone: "+919823054321",
    },
  });

  const patient3 = await prisma.patient.create({
    data: {
      name: "Imran Shaikh",
      age: 34,
      gender: "Male",
      policyNumber: "POL-D-551290",
      memberId: "MEM-3312",
      phone: "+919823088990",
    },
  });

  console.log("✓ Patients seeded");

  // 7. Seed Sample Claims (From TDD Section 11)
  const now = new Date();

  // CLM-3381: Rajendra Pawar (Company B, Gall bladder removal, Query open for Ultrasound)
  const claim1 = await prisma.claim.create({
    data: {
      claimNo: "CLM-3381",
      patientId: patient1.id,
      payerId: payerB.id,
      procedureId: procGallBladder.id,
      status: ClaimStatus.QUERY_OPEN,
      stage: ClaimStage.PRE_AUTH,
      admissionAt: new Date(now.getTime() - 24 * 60 * 60 * 1000),
      assignedToId: executive.id,
      version: 1,
    },
  });

  // Docs for CLM-3381: ID Proof confirmed, Doctor Notes confirmed, but Ultrasound missing
  await prisma.claimDocument.create({
    data: {
      claimId: claim1.id,
      fileKey: "claims/clm-3381/id-proof.pdf",
      fileName: "rajendra_pawar_aadhaar.pdf",
      fileSize: 420000,
      mimeType: "application/pdf",
      sha256: "a1b2c3d4e5f60102030405060708091011121314151617181920212223242526",
      slotState: SlotState.CONFIRMED,
      processing: ProcessingState.DONE,
      aiTypeId: dtIdProof.id,
      finalTypeId: dtIdProof.id,
      compositeConfidence: 0.94,
      uploadedById: executive.id,
      confirmedById: executive.id,
      confirmedAt: now,
    },
  });

  // Open Query for CLM-3381
  const queryDeadline = new Date(now.getTime() + 140 * 60 * 1000); // 2 hours 20 mins remaining (Amber)
  await prisma.tpaQuery.create({
    data: {
      claimId: claim1.id,
      rawBody: "Dear Hospital Desk,\nPlease provide USG Abdomen showing calculi and gallbladder wall thickness for pre-auth consideration of cashless cholecystectomy for Mr. Rajendra Pawar within 4 hours.",
      aiSummary: "Payer requested USG Abdomen report showing gallbladder calculi within deadline.",
      requestedDocs: ["ULTRASOUND_REPORT"],
      aiDeadlineAt: queryDeadline,
      deadlineAt: queryDeadline,
      deadlineSource: DeadlineSource.EMAIL_CONFIRMED,
      state: QueryState.OPEN,
    },
  });

  // Query clock
  await prisma.slaClock.create({
    data: {
      claimId: claim1.id,
      kind: ClockKind.QUERY_REPLY,
      owner: ClockOwner.HOSPITAL,
      startedAt: new Date(now.getTime() - 100 * 60 * 1000),
      dueAt: queryDeadline,
    },
  });

  // CLM-3382: Sunita Deshmukh (Total knee replacement, Pre-auth Sent, zero gaps, 60m pre-auth clock)
  const claim2 = await prisma.claim.create({
    data: {
      claimNo: "CLM-3382",
      patientId: patient2.id,
      payerId: payerC.id,
      procedureId: procKnee.id,
      status: ClaimStatus.PRE_AUTH_SENT,
      stage: ClaimStage.PRE_AUTH,
      admissionAt: new Date(now.getTime() - 12 * 60 * 60 * 1000),
      assignedToId: executive.id,
      version: 2,
    },
  });

  // Docs for CLM-3382: All confirmed (ID Proof, Doctor Notes, Implant Sticker, Policy Copy)
  await prisma.claimDocument.createMany({
    data: [
      {
        claimId: claim2.id,
        fileKey: "claims/clm-3382/id.pdf",
        fileName: "sunita_pan_card.pdf",
        fileSize: 310000,
        mimeType: "application/pdf",
        sha256: "b1b2c3d4e5f60102030405060708091011121314151617181920212223242527",
        slotState: SlotState.CONFIRMED,
        processing: ProcessingState.DONE,
        aiTypeId: dtIdProof.id,
        finalTypeId: dtIdProof.id,
        compositeConfidence: 0.98,
        uploadedById: executive.id,
        confirmedById: executive.id,
        confirmedAt: now,
      },
      {
        claimId: claim2.id,
        fileKey: "claims/clm-3382/dr_notes.pdf",
        fileName: "dr_patil_knee_notes.pdf",
        fileSize: 520000,
        mimeType: "application/pdf",
        sha256: "c1b2c3d4e5f60102030405060708091011121314151617181920212223242528",
        slotState: SlotState.CONFIRMED,
        processing: ProcessingState.DONE,
        aiTypeId: dtDoctorNotes.id,
        finalTypeId: dtDoctorNotes.id,
        compositeConfidence: 0.89,
        uploadedById: executive.id,
        confirmedById: executive.id,
        confirmedAt: now,
      },
      {
        claimId: claim2.id,
        fileKey: "claims/clm-3382/sticker.pdf",
        fileName: "knee_implant_sticker.pdf",
        fileSize: 410000,
        mimeType: "application/pdf",
        sha256: "d1b2c3d4e5f60102030405060708091011121314151617181920212223242529",
        slotState: SlotState.CONFIRMED,
        processing: ProcessingState.DONE,
        aiTypeId: dtImplantSticker.id,
        finalTypeId: dtImplantSticker.id,
        compositeConfidence: 0.92,
        uploadedById: executive.id,
        confirmedById: executive.id,
        confirmedAt: now,
      },
      {
        claimId: claim2.id,
        fileKey: "claims/clm-3382/policy.pdf",
        fileName: "company_c_health_card.pdf",
        fileSize: 340000,
        mimeType: "application/pdf",
        sha256: "e1b2c3d4e5f60102030405060708091011121314151617181920212223242530",
        slotState: SlotState.CONFIRMED,
        processing: ProcessingState.DONE,
        aiTypeId: dtPolicyCopy.id,
        finalTypeId: dtPolicyCopy.id,
        compositeConfidence: 0.95,
        uploadedById: executive.id,
        confirmedById: executive.id,
        confirmedAt: now,
      },
    ],
  });

  // Pre-auth decision clock (60 min target, started 25 min ago)
  const preAuthStarted = new Date(now.getTime() - 25 * 60 * 1000);
  await prisma.slaClock.create({
    data: {
      claimId: claim2.id,
      kind: ClockKind.PRE_AUTH_DECISION,
      owner: ClockOwner.PAYER,
      startedAt: preAuthStarted,
      dueAt: new Date(preAuthStarted.getTime() + 60 * 60 * 1000),
    },
  });

  // CLM-3385: Imran Shaikh (Dengue, Enhancement, stale platelet report exceeding 24h)
  const claim3 = await prisma.claim.create({
    data: {
      claimNo: "CLM-3385",
      patientId: patient3.id,
      payerId: payerD.id,
      procedureId: procDengue.id,
      status: ClaimStatus.ENHANCEMENT,
      stage: ClaimStage.ENHANCEMENT,
      admissionAt: new Date(now.getTime() - 72 * 60 * 60 * 1000),
      assignedToId: executive.id,
      version: 1,
    },
  });

  // Stale platelet report from 46 hours ago (maxAgeHours is 24)
  const stalePlateletDate = new Date(now.getTime() - 46 * 60 * 60 * 1000);
  await prisma.claimDocument.create({
    data: {
      claimId: claim3.id,
      fileKey: "claims/clm-3385/cbc_stale.pdf",
      fileName: "cbc_platelet_report_day1.pdf",
      fileSize: 290000,
      mimeType: "application/pdf",
      sha256: "f1b2c3d4e5f60102030405060708091011121314151617181920212223242531",
      slotState: SlotState.CONFIRMED,
      processing: ProcessingState.DONE,
      aiTypeId: dtPlateletReport.id,
      finalTypeId: dtPlateletReport.id,
      compositeConfidence: 0.91,
      documentDate: stalePlateletDate,
      uploadedById: executive.id,
      confirmedById: executive.id,
      confirmedAt: stalePlateletDate,
    },
  });

  console.log("✓ Sample Claims (CLM-3381, CLM-3382, CLM-3385) seeded");
  console.log("🚀 Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
