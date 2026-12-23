import { NextRequest, NextResponse } from "next/server";
import {
  DEFAULT_BOOKING_URL,
  formatCustomCifProcedure,
} from "@/lib/constants";
import { createLeadWithScores, listPublishedOffers } from "@/lib/db";
import { evaluateBuyerRequirements } from "@/lib/matching";
import { notifyUnmatchedLead } from "@/lib/notifications";
import { toPublicOffer } from "@/lib/offers";
import { getAuthenticatedUserId } from "@/lib/userAuth";
import {
  buyerSubmissionSchema,
  sanitizeOptionalText,
  sanitizeText,
} from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = buyerSubmissionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please check your inputs and complete all required fields.",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const skipsDestination =
      data.incoterm === "FCA" ||
      data.incoterm === "EXW" ||
      data.incoterm === "FOB";
    const resolvedDestination = skipsDestination
      ? null
      : (data.destination ?? null);
    const cleanedCustomCif =
      data.incoterm === "CIF" && data.cifProcedure === "CUSTOM"
        ? sanitizeOptionalText(data.customCifProcedure, 300)
        : null;
    const resolvedCifProcedure =
      data.incoterm === "CIF"
        ? data.cifProcedure === "CUSTOM" && cleanedCustomCif
          ? formatCustomCifProcedure(cleanedCustomCif)
          : (data.cifProcedure ?? null)
        : null;

    const sanitized = {
      destination: resolvedDestination,
      customDestination:
        !skipsDestination && resolvedDestination === "Other"
          ? sanitizeOptionalText(data.customDestination, 120)
          : null,
      originCountry: data.originCountry,
      incoterm: data.incoterm,
      fcaRefinery:
        data.incoterm === "FCA"
          ? sanitizeOptionalText(data.fcaRefinery, 150)
          : null,
      cifProcedure: resolvedCifProcedure,
      fobExwPaymentPref:
        data.incoterm === "FOB" || data.incoterm === "EXW"
          ? sanitizeOptionalText(data.fobExwPaymentPref, 300)
          : null,
      quantityKg: data.quantityKg ?? null,
      priceBasisNote: sanitizeOptionalText(data.priceBasisNote, 200),
      purityExpectation: sanitizeOptionalText(data.purityExpectation, 100),
      timeline: sanitizeOptionalText(data.timeline, 150),
      remarks: sanitizeOptionalText(data.remarks, 1500),
      transactionRole: data.transactionRole,
      buyerName: sanitizeText(data.buyerName, 120),
      buyerCompany: sanitizeText(data.buyerCompany, 160),
      buyerEmail: sanitizeText(data.buyerEmail, 160).toLowerCase(),
      buyerGmail: data.buyerGmail ?? null,
      buyerPhone: sanitizeText(data.buyerPhone, 40),
    };

    const [hydratedOffers, authenticatedUserId] = await Promise.all([
      listPublishedOffers(),
      getAuthenticatedUserId().catch(() => null),
    ]);
    const evaluation = evaluateBuyerRequirements(sanitized, hydratedOffers);

    const bestOfferId = evaluation.bestMatch?.offer.id ?? null;
    const isUnmatched = !evaluation.isMatched;

    const lead = await createLeadWithScores(
      {
        ...sanitized,
        userAccountId: authenticatedUserId,
        destination: sanitized.destination ?? "N/A",
        bestMatchScore: evaluation.bestScore,
        isUnmatched,
        bestOfferId,
      },
      evaluation.allScores.map((item) => ({
        offerId: item.offer.id,
        score: item.breakdown.score,
        originScore: item.breakdown.originScore,
        destinationScore: item.breakdown.destinationScore,
        incotermScore: item.breakdown.incotermScore,
        procedureScore: item.breakdown.procedureScore,
        quantityBonus: item.breakdown.quantityBonus,
        isMatch: item.breakdown.isMatch,
      }))
    );

    console.info(
      JSON.stringify({
        event: "lead_submitted",
        status: isUnmatched ? "UNMATCHED_DEMAND" : "MATCHED",
        leadId: lead.id,
        transactionRole: sanitized.transactionRole,
        buyerCompany: sanitized.buyerCompany,
        route: `${sanitized.originCountry} -> ${sanitized.destination}`,
        incoterm: sanitized.incoterm,
        bestScore: evaluation.bestScore,
        bestOfferRef: evaluation.bestMatch?.offer.referenceCode ?? null,
      })
    );

    if (isUnmatched) {
      const closest = evaluation.allScores[0];
      const closestOfferRef =
        closest && closest.breakdown.score > 0
          ? `${closest.offer.referenceCode} (${closest.breakdown.score}%)`
          : null;
      const adminUrl = request.nextUrl?.origin
        ? `${request.nextUrl.origin}/admin`
        : null;

      await notifyUnmatchedLead({
        leadId: lead.id,
        transactionRole: sanitized.transactionRole,
        buyerName: sanitized.buyerName,
        buyerCompany: sanitized.buyerCompany,
        buyerEmail: sanitized.buyerEmail,
        buyerGmail: sanitized.buyerGmail,
        buyerPhone: sanitized.buyerPhone,
        incoterm: sanitized.incoterm,
        originCountry: sanitized.originCountry,
        destination: sanitized.destination,
        customDestination: sanitized.customDestination,
        fcaRefinery: sanitized.fcaRefinery,
        cifProcedure: sanitized.cifProcedure,
        fobExwPaymentPref: sanitized.fobExwPaymentPref,
        quantityKg: sanitized.quantityKg,
        priceBasisNote: sanitized.priceBasisNote,
        purityExpectation: sanitized.purityExpectation,
        timeline: sanitized.timeline,
        remarks: sanitized.remarks,
        bestScore: evaluation.bestScore,
        closestOfferRef,
        bookingUrl: DEFAULT_BOOKING_URL,
        adminUrl,
      });
    }

    return NextResponse.json({
      leadId: lead.id,
      isMatched: evaluation.isMatched,
      bestScore: evaluation.bestScore,
      bookingUrl: DEFAULT_BOOKING_URL,
      bestMatch: evaluation.bestMatch
        ? {
            offer: toPublicOffer(evaluation.bestMatch.offer),
            breakdown: evaluation.bestMatch.breakdown,
          }
        : null,
      alternatives: evaluation.alternatives.map((alt) => ({
        offer: toPublicOffer(alt.offer),
        breakdown: alt.breakdown,
      })),
    });
  } catch (err) {
    console.error("POST /api/match error:", err);
    return NextResponse.json(
      { error: "Unable to process your requirements at this time." },
      { status: 500 }
    );
  }
}
