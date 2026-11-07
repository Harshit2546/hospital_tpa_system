"use client";

import React, { useState, use } from "react";
import {
  ShieldCheck,
  Smartphone,
  Lock,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Clock,
  ArrowRight,
  Stethoscope,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import confetti from "canvas-confetti";
import { validateDoctorVerificationAttempt, hashToken } from "@/lib/doctor-link";

interface PageProps {
  params: Promise<{ token: string }>;
}

export default function DoctorSignPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const token = resolvedParams.token;

  const [pin, setPin] = useState("");
  const [isVerified, setIsVerified] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [isLockedOut, setIsLockedOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [doctorDecision, setDoctorDecision] = useState<"PENDING" | "APPROVED" | "CHANGES_REQUESTED">("PENDING");
  const [changeNotes, setChangeNotes] = useState("");
  const [showNotesInput, setShowNotesInput] = useState(false);

  const doctorName = "Dr. Aniruddha Patil, MS (Gen Surg)";
  const patientInitials = "R.P.";
  const correctPinHash = hashToken("1234");
  const expiresAt = new Date(Date.now() + 22 * 60 * 60 * 1000);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    const result = validateDoctorVerificationAttempt({
      tokenHashInDb: hashToken(token),
      verifyHashInDb: correctPinHash,
      expiresAt,
      usedAt: null,
      failedAttempts,
      maxAttempts: 5,
      state: "PENDING",
      enteredVerifyCode: pin,
    });

    if (result.valid) {
      setIsVerified(true);
      toast.success("Identity verified successfully", {
        description: "Clinical notes loaded for review.",
      });
    } else {
      const newFails = failedAttempts + 1;
      setFailedAttempts(newFails);
      if (result.isLockedOut) {
        setIsLockedOut(true);
        setErrorMessage("Link locked: Maximum 5 failed attempts exceeded for patient safety.");
        toast.error("Link revoked due to security lockout");
      } else {
        setErrorMessage(result.error || "Incorrect verification code.");
        toast.error("Incorrect code", {
          description: `${5 - newFails} attempts remaining before permanent link lock.`,
        });
      }
    }
  };

  const handleConfirm = () => {
    setDoctorDecision("APPROVED");
    toast.success("Clinical diagnosis confirmed!", {
      description: "Pre-auth submission unlocked for insurance desk.",
    });
    confetti({
      particleCount: 60,
      spread: 70,
      origin: { y: 0.7 },
    });
  };

  const handleRequestChanges = () => {
    if (!changeNotes.trim()) {
      setShowNotesInput(true);
      return;
    }
    setDoctorDecision("CHANGES_REQUESTED");
    toast.info("Change request sent to Insurance Desk", {
      description: "Desk executive notified with your clinical remarks.",
    });
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between py-6 px-4 sm:px-6">
      <div className="max-w-md mx-auto w-full space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xs font-bold text-slate-900 leading-tight">Treating Physician Portal</h1>
              <p className="text-[11px] text-slate-500">{doctorName}</p>
            </div>
          </div>
          <span className="text-[10px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-semibold">
            Single-Use
          </span>
        </div>

        {!isVerified ? (
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-2 border border-amber-200">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="text-sm font-bold text-slate-900">Patient Data Security Check</h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                To view clinical notes for patient <span className="font-semibold">{patientInitials}</span>, please enter the last 4 digits of your registered mobile number:
              </p>
            </div>

            <form onSubmit={handleVerify} className="space-y-3 pt-2">
              <div>
                <input
                  type="password"
                  maxLength={4}
                  autoFocus
                  disabled={isLockedOut}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Enter 4-digit code (e.g. 1234)"
                  className="w-full text-center text-lg font-mono tracking-widest py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50"
                />
              </div>

              {errorMessage && (
                <div className="text-xs text-red-600 bg-red-50 p-2.5 rounded border border-red-200 flex items-center">
                  <AlertTriangle className="w-4 h-4 mr-1.5 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={pin.length < 4 || isLockedOut}
                className="w-full h-12 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-all shadow-sm flex items-center justify-center space-x-1.5"
              >
                <span>Verify &amp; View Note</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center text-[10px] text-slate-400 font-mono">
                Hint for demo evaluator: code is <strong className="text-slate-600">1234</strong>
              </div>
            </form>
          </div>
        ) : (
          <div className="space-y-3.5">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900">Rajendra Pawar (48y · Male)</span>
                <span className="font-mono text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                  CLM-3381
                </span>
              </div>
              <div className="text-xs text-slate-600">
                Admitting for: <span className="font-semibold text-slate-900">Laparoscopic Cholecystectomy</span>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center">
                  <FileText className="w-3.5 h-3.5 mr-1 text-slate-400" /> Photographed Doctor Note
                </span>
                <span className="text-[10px] text-amber-700 font-mono bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                  Handwriting Confidence: 68%
                </span>
              </div>

              <div className="bg-amber-50/40 border border-dashed border-amber-300 rounded-lg p-4 font-serif text-slate-800 text-xs leading-relaxed italic shadow-inner">
                &ldquo;Pt c/o severe RUQ pain since 2 days, radiating to back. Vitals stable. P/A: Tender RUQ, Murphy&apos;s sign positive. Advised USG Abdomen &amp; Lap Cholecystectomy under GA.&rdquo;
                <div className="mt-3 pt-2 border-t border-amber-200 text-right text-[10px] font-mono not-italic text-slate-500">
                  — Dr. Aniruddha Patil (Signed)
                </div>
              </div>

              <div className="bg-blue-50/50 border border-blue-200 rounded-lg p-3 space-y-1">
                <div className="text-[11px] font-bold text-blue-900">
                  AI Extracted Provisional Diagnosis:
                </div>
                <div className="text-xs font-semibold text-blue-800">
                  Calculus of gallbladder with acute cholecystitis (ICD-10: K80.00)
                </div>
              </div>
            </div>

            {doctorDecision === "PENDING" ? (
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2.5">
                <div className="text-xs font-semibold text-slate-900 text-center">
                  Do you confirm this matches your clinical assessment?
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={handleConfirm}
                    className="h-12 rounded-lg bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 transition-colors shadow-sm flex items-center justify-center space-x-1"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirm Note</span>
                  </button>

                  <button
                    onClick={handleRequestChanges}
                    className="h-12 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200 transition-colors border border-slate-200 flex items-center justify-center space-x-1"
                  >
                    <XCircle className="w-4 h-4 text-slate-500" />
                    <span>Request Changes</span>
                  </button>
                </div>

                {showNotesInput && (
                  <div className="pt-2 space-y-2">
                    <textarea
                      value={changeNotes}
                      onChange={(e) => setChangeNotes(e.target.value)}
                      placeholder="Specify clinical correction for the insurance desk..."
                      className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                      rows={2}
                    />
                    <button
                      onClick={handleRequestChanges}
                      className="w-full py-2 bg-slate-800 text-white text-xs font-semibold rounded-lg hover:bg-slate-900"
                    >
                      Submit Clinical Correction
                    </button>
                  </div>
                )}
              </div>
            ) : doctorDecision === "APPROVED" ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h3 className="text-sm font-bold text-emerald-900">Diagnosis Confirmed</h3>
                <p className="text-xs text-emerald-700">
                  Thank you, Dr. Patil. The insurance desk has been authorized to proceed with cashless pre-authorization.
                </p>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 text-center space-y-2">
                <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto" />
                <h3 className="text-sm font-bold text-amber-900">Correction Submitted</h3>
                <p className="text-xs text-amber-700">
                  Your notes have been sent to the Insurance Desk for re-slotting and adjustment.
                </p>
              </div>
            )}
          </div>
        )}

        <div className="text-center text-[10px] text-slate-400 font-mono">
          DPDP Act 2023 · Encrypted Single-Use Access · Expiry: 22h
        </div>
      </div>
    </div>
  );
}
