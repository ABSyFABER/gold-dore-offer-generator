import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  createOffer,
  getOfferByReferenceCode,
  listAdminOffersWithCounts,
} from "@/lib/db";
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
    const referenceCode = sanitizeText(d.referenceCode, 50).toUpperCase();

    const existing = await getOfferByReferenceCode(referenceCode);
    if (existing) {
      return NextResponse.json(
        { error: `Reference code "${referenceCode}" already exists.` },
        { status: 409 }
      );
    }

    const created = await createOffer({
      referenceCode,
      title: sanitizeText(d.title, 180),
      publicationDate: new Date(d.publicationDate).toISOString(),
      validityText: sanitizeText(d.validityText, 120),
      originCountry: d.originCountry,
      destinations: d.destinations,
      customDestination: d.destinations.includes("Other")
        ? sanitizeOptionalText(d.customDestination, 120)
        : null,
      incoterms: d.incoterms,
      fcaRefineries: d.incoterms.includes("FCA")
        ? sanitizeStringArray(d.fcaRefineries)
        : [],
      cifProcedures: d.incoterms.includes("CIF") ? d.cifProcedures : [],
      fobExwPaymentTerms:
        d.incoterms.includes("FOB") || d.incoterms.includes("EXW")
          ? sanitizeOptionalText(d.fobExwPaymentTerms, 300)
          : null,
      quantityMinKg: d.quantityMinKg,
      quantityMaxKg: d.quantityMaxKg,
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

    return NextResponse.json({ offer: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/offers error:", err);
    return NextResponse.json(
      { error: "Failed to create offer" },
      { status: 500 }
    );
  }
}
