"use client";

import React, { useState } from "react";
import {
  Sliders,
  Plus,
  ShieldCheck,
  Building,
  HeartPulse,
  Eye,
  CheckCircle2,
  Clock,
  Sparkles,
  Layers,
  ArrowRight,
  Filter,
} from "lucide-react";
import { toast } from "sonner";
import { resolveChecklistRules, ChecklistRuleDefinition } from "@/engine/rules";

export default function AdminRulesPage() {
  const [rules, setRules] = useState<ChecklistRuleDefinition[]>([
    {
      id: "r-global-1",
      scopeKey: "G",
      stage: "PRE_AUTH",
      docTypeId: "ID_PROOF",
      requirement: "MANDATORY",
      minCount: 1,
    },
    {
      id: "r-global-2",
      scopeKey: "G",
      stage: "PRE_AUTH",
      docTypeId: "DOCTOR_NOTES",
      requirement: "MANDATORY",
      minCount: 1,
    },
    {
      id: "r-proc-knee",
      scopeKey: "P:proc_knee",
      procedureId: "proc_knee",
      stage: "PRE_AUTH",
      docTypeId: "IMPLANT_STICKER",
      requirement: "MANDATORY",
      minCount: 1,
    },
    {
      id: "r-proc-dengue",
      scopeKey: "P:proc_dengue",
      procedureId: "proc_dengue",
      stage: "ENHANCEMENT",
      docTypeId: "PLATELET_REPORT",
      requirement: "MANDATORY",
      minCount: 1,
      maxAgeHours: 24,
    },
    {
      id: "r-payer-c",
      scopeKey: "I:payer_c",
      payerId: "payer_c",
      stage: "PRE_AUTH",
      docTypeId: "POLICY_COPY",
      requirement: "MANDATORY",
      minCount: 1,
    },
    {
      id: "r-ip-b-gall",
      scopeKey: "IP:payer_b:proc_gall",
      payerId: "payer_b",
      procedureId: "proc_gall",
      stage: "PRE_AUTH",
      docTypeId: "ULTRASOUND_REPORT",
      requirement: "MANDATORY",
      minCount: 1,
    },
  ]);

  const [simPayer, setSimPayer] = useState("payer_b");
  const [simProc, setSimProc] = useState("proc_gall");
  const [simStage, setSimStage] = useState<"PRE_AUTH" | "ENHANCEMENT" | "DISCHARGE">("PRE_AUTH");

  const [newDocType, setNewDocType] = useState("PRE_OP_XRAY");
  const [newRequirement, setNewRequirement] = useState<"MANDATORY" | "OPTIONAL" | "NOT_REQUIRED">("MANDATORY");
  const [newMinCount, setNewMinCount] = useState(1);
  const [newMaxAgeHours, setNewMaxAgeHours] = useState<number | "">("");

  const resolvedChecklist = resolveChecklistRules({
    payerId: simPayer,
    procedureId: simProc,
    stage: simStage,
    allRules: rules,
  });

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    const newRule: ChecklistRuleDefinition = {
      id: `r-custom-${Date.now()}`,
      scopeKey: `IP:${simPayer}:${simProc}`,
      payerId: simPayer,
      procedureId: simProc,
      stage: simStage,
      docTypeId: newDocType,
      requirement: newRequirement,
      minCount: newMinCount,
      maxAgeHours: newMaxAgeHours === "" ? null : Number(newMaxAgeHours),
    };

    setRules((prev) => [newRule, ...prev]);
    toast.success("Rule added to matrix", {
      description: "Inheritance re-evaluated in real-time. No redeployment required.",
    });
  };

  const getScopeBadge = (scopeKey: string) => {
    if (scopeKey.startsWith("IP:")) {
      return (
        <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-purple-50 text-purple-700 border border-purple-200">
          Priority 1: Payer + Procedure
        </span>
      );
    }
    if (scopeKey.startsWith("I:")) {
      return (
        <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-blue-50 text-blue-700 border border-blue-200">
          Priority 2: Payer Only
        </span>
      );
    }
    if (scopeKey.startsWith("P:")) {
      return (
        <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-amber-50 text-amber-700 border border-amber-200">
          Priority 3: Procedure Only
        </span>
      );
    }
    return (
      <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-slate-100 text-slate-700 border border-slate-200">
        Priority 4: Global Default
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center">
            <Sliders className="w-5 h-5 mr-2 text-blue-600" />
            Checklist Rules &amp; Scope Inheritance Matrix
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Desk Head Control · Deterministic Rule Engine (TDD Section 4)
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-xs bg-slate-100 text-slate-700 font-mono px-2.5 py-1 rounded-md border border-slate-200">
            {rules.length} Active System Rules
          </span>
        </div>
      </div>

      <div className="bg-white rounded-lg border-2 border-blue-600 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <div className="text-xs font-bold text-blue-900 uppercase tracking-wider flex items-center">
              <Sparkles className="w-4 h-4 mr-1.5 text-blue-600" />
              Live Resolved-Checklist Simulator (WYSIWYG)
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Select any clinical combination to preview what the insurance desk sees before saving rules.
            </p>
          </div>
          <span className="text-xs font-mono font-bold px-2 py-1 bg-blue-50 text-blue-800 rounded">
            Sub-millisecond In-Memory Resolution
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[11px] font-bold text-slate-700 block mb-1">
              Payer / Insurer:
            </label>
            <select
              value={simPayer}
              onChange={(e) => setSimPayer(e.target.value)}
              className="w-full text-xs font-medium p-2 border border-slate-300 rounded bg-white"
            >
              <option value="payer_b">Company B (TPA)</option>
              <option value="payer_c">Company C (Insurer)</option>
              <option value="payer_d">Company D (TPA)</option>
              <option value="payer_generic">Generic Payer (No Specifics)</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-700 block mb-1">
              Admitting Procedure:
            </label>
            <select
              value={simProc}
              onChange={(e) => setSimProc(e.target.value)}
              className="w-full text-xs font-medium p-2 border border-slate-300 rounded bg-white"
            >
              <option value="proc_gall">Gall bladder removal (Laparoscopic)</option>
              <option value="proc_knee">Total knee replacement</option>
              <option value="proc_dengue">Dengue fever with thrombocytopenia</option>
              <option value="proc_generic">General Medical Admission</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-700 block mb-1">
              Claim Stage:
            </label>
            <select
              value={simStage}
              onChange={(e) => setSimStage(e.target.value as any)}
              className="w-full text-xs font-medium p-2 border border-slate-300 rounded bg-white"
            >
              <option value="PRE_AUTH">PRE_AUTH (Initial Admission)</option>
              <option value="ENHANCEMENT">ENHANCEMENT (Stay Extension)</option>
              <option value="DISCHARGE">DISCHARGE (Final Billing)</option>
            </select>
          </div>
        </div>

        <div className="pt-2">
          <div className="text-[11px] uppercase tracking-wider font-bold text-slate-500 mb-2">
            Effective Checklist Output ({resolvedChecklist.length} mandatory documents resolved):
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {resolvedChecklist.map((item) => (
              <div
                key={item.docTypeId}
                className="bg-slate-50 border border-slate-200 rounded p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 font-mono">
                    {item.docTypeId}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                    {item.requirement}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-600">
                  <span>Min Count: {item.minCount}</span>
                  {item.maxAgeHours && (
                    <span className="text-amber-700 font-mono font-medium">
                      Max Age: {item.maxAgeHours}h
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-slate-500 border-t border-slate-200 pt-1">
                  Source: <span className="font-mono font-medium text-slate-700">{item.sourceScopeKey}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 bg-white rounded-lg border border-slate-200 p-4 shadow-sm space-y-3">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center">
            <Plus className="w-4 h-4 mr-1 text-blue-600" />
            Add Checklist Override
          </h2>
          <p className="text-[11px] text-slate-500">
            Scoped to currently selected: <strong className="text-slate-800">{simPayer}</strong> + <strong className="text-slate-800">{simProc}</strong>
          </p>

          <form onSubmit={handleAddRule} className="space-y-3 pt-1">
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                Document Type Code:
              </label>
              <input
                type="text"
                value={newDocType}
                onChange={(e) => setNewDocType(e.target.value)}
                placeholder="e.g. PRE_OP_XRAY, IMPLANT_INVOICE"
                className="w-full text-xs font-mono p-2 border border-slate-300 rounded bg-white"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                Requirement Level:
              </label>
              <select
                value={newRequirement}
                onChange={(e) => setNewRequirement(e.target.value as any)}
                className="w-full text-xs font-medium p-2 border border-slate-300 rounded bg-white"
              >
                <option value="MANDATORY">MANDATORY (Must have before send)</option>
                <option value="OPTIONAL">OPTIONAL (Informational)</option>
                <option value="NOT_REQUIRED">NOT_REQUIRED (Delete inherited doc)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Min Count:
                </label>
                <input
                  type="number"
                  min={1}
                  value={newMinCount}
                  onChange={(e) => setNewMinCount(Number(e.target.value))}
                  className="w-full text-xs font-mono p-2 border border-slate-300 rounded bg-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Max Age (Hours):
                </label>
                <input
                  type="number"
                  placeholder="None"
                  value={newMaxAgeHours}
                  onChange={(e) => setNewMaxAgeHours(e.target.value === "" ? "" : Number(e.target.value))}
                  className="w-full text-xs font-mono p-2 border border-slate-300 rounded bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors shadow-sm"
            >
              Save Rule to Matrix
            </button>
          </form>
        </div>

        <div className="lg:col-span-8 bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Current System Rules Hierarchy
            </h2>
            <span className="text-[11px] text-slate-500 font-mono">
              Most specific scope wins
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50/50 font-semibold">
                  <th className="py-2.5 px-3">Scope Key &amp; Priority</th>
                  <th className="py-2.5 px-3">Document Type</th>
                  <th className="py-2.5 px-3">Stage</th>
                  <th className="py-2.5 px-3">Requirement</th>
                  <th className="py-2.5 px-3">Constraints</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rules.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/75 transition-colors">
                    <td className="py-2.5 px-3">
                      <div>{getScopeBadge(r.scopeKey)}</div>
                      <div className="font-mono text-[10px] text-slate-500 mt-1">{r.scopeKey}</div>
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                      {r.docTypeId}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                      {r.stage}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          r.requirement === "MANDATORY"
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : r.requirement === "NOT_REQUIRED"
                            ? "bg-red-50 text-red-800 border border-red-200"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {r.requirement}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                      Min: {r.minCount}
                      {r.maxAgeHours && (
                        <span className="text-amber-700 ml-1.5 font-semibold">
                          (&lt;{r.maxAgeHours}h)
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
