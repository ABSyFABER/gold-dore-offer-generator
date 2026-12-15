import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { DEFAULT_BOOKING_URL } from "@/lib/constants";
import { getLeadForPdf, getOfferById } from "@/lib/db";
import { toPublicOffer } from "@/lib/offers";
import { generateOfferPdf } from "@/lib/pdf";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const leadId = searchParams.get("leadId");
    const preview = searchParams.get("preview") === "1";

    const offer = await getOfferById(id);
    if (!offer) {
      return NextResponse.json({ error: "Offer not found" }, { status: 404 });
    }

    if (offer.status !== "PUBLISHED") {
      const isAdmin = await isAdminAuthenticated();
      if (!isAdmin) {
        return NextResponse.json(
          { error: "Offer is not available for public download" },
          { status: 403 }
        );
      }
    }

    let buyerCompany: string | null = null;
    let buyerName: string | null = null;
    let matchScore: number | null = null;

    if (leadId) {
      const lead = await getLeadForPdf(leadId, offer.id);
      if (lead) {
        buyerCompany = lead.buyerCompany;
        buyerName = lead.buyerName;
        matchScore = lead.matchScore;
      }
    }

    // Strict confidentiality: always convert through toPublicOffer before generating PDF
    const publicOffer = toPublicOffer(offer);
    const requestOrigin = new URL(request.url).origin;
    const procedurePdfUrl = publicOffer.procedurePdfFilename
      ? `${requestOrigin}/api/offers/${offer.id}/procedure-pdf`
      : null;

    const pdfBytes = await generateOfferPdf({
      offer: publicOffer,
      buyerCompany,
      buyerName,
      matchScore,
      bookingUrl: DEFAULT_BOOKING_URL,
      procedurePdfUrl,
    });

    const safeFilename = `Gold-Dore-Offer-${offer.referenceCode.replace(/[^A-Za-z0-9_-]/g, "")}.pdf`;

    return new NextResponse(new Uint8Array(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${preview ? "inline" : "attachment"}; filename="${safeFilename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("GET /api/offers/[id]/pdf error:", err);
    return NextResponse.json(
      { error: "Failed to generate offer PDF" },
      { status: 500 }
    );
  }
}
