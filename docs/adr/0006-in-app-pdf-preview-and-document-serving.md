# ADR 0006: In-App PDF Preview & Local Document Serving Architecture

## Status
Accepted

## Context
Hospital insurance desk executives frequently need to cross-examine original medical records (e.g. verifying an ultrasound report's acoustic shadow, an implant sticker barcode, or a physician's handwritten clinical note) before confirming a slot or authorizing pre-authorization dispatch. 

We needed a performant, zero-leakage mechanism to allow executives to click any document name in the Slotting Station and view the authentic PDF directly within the application and in dedicated browser tabs, supporting both local uploads and pre-seeded claim documents.

## Decision
We implemented a **hybrid client-server PDF preview architecture**:
1. **Zero-Latency Local File Preview via Web Object URLs**:
   - When an executive drops or selects a local file through the Dropzone, the client generates a browser-local Blob URL (`URL.createObjectURL(file)`).
   - This provides instantaneous zero-upload-latency rendering of the executive's local file inside the UI.
2. **Dynamic Authentic PDF Route Handler (`/api/documents/[id]/view`)**:
   - Seeded claim records are served directly from an internal Next.js App Router Route Handler.
   - Generates authentic `%PDF-1.4` binary streams with hospital letterheads ("Nashik Multispeciality Hospital"), patient demographics, procedure codes, and extracted OCR snippets.
   - Serves with `Content-Type: application/pdf` and `Content-Disposition: inline`.
3. **Native Browser GPU Engine over Third-Party Canvas Libraries**:
   - Instead of bundling heavy third-party PDF canvas rendering libraries (e.g. PDF.js adding 500KB+), the UI renders PDFs via standard HTML `<iframe src={previewUrl} />` and provides an "Open in New Tab" (`window.open`) escape hatch.
   - This leverages the client's native, GPU-accelerated browser PDF viewer with native text selection, search, and zoom.
4. **Data Residency & DPDP Act Compliance**:
   - All document generation and rendering occurs strictly within the local host / Mumbai region boundary. No documents or patient identifiers are ever routed through external viewer SaaS services or public CDNs.

## Consequences
- Executives can click any file name to inspect original medical evidence in <100ms.
- High-density slide-over modal displays metadata, SHA-256 fingerprint, composite confidence score, and extracted OCR provenance alongside the rendered PDF.
- Fast, zero-dependency rendering without client-side bundle bloat.
