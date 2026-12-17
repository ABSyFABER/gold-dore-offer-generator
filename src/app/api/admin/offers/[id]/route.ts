import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { OFFER_STATUSES } from "@/lib/constants";
import {
  deleteOffer,
  getOfferById,
  getOfferByReferenceCode,
  updateOffer,
  updateOfferStatus,
} from "@/lib/db";
import { notifySubscribersForPublishedOffer } from "@/lib/notifications";
import {
  getPublishValidationIssues,
  offerFormSchema,
  sanitizeOptionalText,
  sanitizeStringArray,
  sanitizeText,
} from "@/lib/validation";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const offer = await getOfferById(id);
  if (!offer) {
    return NextResponse.json({ error: "Offer not found" }, { status: 404 });
  }
  return NextResponse.json({ offer });
}

export async function PATCH(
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

    const body = (await request.json()) as Record<string, unknown>;

    // Support quick status-only updates from the admin table
    if (
      body &&
      typeof body === "object" &&
      Object.keys(body).length === 1 &&
      typeof body.status === "string" &&
      (OFFER_STATUSES as readonly string[]).includes(body.status)
    ) {
      if (body.status === "PUBLISHED") {
        const issues = getPublishValidationIssues(existing);
        if (issues.length > 0) {
          return NextResponse.json(
            {
              error:
                "Complete required fields before publishing this draft: " +
                issues.map((i) => i.message.replace(/ is required to publish\.$/, "")).join(", ") +
                ".",
              issues,
            },
            { status: 400 }
          );
        }
      }

      const updated = await updateOfferStatus(id, body.status);
      if (existing.status !== "PUBLISHED" && updated.status === "PUBLISHED") {
        await notifySubscribersForPublishedOffer(
          updated,
          request.nextUrl?.origin ?? null
        );
      }
      return NextResponse.json({ offer: updated });
    }

    const parsed = offerFormSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          issues: parsed.error.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const referenceCode =
      sanitizeText(d.referenceCode, 50).toUpperCase() || existing.referenceCode;

    if (referenceCode !== existing.referenceCode) {
      const duplicate = await getOfferByReferenceCode(referenceCode);
      if (duplicate) {
        return NextResponse.json(
          { error: `Reference code "${referenceCode}" already exists.` },
          { status: 409 }
        );
      }
    }

    const destinationIrrelevant =
      d.incoterms.length > 0 &&
      d.incoterms.every((t) => t === "EXW" || t === "FCA");
    const resolvedDestinations = destinationIrrelevant ? [] : d.destinations;

    const rawPubDate = d.publicationDate?.trim();
    const parsedPubDate = rawPubDate
      ? new Date(rawPubDate)
      : new Date(existing.publicationDate);
    const publicationDateIso = Number.isNaN(parsedPubDate.getTime())
      ? new Date().toISOString()
      : parsedPubDate.toISOString();

    const resolvedTitle =
      sanitizeText(d.title, 180) ||
      `${d.originCountry || "Gold Doré"} Supply — ${referenceCode}`;

    const updated = await updateOffer(id, {
      referenceCode,
      title: resolvedTitle,
      publicationDate: publicationDateIso,
      validityText: sanitizeText(d.validityText, 120) || "Subject to confirmation",
      originCountry: d.originCountry,
      destinations: resolvedDestinations,
      customDestination:
        !destinationIrrelevant && resolvedDestinations.includes("Other")
          ? sanitizeOptionalText(d.customDestination, 120)
          : null,
      incoterms: d.incoterms,
      fcaRefineries: d.incoterms.includes("FCA")
        ? sanitizeStringArray(d.fcaRefineries)
        : [],
      cifProcedures: d.incoterms.includes("CIF") ? d.cifProcedures : [],
      swiftInstruments:
        d.incoterms.includes("CIF") &&
        d.cifProcedures.includes("SBLC_DLC_BLOCKED_FUNDS")
          ? d.swiftInstruments
          : [],
      fobExwPaymentTerms:
        d.incoterms.includes("FOB") || d.incoterms.includes("EXW")
          ? sanitizeOptionalText(d.fobExwPaymentTerms, 300)
          : null,
      quantityMinKg: d.quantityMinKg,
      quantityMaxKg: d.quantityMaxKg,
      trialQuantityKg: d.trialQuantityKg,
      monthlyQuantityKg: d.monthlyQuantityKg,
      quantitySchedule: d.quantitySchedule,
      purityRange: sanitizeText(d.purityRange, 80),
      pricingBasis: sanitizeText(d.pricingBasis, 160),
      showPriceToBuyer: Boolean(d.showPriceToBuyer),

      sellerName: sanitizeText(d.sellerName, 180),
      sellerContactName: sanitizeOptionalText(d.sellerContactName, 120),
      sellerPhone: sanitizeOptionalText(d.sellerPhone, 60),
      sellerEmail: sanitizeOptionalText(d.sellerEmail, 160),
      sellerAddress: sanitizeOptionalText(d.sellerAddress, 300),
      sellerNotes: sanitizeOptionalText(d.sellerNotes, 1000),
      publishSellerName: Boolean(d.publishSellerName),

      description: sanitizeText(d.description, 4000),
      termsAndConditions: sanitizeText(d.termsAndConditions, 5000),
      documentation: sanitizeStringArray(d.documentation),
      status: d.status,
    });

    if (updated.status === "PUBLISHED") {
      await notifySubscribersForPublishedOffer(
        updated,
        request.nextUrl?.origin ?? null
      );
    }

    return NextResponse.json({ offer: updated });
  } catch (err) {
    console.error("PATCH /api/admin/offers/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update offer" },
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

    await deleteOffer(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/offers/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete offer" },
      { status: 500 }
    );
  }
}
