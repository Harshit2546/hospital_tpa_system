export interface ClaimDoc {
  id: string;
  claimId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  docTypeId: string | null;
  slotState: "UNSORTED" | "AI_SUGGESTED" | "CONFIRMED" | "MANUAL";
  compositeConfidence: number;
  documentDate: string; // ISO date string
  fileUrl?: string;
  sha256?: string;
  modelConfidence?: number;
  lexicalScore?: number;
  patientMismatch?: boolean;
  ocrSnippet?: string;
  pageNumber?: number;
}

export interface ClaimPreAuthField {
  id: string;
  fieldKey: string;
  label: string;
  value: string;
  snippet: string;
  pageNumber: number;
  confidence: number;
  status: "SUGGESTED" | "CONFIRMED" | "EDITED";
}

export interface ClaimQuery {
  id: string;
  claimId: string;
  rawBody: string;
  aiSummary: string;
  requestedDocs: string[];
  deadlineAt: string; // ISO string
  state: "OPEN" | "REPLY_DRAFTED" | "REPLIED";
}

export interface MockClaim {
  id: string;
  claimNumber: string;
  patientName: string;
  patientAge: number;
  patientGender: string;
  policyNumber: string;
  memberId: string;
  payerName: string;
  payerType: "TPA" | "INSURER";
  procedureName: string;
  category: "SURGICAL" | "MEDICAL";
  benchmarkCost: number;
  stage: "PRE_AUTH" | "ENHANCEMENT" | "DISCHARGE";
  status: "DRAFT" | "PRE_AUTH_SENT" | "QUERY_OPEN" | "ENHANCEMENT" | "APPROVED" | "FINAL_BILL" | "SETTLED";
  reviewState: "NOT_SUBMITTED" | "PENDING_HEAD" | "APPROVED_TO_SEND" | "RETURNED";
  lockedById: string | null;
  lockedByName: string | null;
  lockExpiresAt: string | null; // ISO string
  version: number;
  documents: ClaimDoc[];
  preAuthFields: ClaimPreAuthField[];
  query?: ClaimQuery;
}

export const INITIAL_CLAIMS: MockClaim[] = [
  {
    id: "claim-1",
    claimNumber: "CLM-3381",
    patientName: "Rajendra Pawar",
    patientAge: 48,
    patientGender: "Male",
    policyNumber: "POL-B-892314",
    memberId: "MEM-9901",
    payerName: "Company B (TPA)",
    payerType: "TPA",
    procedureName: "Gall bladder removal (Laparoscopic Cholecystectomy)",
    category: "SURGICAL",
    benchmarkCost: 75000,
    stage: "PRE_AUTH",
    status: "QUERY_OPEN",
    reviewState: "NOT_SUBMITTED",
    lockedById: null,
    lockedByName: null,
    lockExpiresAt: null,
    version: 1,
    documents: [
      {
        id: "doc-101",
        claimId: "claim-1",
        fileName: "rajendra_pawar_aadhaar.pdf",
        fileSize: 420000,
        mimeType: "application/pdf",
        docTypeId: "ID_PROOF",
        slotState: "CONFIRMED",
        compositeConfidence: 0.96,
        documentDate: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
        ocrSnippet: "GOVERNMENT OF INDIA - AADHAAR CARD - Rajendra Pawar",
        pageNumber: 1,
        sha256: "8f4811a2f6460124749d97a9f731175653b4970428588ea287e0b5f10b8cf812",
        fileUrl: "/api/documents/doc-101/view",
      },
      {
        id: "doc-102",
        claimId: "claim-1",
        fileName: "dr_notes_initial.pdf",
        fileSize: 520000,
        mimeType: "application/pdf",
        docTypeId: "DOCTOR_NOTES",
        slotState: "CONFIRMED",
        compositeConfidence: 0.88,
        documentDate: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
        ocrSnippet: "Patient c/o severe RUQ pain radiating to back. Clinical signs of acute cholecystitis.",
        pageNumber: 1,
        sha256: "17208ff944517b629486c90558b38ebde7ca525ef320980eb1cf2a4a2fa265a1",
        fileUrl: "/api/documents/doc-102/view",
      },
      {
        id: "doc-103",
        claimId: "claim-1",
        fileName: "usg_abdomen_pelvis.pdf",
        fileSize: 640000,
        mimeType: "application/pdf",
        docTypeId: null,
        slotState: "UNSORTED",
        compositeConfidence: 0.94,
        documentDate: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
        ocrSnippet: "USG Abdomen: Distended gallbladder with multiple acoustic shadowing calculi measuring 8-12mm.",
        pageNumber: 1,
        sha256: "b0b2e84c98781dfaa267bf02251a3a0e14a7061dca7e305e71465bf192efc672",
        fileUrl: "/api/documents/doc-103/view",
      },
    ],
    preAuthFields: [
      {
        id: "f1",
        fieldKey: "provisional_diagnosis",
        label: "Provisional Diagnosis",
        value: "Calculus of gallbladder with acute cholecystitis (K80.00)",
        snippet: "Clinical signs of acute cholecystitis with cholelithiasis",
        pageNumber: 1,
        confidence: 0.94,
        status: "CONFIRMED",
      },
      {
        id: "f2",
        fieldKey: "estimated_cost",
        label: "Estimated Cost",
        value: "₹75,000",
        snippet: "Estimated package cost for Laparoscopic Cholecystectomy: Rs. 75,000",
        pageNumber: 1,
        confidence: 0.91,
        status: "SUGGESTED",
      },
    ],
    query: {
      id: "q-1",
      claimId: "claim-1",
      rawBody: "Dear Desk, Please provide USG Abdomen showing calculi and gallbladder wall thickness for pre-auth consideration of cashless cholecystectomy for Mr. Rajendra Pawar within 4 hours.",
      aiSummary: "TPA requires USG Abdomen report showing calculi and gallbladder wall thickness.",
      requestedDocs: ["ULTRASOUND_REPORT"],
      deadlineAt: new Date(Date.now() + 140 * 60 * 1000).toISOString(),
      state: "OPEN",
    },
  },
  {
    id: "claim-2",
    claimNumber: "CLM-3382",
    patientName: "Sunita Deshmukh",
    patientAge: 62,
    patientGender: "Female",
    policyNumber: "POL-C-109283",
    memberId: "MEM-7721",
    payerName: "Company C (Insurer)",
    payerType: "INSURER",
    procedureName: "Total knee replacement (Unilateral)",
    category: "SURGICAL",
    benchmarkCost: 185000,
    stage: "PRE_AUTH",
    status: "PRE_AUTH_SENT",
    reviewState: "APPROVED_TO_SEND",
    lockedById: null,
    lockedByName: null,
    lockExpiresAt: null,
    version: 2,
    documents: [
      {
        id: "doc-201",
        claimId: "claim-2",
        fileName: "sunita_pan.pdf",
        fileSize: 310000,
        mimeType: "application/pdf",
        docTypeId: "ID_PROOF",
        slotState: "CONFIRMED",
        compositeConfidence: 0.98,
        documentDate: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
        ocrSnippet: "INCOME TAX DEPARTMENT - PAN CARD - SUNITA DESHMUKH",
        pageNumber: 1,
        sha256: "3491f0a12e35a12e3491f0a12e35a12e3491f0a12e35a12e3491f0a12e35a12e",
        fileUrl: "/api/documents/doc-201/view",
      },
      {
        id: "doc-202",
        claimId: "claim-2",
        fileName: "dr_patil_knee_notes.pdf",
        fileSize: 520000,
        mimeType: "application/pdf",
        docTypeId: "DOCTOR_NOTES",
        slotState: "CONFIRMED",
        compositeConfidence: 0.89,
        documentDate: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
        ocrSnippet: "Severe bilateral osteoarthritis, right knee Grade IV Kellgren-Lawrence.",
        pageNumber: 1,
        sha256: "5820a1bc9401f8205820a1bc9401f8205820a1bc9401f8205820a1bc9401f820",
        fileUrl: "/api/documents/doc-202/view",
      },
      {
        id: "doc-203",
        claimId: "claim-2",
        fileName: "knee_implant_sticker.pdf",
        fileSize: 410000,
        mimeType: "application/pdf",
        docTypeId: "IMPLANT_STICKER",
        slotState: "CONFIRMED",
        compositeConfidence: 0.95,
        documentDate: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
        ocrSnippet: "Zimmer Biomet NexGen Complete Knee Solution - Lot 6410928",
        pageNumber: 1,
        sha256: "7219bcde4312f9127219bcde4312f9127219bcde4312f9127219bcde4312f912",
        fileUrl: "/api/documents/doc-203/view",
      },
      {
        id: "doc-204",
        claimId: "claim-2",
        fileName: "company_c_health_card.pdf",
        fileSize: 340000,
        mimeType: "application/pdf",
        docTypeId: "POLICY_COPY",
        slotState: "CONFIRMED",
        compositeConfidence: 0.96,
        documentDate: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
        ocrSnippet: "Company C General Insurance - Policy Valid Till 2027",
        pageNumber: 1,
        sha256: "91823abcedf0123491823abcedf0123491823abcedf0123491823abcedf01234",
        fileUrl: "/api/documents/doc-204/view",
      },
    ],
    preAuthFields: [
      {
        id: "f3",
        fieldKey: "provisional_diagnosis",
        label: "Provisional Diagnosis",
        value: "Primary osteoarthritis, right knee (M17.11)",
        snippet: "Bilateral severe OA knee (Right > Left) Kellgren-Lawrence Grade IV",
        pageNumber: 1,
        confidence: 0.96,
        status: "CONFIRMED",
      },
      {
        id: "f4",
        fieldKey: "estimated_cost",
        label: "Estimated Cost",
        value: "₹1,85,000",
        snippet: "Total package cost: Rs. 1,85,000 including implant",
        pageNumber: 1,
        confidence: 0.95,
        status: "CONFIRMED",
      },
    ],
  },
  {
    id: "claim-3",
    claimNumber: "CLM-3385",
    patientName: "Imran Shaikh",
    patientAge: 34,
    patientGender: "Male",
    policyNumber: "POL-D-551290",
    memberId: "MEM-3312",
    payerName: "Company D (TPA)",
    payerType: "TPA",
    procedureName: "Dengue fever with thrombocytopenia",
    category: "MEDICAL",
    benchmarkCost: 45000,
    stage: "ENHANCEMENT",
    status: "ENHANCEMENT",
    reviewState: "NOT_SUBMITTED",
    lockedById: "user-pooja",
    lockedByName: "Pooja Sharma",
    lockExpiresAt: new Date(Date.now() + 11 * 60 * 1000).toISOString(),
    version: 1,
    documents: [
      {
        id: "doc-301",
        claimId: "claim-3",
        fileName: "cbc_platelet_stale_day1.pdf",
        fileSize: 290000,
        mimeType: "application/pdf",
        docTypeId: "PLATELET_REPORT",
        slotState: "CONFIRMED",
        compositeConfidence: 0.91,
        documentDate: new Date(Date.now() - 46 * 3600 * 1000).toISOString(),
        ocrSnippet: "Platelet Count: 28,000 /cumm (Reference: 150,000 - 450,000)",
        pageNumber: 1,
        sha256: "109842aefb109842aefb109842aefb109842aefb109842aefb109842aefb1098",
        fileUrl: "/api/documents/doc-301/view",
      },
      {
        id: "doc-302",
        claimId: "claim-3",
        fileName: "cbc_fresh_platelets_day3.pdf",
        fileSize: 310000,
        mimeType: "application/pdf",
        docTypeId: null,
        slotState: "UNSORTED",
        compositeConfidence: 0.93,
        documentDate: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
        ocrSnippet: "Platelet Count: 18,000 /cumm (Critical Low - Platelet transfusion advised)",
        pageNumber: 1,
        sha256: "208753bfca208753bfca208753bfca208753bfca208753bfca208753bfca2087",
        fileUrl: "/api/documents/doc-302/view",
      },
    ],
    preAuthFields: [
      {
        id: "f5",
        fieldKey: "provisional_diagnosis",
        label: "Provisional Diagnosis",
        value: "Dengue haemorrhagic fever with thrombocytopenia (A91)",
        snippet: "Dengue NS1 Antigen positive with declining platelets (18,000)",
        pageNumber: 1,
        confidence: 0.93,
        status: "CONFIRMED",
      },
    ],
  },
];
