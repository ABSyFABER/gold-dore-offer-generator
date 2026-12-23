import { NextRequest, NextResponse } from "next/server";
import {
  createQuoteRequest,
  getLeadSummaryById,
  getOfferById,
} from "@/lib/db";
import { notifyTailoredOfferRequest } from "@/lib/notifications";
import {
  quoteRequestSchema,
  sanitizeOptionalText,
  sanitizeText,
} from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = quoteRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please check your request details and try again.",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const lead = await getLeadSummaryById(data.leadId);
    if (!lead) {
      return NextResponse.json(
        { error: "Unable to locate your requirement submission. Please submit the form again." },
        { status: 404 }
      );
    }

    let resolvedOfferId: string | null = null;
    let resolvedOfferRef: string | null = null;
    if (data.offerId) {
      const offer = await getOfferById(data.offerId);
      if (!offer || offer.status !== "PUBLISHED") {
        return NextResponse.json(
          { error: "The selected offer is no longer available." },
          { status: 404 }
        );
      }
      resolvedOfferId = offer.id;
      resolvedOfferRef = offer.referenceCode;
    }

    const sanitizedPreferredTerms = sanitizeText(data.preferredTerms, 2000);
    const sanitizedTargetPricing = sanitizeOptionalText(data.targetPricing, 200);
    const sanitizedDeliveryTimeline = sanitizeOptionalText(
      data.deliveryTimeline,
      150
    );

    const created = await createQuoteRequest({
      leadId: lead.id,
      offerId: resolvedOfferId,
      requestType: data.requestType,
      preferredTerms: sanitizedPreferredTerms,
      targetQuantityKg: data.targetQuantityKg ?? null,
      targetPricing: sanitizedTargetPricing,
      deliveryTimeline: sanitizedDeliveryTimeline,
    });

    const referenceCode = `QR-${created.id.slice(0, 8).toUpperCase()}`;

    console.info(
      JSON.stringify({
        event:
          data.requestType === "TAILORED_OFFER"
            ? "tailored_offer_requested"
            : "quote_requested",
        quoteRequestId: created.id,
        referenceCode,
        leadId: lead.id,
        buyerCompany: lead.buyerCompany,
        offerRef: resolvedOfferRef,
      })
    );

    if (data.requestType === "TAILORED_OFFER") {
      const adminUrl = request.nextUrl?.origin
        ? `${request.nextUrl.origin}/admin`
        : null;
      await notifyTailoredOfferRequest({
        quoteRequestId: created.id,
        referenceCode,
        leadId: lead.id,
        createdAt: created.createdAt,
        transactionRole: lead.transactionRole,
        buyerName: lead.buyerName,
        buyerCompany: lead.buyerCompany,
        buyerEmail: lead.buyerEmail,
        buyerGmail: lead.buyerGmail,
        buyerPhone: lead.buyerPhone,
        incoterm: lead.incoterm,
        originCountry: lead.originCountry,
        destination: lead.destination === "N/A" ? null : lead.destination,
        customDestination: lead.customDestination,
        bestMatchScore: lead.bestMatchScore,
        targetQuantityKg: data.targetQuantityKg ?? null,
        targetPricing: sanitizedTargetPricing,
        deliveryTimeline: sanitizedDeliveryTimeline,
        preferredTerms: sanitizedPreferredTerms,
        adminUrl,
      });
    }

    return NextResponse.json(
      {
        id: created.id,
        referenceCode,
        requestType: data.requestType,
        offerReferenceCode: resolvedOfferRef,
        createdAt: created.createdAt,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/quote-requests error:", err);
    return NextResponse.json(
      { error: "Unable to record your request at this time." },
      { status: 500 }
    );
  }
}
