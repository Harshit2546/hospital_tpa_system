"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ShieldAlert,
  Clock,
  ArrowRight,
  Lock,
  Unlock,
  AlertTriangle,
  CheckCircle2,
  Filter,
  DollarSign,
  TrendingDown,
  Building2,
} from "lucide-react";
import { INITIAL_CLAIMS, MockClaim } from "@/lib/mock-data";

export default function ClaimsHubPage() {
  const [claims] = useState<MockClaim[]>(INITIAL_CLAIMS);
  const [filter, setFilter] = useState<"ALL" | "QUERY_OPEN" | "ENHANCEMENT" | "PRE_AUTH_SENT">("ALL");

  const filteredClaims = claims.filter((claim) => {
    if (filter === "ALL") return true;
    return claim.status === filter;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner / Metrics Row */}
      <div>
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Claims Operations Hub</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Nashik Insurance Desk · Active Inpatients & Pre-Authorisations (180-bed hospital)
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <span className="inline-flex items-center px-2 py-1 rounded text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse" />
              DPDP Audit Trail: Active (Mumbai Region)
            </span>
          </div>
        </div>

        {/* 4 Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-4">
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Deductions Prevented (Est.)</span>
              <DollarSign className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold font-mono text-slate-900 mt-1">₹1,36,000</div>
            <div className="text-[11px] text-emerald-600 flex items-center mt-1">
              <TrendingDown className="w-3 h-3 mr-0.5" />
              Avoidable missing-doc deductions down 40%
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Urgent TPA Queries</span>
              <AlertTriangle className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-bold font-mono text-slate-900 mt-1">1 Open</div>
            <div className="text-[11px] text-amber-600 flex items-center mt-1">
              <Clock className="w-3 h-3 mr-1" />
              Company B deadline in 2h 20m
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Pre-Auth In Flight</span>
              <Building2 className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-bold font-mono text-slate-900 mt-1">1 Sent</div>
            <div className="text-[11px] text-blue-600 flex items-center mt-1">
              <Clock className="w-3 h-3 mr-1" />
              CLM-3382 · IRDAI 60m clock running
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Avg Discharge Wait</span>
              <Clock className="w-4 h-4 text-purple-600" />
            </div>
            <div className="text-2xl font-bold font-mono text-slate-900 mt-1">2.2 hrs</div>
            <div className="text-[11px] text-slate-500 mt-1">
              Target &lt; 2.5h (Down from 4.5h baseline)
            </div>
          </div>
        </div>
      </div>

      {/* Main Claims Operations Section */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        {/* Table Controls / Filter Tabs */}
        <div className="p-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
          <div className="flex items-center space-x-1">
            <Filter className="w-3.5 h-3.5 text-slate-400 mr-1" />
            {(["ALL", "QUERY_OPEN", "ENHANCEMENT", "PRE_AUTH_SENT"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                  filter === tab
                    ? "bg-white text-slate-900 shadow-sm border border-slate-200"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab === "ALL" && "All Active Claims (3)"}
                {tab === "QUERY_OPEN" && "Queries Open (1)"}
                {tab === "ENHANCEMENT" && "Enhancement Gaps (1)"}
                {tab === "PRE_AUTH_SENT" && "Dispatched to Insurer (1)"}
              </button>
            ))}
          </div>

          <div className="text-xs text-slate-500">
            Showing <span className="font-semibold text-slate-800">{filteredClaims.length}</span> of {claims.length} claims
          </div>
        </div>

        {/* Claims Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50 font-semibold">
                <th className="py-2.5 px-4">Claim & Patient</th>
                <th className="py-2.5 px-4">Payer & Policy</th>
                <th className="py-2.5 px-4">Procedure & Stage</th>
                <th className="py-2.5 px-4">Deterministic Gaps</th>
                <th className="py-2.5 px-4">Next Deadline / SLA</th>
                <th className="py-2.5 px-4">Desk Lock</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {filteredClaims.map((claim) => {
                // Determine gaps summary
                const unsortedCount = claim.documents.filter((d) => d.slotState === "UNSORTED").length;
                const hasStale = claim.documents.some((d) => d.fileName.includes("stale"));
                const isQueryMissing = claim.claimNumber === "CLM-3381";

                return (
                  <tr key={claim.id} className="hover:bg-slate-50/75 transition-colors">
                    {/* Claim ID & Patient Name */}
                    <td className="py-3 px-4">
                      <div className="font-mono font-semibold text-blue-700 flex items-center space-x-1.5">
                        <span>{claim.claimNumber}</span>
                        {claim.claimNumber === "CLM-3382" && (
                          <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-sans">
                            Clean
                          </span>
                        )}
                      </div>
                      <div className="font-medium text-slate-900 mt-0.5">{claim.patientName}</div>
                      <div className="text-[11px] text-slate-500">
                        {claim.patientAge}y · {claim.patientGender}
                      </div>
                    </td>

                    {/* Payer & Policy Number */}
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{claim.payerName}</div>
                      <div className="font-mono text-[11px] text-slate-500">{claim.policyNumber}</div>
                      <div className="text-[10px] text-slate-400">Mem: {claim.memberId}</div>
                    </td>

                    {/* Procedure & Stage */}
                    <td className="py-3 px-4 max-w-[220px]">
                      <div className="text-slate-900 font-medium truncate" title={claim.procedureName}>
                        {claim.procedureName}
                      </div>
                      <div className="flex items-center space-x-1.5 mt-0.5">
                        <span className="text-[10px] font-mono bg-slate-100 px-1.5 py-0.2 rounded text-slate-600">
                          {claim.stage}
                        </span>
                        <span className="text-[11px] font-mono text-slate-600">
                          ₹{claim.benchmarkCost.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </td>

                    {/* Deterministic Gaps Indicator */}
                    <td className="py-3 px-4">
                      {isQueryMissing ? (
                        <div className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                          <AlertTriangle className="w-3 h-3 mr-1 text-amber-600" />
                          <span>1 Missing: Ultrasound</span>
                        </div>
                      ) : hasStale ? (
                        <div className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-red-50 text-red-700 border border-red-200">
                          <ShieldAlert className="w-3 h-3 mr-1 text-red-600" />
                          <span>1 Stale: Platelet (&gt;24h)</span>
                        </div>
                      ) : (
                        <div className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
                          <span>0 Gaps (4/4 Confirmed)</span>
                        </div>
                      )}
                      {unsortedCount > 0 && (
                        <div className="text-[10px] text-blue-600 mt-1 flex items-center">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mr-1" />
                          {unsortedCount} file ready in Unsorted Tray
                        </div>
                      )}
                    </td>

                    {/* Next Deadline / SLA Telemetry */}
                    <td className="py-3 px-4">
                      {claim.query ? (
                        <div>
                          <div className="inline-flex items-center font-mono text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            <Clock className="w-3 h-3 mr-1 animate-pulse" />
                            2h 18m left
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5">TPA Query Reply (Same-day)</div>
                        </div>
                      ) : claim.status === "PRE_AUTH_SENT" ? (
                        <div>
                          <div className="inline-flex items-center font-mono text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            <Clock className="w-3 h-3 mr-1" />
                            35m left
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5">IRDAI Pre-Auth Decision (60m)</div>
                        </div>
                      ) : (
                        <div>
                          <div className="inline-flex items-center font-mono text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                            <Clock className="w-3 h-3 mr-1" />
                            Internal Prep
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">Hospital Gap Clearing</div>
                        </div>
                      )}
                    </td>

                    {/* Desk Lock Presence (15m Lease) */}
                    <td className="py-3 px-4">
                      {claim.lockedByName ? (
                        <div className="flex items-center space-x-1.5 text-xs text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                          <Lock className="w-3 h-3 text-amber-600" />
                          <span className="truncate max-w-[90px]">{claim.lockedByName}</span>
                          <span className="text-[10px] text-amber-600 font-mono">(11m)</span>
                        </div>
                      ) : (
                        <div className="flex items-center space-x-1 text-xs text-slate-500">
                          <Unlock className="w-3 h-3 text-slate-400" />
                          <span>Available</span>
                        </div>
                      )}
                    </td>

                    {/* Action Button */}
                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/claims/${claim.id}/docs`}
                        className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm"
                      >
                        <span>Open Station</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
