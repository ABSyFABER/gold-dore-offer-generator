import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  deleteOfferProcedurePdf,
  getOfferById,
  saveOfferProcedurePdf,
} from "@/lib/db";

const MAX_PROCEDURE_PDF_BYTES = 5 * 1024 * 1024; // 5 MB

function sanitizePdfFilename(raw: string): string {
  const base = raw.split(/[\\/]/).pop() || "procedure.pdf";
  const cleaned = base
    .replace(/[^A-Za-z0-9._ -]/g, "_")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 140);
  if (!cleaned || cleaned === ".pdf") return "offer-procedure.pdf";
  return cleaned.toLowerCase().endsWith(".pdf") ? cleaned : `${cleaned}.pdf`;
}

function isValidPdfBytes(bytes: Uint8Array): boolean {
  // Check for "%PDF-" magic header within the first 1024 bytes
  const limit = Math.min(bytes.length - 4, 1024);
  for (let i = 0; i <= limit; i++) {
    if (
      bytes[i] === 0x25 && // %
      bytes[i + 1] === 0x50 && // P
      bytes[i + 2] === 0x44 && // D
      bytes[i + 3] === 0x46 && // F
      bytes[i + 4] === 0x2d // -
    ) {
      return true;
    }
  }
  return false;
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const existing = await getOfferById(id);
    if (!existing) {
      return NextResponse.json({ error: "Offer not found" }, { status: 404 });
    }

    const formData = await request.formData();
    const fileEntry = formData.get("file");

    if (!fileEntry || typeof fileEntry === "string") {
      return NextResponse.json(
        { error: "Please attach a PDF file." },
        { status: 400 }
      );
    }

    if (fileEntry.size === 0) {
      return NextResponse.json(
        { error: "Uploaded PDF file is empty." },
        { status: 400 }
      );
    }

    if (fileEntry.size > MAX_PROCEDURE_PDF_BYTES) {
      return NextResponse.json(
        { error: "Procedure PDF exceeds the 5 MB size limit." },
        { status: 413 }
      );
    }

    const arrayBuffer = await fileEntry.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    if (!isValidPdfBytes(bytes)) {
      return NextResponse.json(
        { error: "Invalid file format. Only valid PDF (.pdf) documents are allowed." },
        { status: 400 }
      );
    }

    const filename = sanitizePdfFilename(fileEntry.name || "procedure.pdf");
    const saved = await saveOfferProcedurePdf(id, filename, bytes);

    return NextResponse.json({
      ok: true,
      filename: saved.filename,
      sizeBytes: saved.sizeBytes,
    });
  } catch (err) {
    console.error("POST /api/admin/offers/[id]/procedure-pdf error:", err);
    return NextResponse.json(
      { error: "Failed to upload procedure PDF" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const existing = await getOfferById(id);
    if (!existing) {
      return NextResponse.json({ error: "Offer not found" }, { status: 404 });
    }

    await deleteOfferProcedurePdf(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/offers/[id]/procedure-pdf error:", err);
    return NextResponse.json(
      { error: "Failed to remove procedure PDF" },
      { status: 500 }
    );
  }
}
