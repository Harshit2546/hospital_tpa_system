"use client";

import React, { useState } from "react";
import {
  DndContext,
  DragOverlay,
  useDraggable,
  useDroppable,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  FileText,
  CheckCircle2,
  AlertTriangle,
  GripVertical,
  UploadCloud,
  Sparkles,
  Clock,
  ShieldCheck,
  Check,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import confetti from "canvas-confetti";
import { ClaimDoc } from "@/lib/mock-data";

interface SlottingStationProps {
  claimId: string;
  initialDocuments: ClaimDoc[];
  requiredSlots: {
    docTypeId: string;
    label: string;
    minCount: number;
    maxAgeHours?: number | null;
  }[];
}

function DraggableDocCard({
  doc,
  onConfirm,
}: {
  doc: ClaimDoc;
  onConfirm?: (docId: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: doc.id,
      data: doc,
    });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined;

  const isHighConfidence = doc.compositeConfidence >= 0.85;
  const isNeedsReview =
    doc.compositeConfidence >= 0.75 && doc.compositeConfidence < 0.85;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative bg-white border rounded-lg p-3 shadow-sm transition-all select-none ${
        isDragging
          ? "opacity-50 ring-2 ring-blue-500 shadow-lg rotate-1"
          : "border-slate-200 hover:border-slate-300 hover:shadow"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start space-x-2.5">
          <button
            {...listeners}
            {...attributes}
            className="mt-0.5 cursor-grab active:cursor-grabbing text-slate-400 hover:text-slate-600"
            title="Drag to re-slot"
          >
            <GripVertical className="w-4 h-4" />
          </button>
          <div>
            <div className="text-xs font-semibold text-slate-900 truncate max-w-[200px]">
              {doc.fileName}
            </div>
            <div className="text-[11px] text-slate-500 font-mono mt-0.5">
              {(doc.fileSize / 1024).toFixed(0)} KB · PDF · Pg {doc.pageNumber || 1}
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-1.5">
          <span
            className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-semibold ${
              isHighConfidence
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : isNeedsReview
                ? "bg-amber-50 text-amber-700 border border-amber-200"
                : "bg-red-50 text-red-700 border border-red-200"
            }`}
          >
            {(doc.compositeConfidence * 100).toFixed(0)}%
          </span>
        </div>
      </div>

      {doc.ocrSnippet && (
        <div className="mt-2.5 text-[11px] text-slate-600 bg-slate-50 border border-slate-100 p-2 rounded italic line-clamp-2">
          &ldquo;{doc.ocrSnippet}&rdquo;
        </div>
      )}

      <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
        <div className="text-slate-400 font-mono text-[10px]">
          {new Date(doc.documentDate).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </div>
        {doc.slotState !== "CONFIRMED" ? (
          <button
            onClick={() => onConfirm?.(doc.id)}
            className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-blue-700 bg-blue-50 hover:bg-blue-100 font-medium transition-colors"
          >
            <Check className="w-3 h-3" />
            <span>Confirm Slot</span>
          </button>
        ) : (
          <span className="inline-flex items-center text-emerald-600 font-medium">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Confirmed
          </span>
        )}
      </div>
    </div>
  );
}

function DroppableSlot({
  slot,
  documents,
  onConfirmDoc,
}: {
  slot: { docTypeId: string; label: string; minCount: number; maxAgeHours?: number | null };
  documents: ClaimDoc[];
  onConfirmDoc: (docId: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: slot.docTypeId,
    data: slot,
  });

  const confirmedDocs = documents.filter((d) => d.slotState === "CONFIRMED");
  const isSatisfied = confirmedDocs.length >= slot.minCount;

  return (
    <div
      ref={setNodeRef}
      className={`rounded-lg border-2 p-3.5 transition-all ${
        isOver
          ? "border-blue-500 bg-blue-50/50 shadow-md ring-2 ring-blue-200"
          : isSatisfied
          ? "border-slate-200 bg-white"
          : "border-dashed border-amber-300 bg-amber-50/20"
      }`}
    >
      <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-slate-100">
        <div className="flex items-center space-x-2">
          <span
            className={`w-2 h-2 rounded-full ${
              isSatisfied ? "bg-emerald-500" : "bg-amber-500"
            }`}
          />
          <h3 className="text-xs font-bold text-slate-900">{slot.label}</h3>
          {slot.maxAgeHours && (
            <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded">
              Recency &lt; {slot.maxAgeHours}h
            </span>
          )}
        </div>
        <div className="text-[11px] font-mono text-slate-500">
          {confirmedDocs.length} / {slot.minCount} required
        </div>
      </div>

      {documents.length === 0 ? (
        <div className="py-6 text-center text-xs text-slate-400">
          <UploadCloud className="w-6 h-6 mx-auto mb-1 text-slate-300" />
          <span>Drop file here to satisfy rule</span>
        </div>
      ) : (
        <div className="space-y-2">
          {documents.map((doc) => (
            <DraggableDocCard key={doc.id} doc={doc} onConfirm={onConfirmDoc} />
          ))}
        </div>
      )}
    </div>
  );
}

function UnsortedTray({
  documents,
  onConfirmDoc,
}: {
  documents: ClaimDoc[];
  onConfirmDoc: (docId: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: "UNSORTED_TRAY",
  });

  return (
    <div
      ref={setNodeRef}
      className={`rounded-lg border p-4 bg-slate-50/70 min-h-[350px] transition-all ${
        isOver ? "border-blue-500 ring-2 ring-blue-200" : "border-slate-200"
      }`}
    >
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div>
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Unsorted Tray
          </h2>
          <p className="text-[11px] text-slate-500">
            Files needing executive review or slot confirmation
          </p>
        </div>
        <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
          {documents.length}
        </span>
      </div>

      {documents.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-400">
          <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-1.5" />
          <p className="font-medium text-slate-600">Unsorted tray is clean</p>
          <p className="text-[11px] mt-0.5">All uploaded files have been slotted into checklist rules</p>
        </div>
      ) : (
        <div className="space-y-2.5 mt-3">
          {documents.map((doc) => (
            <DraggableDocCard key={doc.id} doc={doc} onConfirm={onConfirmDoc} />
          ))}
        </div>
      )}
    </div>
  );
}

export function SlottingStation({
  claimId,
  initialDocuments,
  requiredSlots,
}: SlottingStationProps) {
  const [documents, setDocuments] = useState<ClaimDoc[]>(initialDocuments);
  const [activeDragDoc, setActiveDragDoc] = useState<ClaimDoc | null>(null);

  const unsortedDocs = documents.filter(
    (d) => d.slotState === "UNSORTED" || d.docTypeId === null
  );

  const handleDragStart = (event: any) => {
    setActiveDragDoc(event.active.data.current);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragDoc(null);

    if (!over) return;

    const docId = active.id as string;
    const targetSlotId = over.id as string;

    if (targetSlotId === "UNSORTED_TRAY") {
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === docId ? { ...d, docTypeId: null, slotState: "UNSORTED" } : d
        )
      );
      toast.info("Document moved to Unsorted Tray");
      return;
    }

    setDocuments((prev) =>
      prev.map((d) =>
        d.id === docId
          ? { ...d, docTypeId: targetSlotId, slotState: "CONFIRMED" }
          : d
      )
    );

    const targetSlot = requiredSlots.find((s) => s.docTypeId === targetSlotId);
    toast.success(`Slotted to ${targetSlot?.label || "Checklist"}`, {
      description: "Document confirmed and gap updated in real-time.",
    });

    setTimeout(() => {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.8 },
      });
    }, 200);
  };

  const handleConfirmDoc = (docId: string) => {
    setDocuments((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, slotState: "CONFIRMED" } : d))
    );
    toast.success("Document confirmed by executive");
  };

  const handleBulkConfirm = () => {
    const highConfUnconfirmed = documents.filter(
      (d) => d.compositeConfidence >= 0.85 && d.slotState !== "CONFIRMED"
    );

    if (highConfUnconfirmed.length === 0) {
      toast.info("No unconfirmed high-confidence documents to bulk-confirm.");
      return;
    }

    setDocuments((prev) =>
      prev.map((d) =>
        d.compositeConfidence >= 0.85 ? { ...d, slotState: "CONFIRMED" } : d
      )
    );

    toast.success(`Bulk-confirmed ${highConfUnconfirmed.length} document(s)`, {
      description: "High-confidence items (≥85%) verified in single click.",
    });
  };

  return (
    <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="space-y-4">
        <div className="flex items-center justify-between bg-white p-3 rounded-lg border border-slate-200">
          <div className="flex items-center space-x-2 text-xs text-slate-600">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Interactive Slotting Desk: Drag files from Unsorted into target checklist slots.</span>
          </div>
          <button
            onClick={handleBulkConfirm}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Bulk Confirm High-Confidence (≥85%)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5">
            <UnsortedTray
              documents={unsortedDocs}
              onConfirmDoc={handleConfirmDoc}
            />
          </div>

          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Resolved Checklist Slots (Scope Inheritance Applied)
              </h2>
              <span className="text-[11px] text-slate-500">
                {requiredSlots.length} rules active
              </span>
            </div>

            <div className="space-y-3">
              {requiredSlots.map((slot) => {
                const slottedDocs = documents.filter(
                  (d) => d.docTypeId === slot.docTypeId
                );
                return (
                  <DroppableSlot
                    key={slot.docTypeId}
                    slot={slot}
                    documents={slottedDocs}
                    onConfirmDoc={handleConfirmDoc}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <DragOverlay>
        {activeDragDoc ? (
          <div className="w-[300px] bg-white border-2 border-blue-600 rounded-lg p-3 shadow-2xl rotate-2">
            <div className="text-xs font-bold text-slate-900 truncate">
              {activeDragDoc.fileName}
            </div>
            <div className="text-[11px] text-blue-600 font-semibold mt-1">
              Dragging to slot...
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
