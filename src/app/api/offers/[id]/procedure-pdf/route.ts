import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getOfferById, getOfferProcedurePdf } from "@/lib/db";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const preview = searchParams.get("preview") === "1";

    const offer = await getOfferById(id);
    if (!offer) {
      return NextResponse.json({ error: "Offer not found" }, { status: 404 });
    }

    if (offer.status !== "PUBLISHED") {
      const isAdmin = await isAdminAuthenticated();
      if (!isAdmin) {
        return NextResponse.json(
          { error: "Procedure document is not available for public download" },
          { status: 403 }
        );
      }
    }

    const doc = await getOfferProcedurePdf(id);
    if (!doc) {
      return NextResponse.json(
        { error: "No procedure PDF is attached to this offer" },
        { status: 404 }
      );
    }

    const safeFilename = doc.filename.replace(/["\\\r\n]/g, "_");

    return new NextResponse(new Uint8Array(doc.bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${preview ? "inline" : "attachment"}; filename="${safeFilename}"`,
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("GET /api/offers/[id]/procedure-pdf error:", err);
    return NextResponse.json(
      { error: "Failed to download procedure PDF" },
      { status: 500 }
    );
  }
}
