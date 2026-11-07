"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Inbox,
  Clock,
  AlertTriangle,
  FileCheck2,
  Paperclip,
  Send,
  Eye,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  ChevronRight,
  Mail,
  Building,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { INITIAL_CLAIMS } from "@/lib/mock-data";

export default function QueryInboxPage() {
  const [selectedTicketId, setSelectedTicketId] = useState("q-1");
  const [replyDraft, setReplyDraft] = useState(
    "Dear Company B TPA Team,\n\nWith reference to cashless claim CLM-3381 for Mr. Rajendra Pawar (POL-B-892314), please find attached the requested USG Abdomen & Pelvis report confirming multiple gallbladder calculi with acute cholecystitis.\n\nKindly issue pre-authorisation approval at the earliest.\n\nRegards,\nInsurance Desk, Company A Hospital, Nashik"
  );
  const [isReplied, setIsReplied] = useState(false);
  const [attachedDoc, setAttachedDoc] = useState(true);

  const ticket = {
    id: "q-1",
    claimId: "claim-1",
    claimNumber: "CLM-3381",
    patientName: "Rajendra Pawar",
    payerName: "Company B (TPA)",
    procedureName: "Gall bladder removal (Lap Cholecystectomy)",
    rawBody:
      "From: claims-preauth@companyb-tpa.in\nTo: insurance@hospital-nashik.com\nSubject: QUERY: Pre-auth cashless request for Rajendra Pawar (CLM-3381 / POL-B-892314)\nDate: Today at 04:30 PM\n\nDear Hospital Insurance Desk,\n\nWith reference to the pre-authorization request for the captioned patient, our medical scrutiny team requires the following mandatory document to proceed:\n\n1. Latest USG Abdomen & Pelvis report indicating gallbladder wall thickness and acoustic shadowing calculi.\n\nPlease furnish the same within 4 hours to avoid cashless denial under clause 4.2.\n\nYours sincerely,\nMedical Claims Scrutiny Desk\nCompany B TPA Services Ltd.",
    aiSummary: "TPA requires latest USG Abdomen report showing gallbladder calculi and wall thickness within 4 hours.",
    requestedDocs: ["ULTRASOUND_REPORT"],
    deadlineSource: "EMAIL_CONFIRMED",
    minutesRemaining: 138,
  };

  const handleSendReply = () => {
    setIsReplied(true);
    toast.success("Query Reply Sent to Company B (TPA)!", {
      description: "USG report attached. QUERY_REPLY clock stopped. Status updated to PRE_AUTH_SENT.",
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center">
            <Inbox className="w-5 h-5 mr-2 text-blue-600" />
            TPA Query Management Inbox
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Urgency-sorted inbound queries · Statutory target: 90% answered same day
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
            1 Query Awaiting Response
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Active Query Tickets
          </div>

          <div
            onClick={() => setSelectedTicketId("q-1")}
            className={`cursor-pointer rounded-lg border p-4 transition-all ${
              selectedTicketId === "q-1"
                ? "bg-white border-blue-600 shadow-md ring-1 ring-blue-500"
                : "bg-white border-slate-200 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-blue-700">
                {ticket.claimNumber}
              </span>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 flex items-center">
                <Clock className="w-3 h-3 mr-1 animate-pulse" />
                2h 18m left
              </span>
            </div>

            <div className="text-xs font-bold text-slate-900 mt-1.5">{ticket.patientName}</div>
            <div className="text-[11px] text-slate-500">{ticket.payerName}</div>

            <div className="mt-2.5 pt-2 border-t border-slate-100 text-[11px] text-slate-600 line-clamp-2">
              &ldquo;{ticket.aiSummary}&rdquo;
            </div>

            <div className="mt-2.5 flex items-center justify-between text-[11px]">
              <span className="text-amber-700 font-medium">1 Missing Document</span>
              <span className="text-blue-600 font-semibold flex items-center">
                Review &amp; Reply <ChevronRight className="w-3 h-3 ml-0.5" />
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 bg-white rounded-lg border border-slate-200 p-5 shadow-sm space-y-5">
          <div className="flex items-start justify-between pb-3.5 border-b border-slate-200">
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-sm font-bold font-mono text-slate-900">
                  {ticket.claimNumber}
                </span>
                <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono">
                  {ticket.payerName}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Patient: <span className="font-semibold text-slate-900">{ticket.patientName}</span> · Procedure: {ticket.procedureName}
              </p>
            </div>

            <Link
              href="/claims/claim-1/docs"
              className="inline-flex items-center space-x-1 text-xs text-blue-700 hover:text-blue-800 font-semibold bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded transition-colors"
            >
              <span>Open Slotting Station</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="bg-blue-50/60 border border-blue-200 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-blue-900 flex items-center">
                <Sparkles className="w-3.5 h-3.5 mr-1.5 text-blue-600" />
                AI Extraction: Requested Requirements
              </span>
              <span className="text-[10px] font-mono bg-white text-blue-700 px-2 py-0.5 rounded border border-blue-200">
                Source: {ticket.deadlineSource}
              </span>
            </div>
            <p className="text-xs text-blue-800 font-medium leading-relaxed">
              {ticket.aiSummary}
            </p>
            <div className="flex items-center space-x-2 pt-1">
              <span className="text-[11px] text-blue-900 font-semibold">Missing Gap:</span>
              <span className="text-[11px] font-mono bg-white text-amber-800 px-2 py-0.5 rounded border border-amber-300 font-bold">
                ULTRASOUND_REPORT (Ultrasound Abdomen)
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-bold text-slate-900 flex items-center">
              <Mail className="w-3.5 h-3.5 mr-1 text-slate-400" />
              Raw Inbound Email:
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 font-mono text-xs text-slate-700 whitespace-pre-wrap leading-relaxed max-h-[160px] overflow-y-auto">
              {ticket.rawBody}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Generated Reply Draft (Non-Authoritative)
              </h3>
              <div className="flex items-center space-x-2 text-xs">
                <label className="flex items-center space-x-1.5 cursor-pointer text-slate-700">
                  <input
                    type="checkbox"
                    checked={attachedDoc}
                    onChange={(e) => setAttachedDoc(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <Paperclip className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-[11px] font-medium">Attach `usg_abdomen_pelvis.pdf`</span>
                </label>
              </div>
            </div>

            <textarea
              rows={5}
              value={replyDraft}
              onChange={(e) => setReplyDraft(e.target.value)}
              className="w-full text-xs font-mono p-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-800"
            />

            <div className="flex items-center justify-between pt-1">
              <div className="text-[11px] text-slate-500">
                Zero-Automatic Dispatch: Nothing is sent until executive clicks Send.
              </div>

              <button
                onClick={handleSendReply}
                disabled={isReplied}
                className={`inline-flex items-center space-x-1.5 px-4 py-2 rounded-md text-xs font-bold transition-all shadow-sm ${
                  isReplied
                    ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                    : "bg-blue-600 text-white hover:bg-blue-700"
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isReplied ? "Replied to Payer (Clock Stopped)" : "Send Query Reply & Stop Clock"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
