import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  createOffer,
  getOfferByReferenceCode,
  listAdminOffersWithCounts,
} from "@/lib/db";
import { notifySubscribersForPublishedOffer } from "@/lib/notifications";
import {
  offerFormSchema,
  sanitizeOptionalText,
  sanitizeStringArray,
  sanitizeText,
} from "@/lib/validation";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const offers = await listAdminOffersWithCounts();
    return NextResponse.json({ offers });
  } catch (err) {
    console.error("GET /api/admin/offers error:", err);
    return NextResponse.json(
      { error: "Failed to load offers" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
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
    const rawRef = sanitizeText(d.referenceCode, 50).toUpperCase();
    const referenceCode =
      rawRef ||
      `GPT-OFFER-${new Date().getFullYear()}-${crypto
        .randomUUID()
        .slice(0, 6)
        .toUpperCase()}`;

    const existing = await getOfferByReferenceCode(referenceCode);
    if (existing) {
      return NextResponse.json(
        { error: `Reference code "${referenceCode}" already exists.` },
        { status: 409 }
      );
    }

    const destinationIrrelevant =
      d.incoterms.length > 0 &&
      d.incoterms.every((t) => t === "EXW" || t === "FCA");
    const resolvedDestinations = destinationIrrelevant ? [] : d.destinations;

    const rawPubDate = d.publicationDate?.trim();
    const parsedPubDate = rawPubDate ? new Date(rawPubDate) : new Date();
    const publicationDateIso = Number.isNaN(parsedPubDate.getTime())
      ? new Date().toISOString()
      : parsedPubDate.toISOString();

    const resolvedTitle =
      sanitizeText(d.title, 180) ||
      `${d.originCountry || "Gold Doré"} Supply — ${referenceCode}`;

    const created = await createOffer({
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

    if (created.status === "PUBLISHED") {
      await notifySubscribersForPublishedOffer(
        created,
        request.nextUrl?.origin ?? null
      );
    }

    return NextResponse.json({ offer: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/offers error:", err);
    return NextResponse.json(
      { error: "Failed to create offer" },
      { status: 500 }
    );
  }
}
