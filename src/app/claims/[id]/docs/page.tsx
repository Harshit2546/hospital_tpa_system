"use client";

import React, { useState, use } from "react";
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
} from "lucide-react";
import { toast } from "sonner";
import { INITIAL_CLAIMS, MockClaim } from "@/lib/mock-data";
import { SlottingStation } from "@/components/SlottingStation";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function ClaimDetailPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const claimId = resolvedParams.id;

  // Find claim or fallback to CLM-3381
  const claim =
    INITIAL_CLAIMS.find((c) => c.id === claimId) || INITIAL_CLAIMS[0];

  const [activeTab, setActiveTab] = useState<"SLOTTING" | "PRE_AUTH" | "QUERY">("SLOTTING");
  const [fields, setFields] = useState(claim.preAuthFields);
  const [leaseSeconds, setLeaseSeconds] = useState(840); // 14 mins left
  const [isDispatched, setIsDispatched] = useState(false);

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

  const handleDispatch = () => {
    setIsDispatched(true);
    toast.success("Pre-authorization Dispatched to Insurer!", {
      description: "RuleSnapshot frozen with SHA-256 integrity hash. IRDAI 60-min SLA timer started.",
    });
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
        </div>

        {/* Dispatch Action Header Button */}
        <button
          onClick={handleDispatch}
          disabled={isDispatched}
          className={`inline-flex items-center space-x-1.5 px-4 py-1.5 rounded-md text-xs font-bold transition-all shadow-sm ${
            isDispatched
              ? "bg-slate-200 text-slate-500 cursor-not-allowed"
              : "bg-blue-600 text-white hover:bg-blue-700"
          }`}
        >
          <Send className="w-3.5 h-3.5" />
          <span>{isDispatched ? "Dispatched (60m Clock Active)" : "Authorize Dispatch to TPA"}</span>
        </button>
      </div>

      {/* Tab 1: Slotting Station */}
      {activeTab === "SLOTTING" && (
        <SlottingStation
          claimId={claim.id}
          initialDocuments={claim.documents}
          requiredSlots={requiredSlots}
        />
      )}

      {/* Tab 2: Pre-Auth Field Extraction with Provenance */}
      {activeTab === "PRE_AUTH" && (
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
      )}

      {/* Tab 3: TPA Query Drawer */}
      {activeTab === "QUERY" && claim.query && (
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
      )}
    </div>
  );
}
