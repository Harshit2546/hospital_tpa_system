"use client";

import React, { useState, useRef } from "react";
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
  Loader2,
  Sparkles,
  Clock,
  ShieldCheck,
  Check,
  Eye,
  Filter,
  ExternalLink,
  X,
} from "lucide-react";
import { toast } from "sonner";
import confetti from "canvas-confetti";
import { ClaimDoc } from "@/lib/mock-data";
import { uploadDocumentAction, slotDocumentAction } from "@/app/actions/documents";

interface SlottingStationProps {
  claimId: string;
  initialDocuments?: ClaimDoc[];
  documents?: ClaimDoc[];
  onDocumentsChange?: (docs: ClaimDoc[]) => void;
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
  onPreview,
}: {
  doc: ClaimDoc;
  onConfirm?: (docId: string) => void;
  onPreview?: (doc: ClaimDoc) => void;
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
          : doc.slotState !== "CONFIRMED"
          ? "border-amber-200 bg-amber-50/20 hover:border-amber-300"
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
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPreview?.(doc);
              }}
              className="text-xs font-semibold text-slate-900 hover:text-blue-600 hover:underline truncate max-w-[190px] flex items-center space-x-1 text-left cursor-pointer group/title"
              title="Click to preview authentic PDF"
            >
              <span className="truncate">{doc.fileName}</span>
              <ExternalLink className="w-3 h-3 text-blue-500 opacity-60 group-hover/title:opacity-100 shrink-0" />
            </button>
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
            className="inline-flex items-center space-x-1 px-2.5 py-1 rounded text-white bg-blue-600 hover:bg-blue-700 font-semibold shadow-sm transition-colors text-xs"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Confirm Document</span>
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
  filterMode,
  onConfirmDoc,
  onPreviewDoc,
}: {
  slot: { docTypeId: string; label: string; minCount: number; maxAgeHours?: number | null };
  documents: ClaimDoc[];
  filterMode: "ALL" | "UNCONFIRMED_ONLY";
  onConfirmDoc: (docId: string) => void;
  onPreviewDoc?: (doc: ClaimDoc) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: slot.docTypeId,
    data: slot,
  });

  const confirmedDocs = documents.filter((d) => d.slotState === "CONFIRMED");
  const isSatisfied = confirmedDocs.length >= slot.minCount;

  const visibleDocs =
    filterMode === "UNCONFIRMED_ONLY"
      ? documents.filter((d) => d.slotState !== "CONFIRMED")
      : documents;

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

      {visibleDocs.length === 0 ? (
        <div className="py-4 text-center text-xs text-slate-400">
          {filterMode === "UNCONFIRMED_ONLY" && documents.length > 0 ? (
            <div className="text-[11px] text-emerald-600 flex items-center justify-center space-x-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>All documents in this slot are confirmed</span>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <UploadCloud className="w-5 h-5 mx-auto mb-1 text-slate-300" />
              <span>Drop file here to satisfy rule</span>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {visibleDocs.map((doc) => (
            <DraggableDocCard
              key={doc.id}
              doc={doc}
              onConfirm={onConfirmDoc}
              onPreview={onPreviewDoc}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function DocumentUploadDropzone({
  claimId,
  existingSha256InClaim,
  onDocumentUploaded,
}: {
  claimId: string;
  existingSha256InClaim: string[];
  onDocumentUploaded: (doc: ClaimDoc) => void;
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFiles = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);

    const fileArray = Array.from(files);

    for (const file of fileArray) {
      const formData = new FormData();
      formData.append("file", file);

      try {
        const result = await uploadDocumentAction(
          claimId,
          existingSha256InClaim,
          formData
        );

        if (result.success && result.document) {
          const localUrl = URL.createObjectURL(file);
          const docWithUrl: ClaimDoc = {
            ...result.document,
            fileUrl: localUrl,
          };
          onDocumentUploaded(docWithUrl);
          const shaPrefix = result.document.sha256
            ? result.document.sha256.substring(0, 8)
            : "verified";
          toast.success(`Ingested: ${file.name}`, {
            description: `Validated via file-pipeline. SHA-256: ${shaPrefix}... Click file name to view PDF.`,
          });
        } else {
          if (result.needsPassword) {
            toast.error("Password-Protected PDF", {
              description: `${file.name}: ${result.error}`,
            });
          } else if (result.statusCode === 409) {
            toast.warning("Duplicate File", {
              description: `${file.name}: ${result.error}`,
            });
          } else if (result.statusCode === 413) {
            toast.error("File Too Large (>15MB)", {
              description: `${file.name}: ${result.error}`,
            });
          } else if (result.statusCode === 415) {
            toast.error("Unsupported File Type", {
              description: `${file.name}: ${result.error}`,
            });
          } else {
            toast.error("Upload Failed", {
              description: `${file.name}: ${result.error || "Validation error"}`,
            });
          }
        }
      } catch (err: any) {
        toast.error("Upload Error", {
          description: `Failed to upload ${file.name}: ${err?.message || "Unknown error"}`,
        });
      }
    }

    setIsUploading(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
    }
  };

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={() => fileInputRef.current?.click()}
      className={`relative cursor-pointer rounded-lg border-2 border-dashed p-3.5 transition-all text-center select-none ${
        isDragOver
          ? "border-blue-500 bg-blue-50/80 ring-2 ring-blue-200 shadow-md"
          : isUploading
          ? "border-slate-300 bg-slate-50 opacity-75 cursor-wait"
          : "border-slate-300 bg-white hover:border-blue-400 hover:bg-slate-50/60 shadow-sm"
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
        onChange={handleFileChange}
        className="hidden"
        disabled={isUploading}
      />

      <div className="flex flex-col items-center justify-center space-y-1">
        {isUploading ? (
          <>
            <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
            <div className="text-xs font-semibold text-slate-800">
              Validating through file-pipeline...
            </div>
            <div className="text-[10px] text-slate-500 font-mono">
              Inspecting magic bytes & SHA-256 hash
            </div>
          </>
        ) : (
          <>
            <div className="p-1.5 rounded-full bg-blue-50 text-blue-600 mb-0.5">
              <UploadCloud className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-800 hover:text-blue-600">
                Upload New Document
              </span>{" "}
              <span className="text-xs text-slate-500">or drop here</span>
            </div>
            <p className="text-[10px] text-slate-400 font-mono">
              PDF, PNG, JPG up to 15MB · Auto-deduplicated
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function UnsortedTray({
  documents,
  filterMode,
  onConfirmDoc,
  onPreviewDoc,
}: {
  documents: ClaimDoc[];
  filterMode: "ALL" | "UNCONFIRMED_ONLY";
  onConfirmDoc: (docId: string) => void;
  onPreviewDoc?: (doc: ClaimDoc) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: "UNSORTED_TRAY",
  });

  const visibleDocs =
    filterMode === "UNCONFIRMED_ONLY"
      ? documents.filter((d) => d.slotState !== "CONFIRMED")
      : documents;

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
          {visibleDocs.length}
        </span>
      </div>

      {visibleDocs.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-400">
          <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-1.5" />
          <p className="font-medium text-slate-600">No unconfirmed files here</p>
          <p className="text-[11px] mt-0.5">All files slotted or verified</p>
        </div>
      ) : (
        <div className="space-y-2.5 mt-3">
          {visibleDocs.map((doc) => (
            <DraggableDocCard
              key={doc.id}
              doc={doc}
              onConfirm={onConfirmDoc}
              onPreview={onPreviewDoc}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function DocumentPreviewModal({
  doc,
  onClose,
  onConfirm,
}: {
  doc: ClaimDoc;
  onClose: () => void;
  onConfirm?: (docId: string) => void;
}) {
  const previewUrl = doc.fileUrl || `/api/documents/${doc.id}/view`;
  const isHighConfidence = doc.compositeConfidence >= 0.85;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center space-x-3 truncate">
            <div className="p-2 rounded-lg bg-blue-100 text-blue-700">
              <FileText className="w-5 h-5" />
            </div>
            <div className="truncate">
              <div className="flex items-center space-x-2">
                <h3 className="text-sm font-bold text-slate-900 truncate">
                  {doc.fileName}
                </h3>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold ${
                    isHighConfidence
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-amber-50 text-amber-700 border border-amber-200"
                  }`}
                >
                  {(doc.compositeConfidence * 100).toFixed(0)}% Confidence
                </span>
                {doc.slotState === "CONFIRMED" ? (
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded flex items-center">
                    <CheckCircle2 className="w-3 h-3 mr-1" /> Confirmed
                  </span>
                ) : (
                  <span className="text-[10px] bg-amber-100 text-amber-800 font-semibold px-2 py-0.5 rounded">
                    Unconfirmed
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                {(doc.fileSize / 1024).toFixed(0)} KB · {doc.mimeType} · SHA-256:{" "}
                {doc.sha256 ? `${doc.sha256.substring(0, 12)}...` : "Verified"}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 hover:text-slate-900 shadow-sm transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open in New Tab</span>
            </a>
            {doc.slotState !== "CONFIRMED" && (
              <button
                onClick={() => {
                  onConfirm?.(doc.id);
                  onClose();
                }}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-sm transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Confirm Slot</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
              title="Close viewer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body: Real PDF rendered in iframe */}
        <div className="flex-1 bg-slate-100 p-2 overflow-hidden flex flex-col min-h-[500px]">
          <iframe
            src={previewUrl}
            title={doc.fileName}
            className="w-full flex-1 rounded-md border border-slate-200 bg-white shadow-sm"
          />
        </div>

        {/* Modal Footer: OCR Snippet provenance */}
        {doc.ocrSnippet && (
          <div className="px-5 py-2.5 border-t border-slate-200 bg-slate-50/80 flex items-start space-x-2 text-xs text-slate-600">
            <span className="font-bold text-slate-700 shrink-0">
              Extracted OCR Provenance:
            </span>
            <span className="italic line-clamp-2">&ldquo;{doc.ocrSnippet}&rdquo;</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function SlottingStation({
  claimId,
  initialDocuments,
  documents: propDocuments,
  onDocumentsChange,
  requiredSlots,
}: SlottingStationProps) {
  const [internalDocs, setInternalDocs] = useState<ClaimDoc[]>(
    propDocuments || initialDocuments || []
  );
  const [activeDragDoc, setActiveDragDoc] = useState<ClaimDoc | null>(null);
  const [filterMode, setFilterMode] = useState<"ALL" | "UNCONFIRMED_ONLY">("ALL");
  const [previewDoc, setPreviewDoc] = useState<ClaimDoc | null>(null);

  // Sync internal state when parent updates documents
  React.useEffect(() => {
    if (propDocuments) {
      setInternalDocs(propDocuments);
    }
  }, [propDocuments]);

  const documents = propDocuments || internalDocs;

  const updateDocuments = (newDocs: ClaimDoc[]) => {
    setInternalDocs(newDocs);
    onDocumentsChange?.(newDocs);
  };

  const unconfirmedCount = documents.filter((d) => d.slotState !== "CONFIRMED").length;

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
      const updated = documents.map((d) =>
        d.id === docId ? { ...d, docTypeId: null, slotState: "UNSORTED" as const } : d
      );
      updateDocuments(updated);
      toast.info("Document moved to Unsorted Tray");
      slotDocumentAction({
        claimId,
        docId,
        targetSlotId: null,
        slotState: "UNSORTED",
      }).catch((err) => console.error("Slot persistence error:", err));
      return;
    }

    const updated = documents.map((d) =>
      d.id === docId
        ? { ...d, docTypeId: targetSlotId, slotState: "CONFIRMED" as const }
        : d
    );
    updateDocuments(updated);

    const targetSlot = requiredSlots.find((s) => s.docTypeId === targetSlotId);
    toast.success(`Slotted to ${targetSlot?.label || "Checklist"}`, {
      description: "Document confirmed and gap updated in real-time.",
    });

    slotDocumentAction({
      claimId,
      docId,
      targetSlotId,
      slotState: "CONFIRMED",
    }).catch((err) => console.error("Slot persistence error:", err));

    setTimeout(() => {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.8 },
      });
    }, 200);
  };

  const handleConfirmDoc = (docId: string) => {
    const doc = documents.find((d) => d.id === docId);
    const updated = documents.map((d) =>
      d.id === docId ? { ...d, slotState: "CONFIRMED" as const } : d
    );
    updateDocuments(updated);
    toast.success("Document confirmed by executive");

    if (doc) {
      slotDocumentAction({
        claimId,
        docId,
        targetSlotId: doc.docTypeId,
        slotState: "CONFIRMED",
      }).catch((err) => console.error("Slot confirm error:", err));
    }
  };

  const handleBulkConfirm = () => {
    const highConfUnconfirmed = documents.filter(
      (d) => d.compositeConfidence >= 0.85 && d.slotState !== "CONFIRMED"
    );

    if (highConfUnconfirmed.length === 0) {
      toast.info("No unconfirmed high-confidence documents to bulk-confirm.");
      return;
    }

    const updated = documents.map((d) =>
      d.compositeConfidence >= 0.85 ? { ...d, slotState: "CONFIRMED" as const } : d
    );
    updateDocuments(updated);

    for (const doc of highConfUnconfirmed) {
      slotDocumentAction({
        claimId,
        docId: doc.id,
        targetSlotId: doc.docTypeId,
        slotState: "CONFIRMED",
      }).catch((err) => console.error("Bulk slot confirm error:", err));
    }

    const remainingUnconfirmed = updated.filter((d) => d.slotState !== "CONFIRMED").length;

    if (remainingUnconfirmed > 0) {
      setFilterMode("UNCONFIRMED_ONLY");
      toast.success(`Bulk-confirmed ${highConfUnconfirmed.length} document(s)`, {
        description: `Filtered view: Showing remaining ${remainingUnconfirmed} document(s) requiring manual check.`,
      });
    } else {
      toast.success(`All documents confirmed!`, {
        description: "Zero gaps remaining across checklist.",
      });
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.7 },
      });
    }
  };

  return (
    <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="space-y-4">
        {/* Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-lg border border-slate-200">
          {/* Quick-Filter Segmented Buttons */}
          <div className="flex items-center space-x-1 bg-slate-100 p-0.5 rounded-md border border-slate-200">
            <button
              onClick={() => setFilterMode("ALL")}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-all ${
                filterMode === "ALL"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              All Files ({documents.length})
            </button>
            <button
              onClick={() => setFilterMode("UNCONFIRMED_ONLY")}
              className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded transition-all ${
                filterMode === "UNCONFIRMED_ONLY"
                  ? "bg-amber-500 text-white shadow-sm"
                  : "text-amber-800 hover:text-amber-900"
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Attention Needed</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  filterMode === "UNCONFIRMED_ONLY"
                    ? "bg-amber-600 text-white"
                    : "bg-amber-100 text-amber-900"
                }`}
              >
                {unconfirmedCount}
              </span>
            </button>
          </div>

          {/* Bulk Confirm Action */}
          <button
            onClick={handleBulkConfirm}
            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-md text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Bulk Confirm High-Confidence (≥85%)</span>
          </button>
        </div>

        {/* 2-Column Desk Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-3.5">
            <DocumentUploadDropzone
              claimId={claimId}
              existingSha256InClaim={
                documents
                  .map((d) => d.sha256)
                  .filter((hash): hash is string => typeof hash === "string")
              }
              onDocumentUploaded={(newDoc) => {
                updateDocuments([newDoc, ...documents]);
              }}
            />
            <UnsortedTray
              documents={unsortedDocs}
              filterMode={filterMode}
              onConfirmDoc={handleConfirmDoc}
              onPreviewDoc={setPreviewDoc}
            />
          </div>

          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Resolved Checklist Slots (Scope Inheritance Applied)
              </h2>
              <span className="text-[11px] text-slate-500">
                {filterMode === "UNCONFIRMED_ONLY"
                  ? "Showing slots with unconfirmed files"
                  : `${requiredSlots.length} rules active`}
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
                    filterMode={filterMode}
                    onConfirmDoc={handleConfirmDoc}
                    onPreviewDoc={setPreviewDoc}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {previewDoc && (
        <DocumentPreviewModal
          doc={previewDoc}
          onClose={() => setPreviewDoc(null)}
          onConfirm={handleConfirmDoc}
        />
      )}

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
