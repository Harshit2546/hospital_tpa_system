"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Lock,
  Clock,
  ShieldCheck,
  FileCheck2,
  AlertCircle,
  Sparkles,
  Send,
  Eye,
  Check,
  Building,
  User,
  HeartPulse,
  Receipt,
  FileText,
  AlertTriangle,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { INITIAL_CLAIMS, MockClaim, ClaimDoc } from "@/lib/mock-data";
import { SlottingStation } from "@/components/SlottingStation";
import { dispatchClaimAction } from "@/app/actions/claims";
import { getCurrentSessionAction } from "@/app/actions/auth";
import { getClaimAuditTrailAction } from "@/app/actions/audit";
import { AuditLogEntry } from "@/lib/audit/logger";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function ClaimDetailPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const claimId = resolvedParams.id;

  // Find claim or fallback to CLM-3381
  const claim =
    INITIAL_CLAIMS.find((c) => c.id === claimId) || INITIAL_CLAIMS[0];

  const [activeTab, setActiveTab] = useState<"SLOTTING" | "PRE_AUTH" | "QUERY" | "AUDIT">("SLOTTING");
  const [documents, setDocuments] = useState<ClaimDoc[]>(claim.documents);
  const [fields, setFields] = useState(claim.preAuthFields);
  const [leaseSeconds, setLeaseSeconds] = useState(840); // 14 mins left
  const [isDispatched, setIsDispatched] = useState(claim.status === "PRE_AUTH_SENT");
  const [currentVersion, setCurrentVersion] = useState(claim.version);
  const [isDispatching, setIsDispatching] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [userSession, setUserSession] = useState<{
    role: string;
    canApprove: boolean;
    name: string;
  }>({
    role: "EXECUTIVE",
    canApprove: false,
    name: "Pooja Kulkarni",
  });

  // Gap Override Modal State
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [overrideReason, setOverrideReason] = useState("");
  const [unresolvedGaps, setUnresolvedGaps] = useState<string[]>([]);

  const loadAuditLogs = async () => {
    try {
      const res = await getClaimAuditTrailAction(claim.id);
      if (res.success) {
        setAuditLogs(res.logs);
      }
    } catch {
      // Keep existing
    }
  };

  useEffect(() => {
    getCurrentSessionAction().then((res) => {
      if (res.success) {
        setUserSession({
          role: res.user.role,
          canApprove: res.user.canApprove,
          name: res.user.name,
        });
      }
    });
    loadAuditLogs();
  }, [activeTab]);

  // Derive active slots based on procedure & payer (Scope Inheritance)
  const getRequiredSlots = () => {
    const slots: Array<{
      docTypeId: string;
      label: string;
      minCount: number;
      maxAgeHours?: number | null;
    }> = [
      { docTypeId: "ID_PROOF", label: "Government ID Proof (Aadhaar / Voter)", minCount: 1 },
      { docTypeId: "DOCTOR_NOTES", label: "Treating Doctor Clinical Notes", minCount: 1 },
    ];

    if (claim.procedureName.includes("Gall bladder")) {
      slots.push({
        docTypeId: "ULTRASOUND_REPORT",
        label: "Ultrasound Abdomen (Gallbladder calculi)",
        minCount: 1,
      });
    }

    if (claim.procedureName.includes("knee")) {
      slots.push(
        { docTypeId: "IMPLANT_STICKER", label: "Implant Sticker & Invoice Copy", minCount: 1 },
        { docTypeId: "POLICY_COPY", label: "Insurance Policy Schedule Card", minCount: 1 }
      );
    }

    if (claim.procedureName.includes("Dengue")) {
      slots.push({
        docTypeId: "PLATELET_REPORT",
        label: "Platelet Count (CBC Lab Report)",
        minCount: 1,
        maxAgeHours: 24, // Recency constraint
      });
    }

    return slots;
  };

  const requiredSlots = getRequiredSlots();

  const handleRenewLease = () => {
    setLeaseSeconds(900); // Reset to 15m
    toast.success("15-minute desk lease renewed", {
      description: "Heartbeat refreshed. Other desks remain in read-only mode.",
    });
  };

  const handleConfirmField = (fieldId: string) => {
    setFields((prev) =>
      prev.map((f) => (f.id === fieldId ? { ...f, status: "CONFIRMED" } : f))
    );
    toast.success("Field confirmed by executive", {
      description: "Saved with source page provenance.",
    });
  };

  const handleDispatch = async (override?: string) => {
    if (isDispatching) return;
    setIsDispatching(true);

    try {
      const res = await dispatchClaimAction({
        claimId: claim.id,
        clientVersion: currentVersion,
        overrideReason:
          override || (overrideReason.trim().length >= 10 ? overrideReason : undefined),
        clientDocuments: documents.map((d) => ({
          id: d.id,
          docTypeId: d.docTypeId,
          slotState: d.slotState,
        })),
      });

      if (!res.success) {
        if (res.statusCode === 403) {
          toast.error("Desk Head Approval Required (HTTP 403)", {
            description:
              res.error ||
              "Only Ramesh Iyer (Desk Head) can authorize pre-auth dispatch. Please switch role in navbar.",
          });
        } else if (res.statusCode === 409) {
          toast.error("Concurrency Conflict (HTTP 409)", {
            description:
              res.error ||
              "This claim was already dispatched or modified by another desk executive.",
          });
        } else if (res.statusCode === 422) {
          if (userSession.canApprove) {
            setShowOverrideModal(true);
            toast.warning("Mandatory Checklist Gaps Detected", {
              description:
                "Desk Head clinical justification is required to override unresolved gaps.",
            });
          } else {
            toast.error("Unresolved Checklist Gaps (HTTP 422)", {
              description:
                res.error ||
                "Cannot dispatch: Mandatory documents missing. Only Desk Head can authorize an emergency override.",
            });
          }
        } else {
          toast.error("Dispatch Failed", {
            description: res.error || "Failed to dispatch claim.",
          });
        }
        return;
      }

      // Success
      setIsDispatched(true);
      if (res.newVersion) setCurrentVersion(res.newVersion);
      setShowOverrideModal(false);
      setOverrideReason("");

      toast.success("Pre-authorization Authorized & Dispatched to Insurer!", {
        description: res.isOverridden
          ? `Dispatched under Desk Head Emergency Override. RuleSnapshot SHA-256: ${res.ruleSnapshot?.rulesHash.substring(0, 10)}...`
          : `Dispatched with full checklist compliance. RuleSnapshot SHA-256: ${res.ruleSnapshot?.rulesHash.substring(0, 10)}...`,
      });
    } catch {
      toast.error("Network error while dispatching pre-authorization.");
    } finally {
      setIsDispatching(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Back button & Title header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div className="flex items-center space-x-3">
          <Link
            href="/claims"
            className="p-1.5 rounded-md hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-base font-bold font-mono text-slate-900">
                {claim.claimNumber}
              </span>
              <span className="text-xs bg-blue-100 text-blue-800 font-semibold px-2 py-0.5 rounded">
                {claim.stage}
              </span>
              <span className="text-xs bg-slate-100 text-slate-700 font-mono px-2 py-0.5 rounded">
                v{claim.version} (Fencing Token)
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {claim.patientName} ({claim.patientAge}y · {claim.patientGender}) · Policy: {claim.policyNumber}
            </p>
          </div>
        </div>

        {/* 15-Minute Desk Lease Presence */}
        <div className="flex items-center space-x-2.5">
          <div className="flex items-center space-x-1.5 bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1.5 rounded-md text-xs font-medium">
            <Lock className="w-3.5 h-3.5 text-amber-600" />
            <span>Active Desk Lease:</span>
            <span className="font-mono font-bold">
              {Math.floor(leaseSeconds / 60)}m {leaseSeconds % 60}s
            </span>
            <button
              onClick={handleRenewLease}
              className="ml-2 text-blue-700 hover:underline font-semibold text-[11px]"
            >
              Renew
            </button>
          </div>
        </div>
      </div>

      {/* Patient & Procedure Summary Banner */}
      <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold flex items-center">
            <User className="w-3 h-3 mr-1" /> Patient Details
          </div>
          <div className="text-xs font-bold text-slate-900 mt-1">{claim.patientName}</div>
          <div className="text-[11px] text-slate-500 font-mono mt-0.5">
            Member: {claim.memberId}
          </div>
        </div>

        <div>
          <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold flex items-center">
            <Building className="w-3 h-3 mr-1" /> Payer / Insurer
          </div>
          <div className="text-xs font-bold text-slate-900 mt-1">{claim.payerName}</div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
            {claim.payerType} · 60m SLA Target
          </div>
        </div>

        <div>
          <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold flex items-center">
            <HeartPulse className="w-3 h-3 mr-1" /> Admitting Procedure
          </div>
          <div className="text-xs font-bold text-slate-900 mt-1 truncate" title={claim.procedureName}>
            {claim.procedureName}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-mono">{claim.category}</div>
        </div>

        <div>
          <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold flex items-center">
            <Receipt className="w-3 h-3 mr-1" /> Benchmark Cost
          </div>
          <div className="text-xs font-bold font-mono text-slate-900 mt-1">
            ₹{claim.benchmarkCost.toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-emerald-600 mt-0.5 font-medium">Within Tariff Cap</div>
        </div>
      </div>

      {/* Navigation Tabs for Claim Station */}
      <div className="border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center space-x-1">
          <button
            onClick={() => setActiveTab("SLOTTING")}
            className={`flex items-center space-x-1.5 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all ${
              activeTab === "SLOTTING"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Document Slotting Station</span>
          </button>

          <button
            onClick={() => setActiveTab("PRE_AUTH")}
            className={`flex items-center space-x-1.5 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all ${
              activeTab === "PRE_AUTH"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Sparkles className="w-4 h-4 text-purple-600" />
            <span>Pre-Auth Field Verification</span>
            <span className="text-[10px] bg-slate-100 text-slate-600 font-mono px-1.5 py-0.2 rounded-full">
              {fields.length}
            </span>
          </button>

          {claim.query && (
            <button
              onClick={() => setActiveTab("QUERY")}
              className={`flex items-center space-x-1.5 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all ${
                activeTab === "QUERY"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <AlertCircle className="w-4 h-4 text-amber-500" />
              <span>TPA Inbound Query</span>
              <span className="text-[10px] bg-amber-500 text-white font-mono px-1.5 py-0.2 rounded-full">
                1
              </span>
            </button>
          )}

          <button
            onClick={() => setActiveTab("AUDIT")}
            className={`flex items-center space-x-1.5 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all ${
              activeTab === "AUDIT"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>DPDP Audit Trail</span>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-mono px-1.5 py-0.2 rounded-full font-bold">
              {auditLogs.length || 3}
            </span>
          </button>
        </div>

        {/* Dispatch Action Header Button */}
        <div className="flex items-center space-x-2">
          {!userSession.canApprove && (
            <span className="hidden sm:inline-flex items-center text-[11px] text-amber-700 bg-amber-50 px-2 py-1 rounded border border-amber-200">
              <ShieldCheck className="w-3 h-3 mr-1 text-amber-600" />
              Sign-off restricted to Desk Head
            </span>
          )}

          <button
            onClick={() => handleDispatch()}
            disabled={isDispatched || isDispatching}
            className={`inline-flex items-center space-x-1.5 px-4 py-1.5 rounded-md text-xs font-bold transition-all shadow-sm ${
              isDispatched
                ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                : userSession.canApprove
                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                : "bg-blue-600 text-white hover:bg-blue-700"
            } ${isDispatching ? "opacity-60 cursor-wait" : ""}`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>
              {isDispatched
                ? "Dispatched (60m Clock Active)"
                : isDispatching
                ? "Evaluating Gaps & Sealing..."
                : userSession.canApprove
                ? "Desk Head Sign & Dispatch"
                : "Authorize Dispatch to TPA"}
            </span>
          </button>

          {isDispatched && (
            <a
              href={`/api/claims/${claim.id}/docket`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100 transition-colors shadow-sm"
              title="Download compiled multi-page pre-auth package with cover sheet"
            >
              <FileCheck2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Download Pre-Auth Docket (PDF)</span>
            </a>
          )}
        </div>
      </div>

      {/* Tab 1: Slotting Station */}
      <div className={activeTab === "SLOTTING" ? "block" : "hidden"}>
        <SlottingStation
          claimId={claim.id}
          documents={documents}
          onDocumentsChange={setDocuments}
          requiredSlots={requiredSlots}
        />
      </div>

      {/* Tab 2: Pre-Auth Field Extraction with Provenance */}
      <div className={activeTab === "PRE_AUTH" ? "block" : "hidden"}>
        <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Extracted Pre-Auth Fields (AI Extraction with Provenance)
              </h2>
              <p className="text-[11px] text-slate-500">
                Every extracted field requires human verification. Click to confirm or edit before sending.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {fields.map((f) => (
              <div
                key={f.id}
                className="flex items-start justify-between p-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
              >
                <div className="space-y-1 max-w-[70%]">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-slate-900">{f.label}</span>
                    <span className="text-[10px] font-mono bg-purple-50 text-purple-700 border border-purple-200 px-1.5 py-0.2 rounded">
                      {(f.confidence * 100).toFixed(0)}% AI Confidence
                    </span>
                    <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded">
                      Source: Page {f.pageNumber}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-blue-700 font-mono">{f.value}</div>
                  <div className="text-[11px] text-slate-500 italic bg-white p-2 rounded border border-slate-100">
                    &ldquo;{f.snippet}&rdquo;
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  {f.status === "CONFIRMED" ? (
                    <span className="inline-flex items-center text-xs text-emerald-600 font-semibold px-2.5 py-1 rounded bg-emerald-50 border border-emerald-200">
                      <Check className="w-3.5 h-3.5 mr-1" />
                      Confirmed
                    </span>
                  ) : (
                    <button
                      onClick={() => handleConfirmField(f.id)}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Confirm Field</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tab 3: TPA Query Drawer */}
      {claim.query && (
        <div className={activeTab === "QUERY" ? "block" : "hidden"}>
          <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Inbound TPA Query Ticket
                </h2>
                <p className="text-[11px] text-slate-500">
                  Payer: {claim.payerName} · Received via Inbound Email
                </p>
              </div>
              <div className="inline-flex items-center text-xs font-mono font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded border border-amber-200">
                <Clock className="w-3.5 h-3.5 mr-1 animate-pulse" />
                Deadline: 2h 18m Remaining (Same-Day Target)
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-blue-50/50 border border-blue-200 space-y-1.5">
              <div className="text-xs font-bold text-blue-900 flex items-center">
                <Sparkles className="w-3.5 h-3.5 mr-1 text-blue-600" />
                AI Summary of Requested Documents
              </div>
              <p className="text-xs text-blue-800">{claim.query.aiSummary}</p>
            </div>

            <div>
              <div className="text-xs font-bold text-slate-900 mb-1.5">Raw Inbound Email Text:</div>
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono text-slate-700 whitespace-pre-wrap leading-relaxed">
                {claim.query.rawBody}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: DPDP Act 2023 Audit Trail */}
      <div className={activeTab === "AUDIT" ? "block" : "hidden"}>
        <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
            <div>
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  DPDP Act 2023 — Append-Only Clinical Audit Ledger
                </h2>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Statutory ledger recording all medical file access, field verification, overrides, and dispatch authorizations.
              </p>
            </div>
            <div className="inline-flex items-center text-[10px] font-mono font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200 shrink-0">
              <Lock className="w-3 h-3 mr-1 text-emerald-600" />
              <span>Immutable • India Residency (ap-south-1)</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">TIMESTAMP (IST)</th>
                  <th className="py-2.5 px-3">OPERATOR / ROLE</th>
                  <th className="py-2.5 px-3">ACTION</th>
                  <th className="py-2.5 px-3">RESOURCE</th>
                  <th className="py-2.5 px-3">AUDIT RECORD & DETAILS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                {auditLogs.map((log) => {
                  const istTime = new Date(log.at).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    day: "2-digit",
                    month: "short",
                  });

                  return (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                        {istTime}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-sans font-semibold text-slate-900">{log.actorName}</div>
                        <span
                          className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-bold ${
                            log.actorRole === "DESK_HEAD"
                              ? "bg-emerald-100 text-emerald-800"
                              : log.actorRole === "EXECUTIVE"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {log.actorRole}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            log.action === "DISPATCH"
                              ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                              : log.action === "OVERRIDE"
                              ? "bg-amber-100 text-amber-900 border border-amber-300"
                              : log.action === "UPLOAD_DOC"
                              ? "bg-purple-100 text-purple-800"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {log.action}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        <div className="font-sans font-medium text-slate-800">{log.entityType}</div>
                        <div className="text-[10px] text-slate-400">{log.entityId}</div>
                      </td>
                      <td className="py-2.5 px-3 font-sans text-slate-700">
                        {log.reason && <div className="text-slate-900 font-medium">{log.reason}</div>}
                        {log.after?.rulesHash && (
                          <div className="text-[10px] text-purple-700 font-mono mt-0.5">
                            RuleSnapshot Hash: {log.after.rulesHash.substring(0, 16)}...
                          </div>
                        )}
                        {log.after?.fileName && (
                          <div className="text-[10px] text-slate-500 font-mono">
                            File: {log.after.fileName}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Desk Head Gap Override Modal */}
      {showOverrideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in-50 zoom-in-95">
            <div className="flex items-center justify-between p-4 bg-amber-50 border-b border-amber-200">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <h3 className="text-sm font-bold text-amber-900">
                  Desk Head Gap Override Authorization
                </h3>
              </div>
              <button
                onClick={() => setShowOverrideModal(false)}
                className="text-amber-700 hover:text-amber-900 p-1 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="text-xs text-slate-600 leading-relaxed">
                The checklist engine detected unresolved mandatory requirements. As{" "}
                <strong>{userSession.name} (Desk Head)</strong>, you can authorize an emergency
                dispatch by documenting a clinical justification for insurer audits.
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Clinical Rationale / Emergency Justification (Required, min 10 chars)
                </label>
                <textarea
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  rows={4}
                  placeholder="e.g. Emergency acute cholecystitis admission. Physical policy card verified via Star Health Portal; treating surgeon confirmed planned laparoscopic procedure."
                  className="w-full text-xs p-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 font-sans"
                />
                <div className="text-[11px] text-slate-400 mt-1 flex justify-between">
                  <span>Minimum 10 characters required</span>
                  <span
                    className={
                      overrideReason.trim().length >= 10
                        ? "text-emerald-600 font-bold"
                        : "text-amber-600"
                    }
                  >
                    {overrideReason.trim().length} chars
                  </span>
                </div>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-[11px] text-slate-500 flex items-start space-x-2">
                <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  Authorizing this dispatch freezes the <strong>RuleSnapshot</strong> with a
                  cryptographic SHA-256 signature containing your user ID (
                  <code>{userSession.name}</code>) and exact override text for IRDAI compliance.
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2.5 p-4 bg-slate-50 border-t border-slate-200">
              <button
                onClick={() => setShowOverrideModal(false)}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 rounded-md transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDispatch(overrideReason)}
                disabled={overrideReason.trim().length < 10 || isDispatching}
                className="inline-flex items-center space-x-1.5 px-4 py-1.5 text-xs font-bold bg-amber-600 hover:bg-amber-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-md transition-colors shadow-sm"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Sign & Freeze Dispatch</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
