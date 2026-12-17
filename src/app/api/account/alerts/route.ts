import { NextRequest, NextResponse } from "next/server";
import { buildDefaultAlertLabel } from "@/lib/alerts";
import {
  createOfferAlertPreference,
  listUserAlertPreferences,
} from "@/lib/db";
import { getAuthenticatedUserId } from "@/lib/userAuth";
import { offerAlertPreferenceSchema } from "@/lib/validation";

export async function GET() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const alerts = await listUserAlertPreferences(userId);
    return NextResponse.json({ alerts });
  } catch (err) {
    console.error("GET /api/account/alerts error:", err);
    return NextResponse.json(
      { error: "Unable to load offer alert preferences." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = offerAlertPreferenceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please check your offer alert criteria.",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const label =
      d.label.trim() ||
      buildDefaultAlertLabel({
        incoterms: d.incoterms,
        originCountries: d.originCountries,
        destinations: d.destinations,
        cifProcedures: d.cifProcedures,
        fcaRefineries: d.fcaRefineries,
        minQuantityKg: d.minQuantityKg,
        maxQuantityKg: d.maxQuantityKg,
      });

    const created = await createOfferAlertPreference(userId, {
      label,
      incoterms: d.incoterms,
      originCountries: d.originCountries,
      destinations: d.destinations,
      cifProcedures: d.cifProcedures,
      fcaRefineries: d.fcaRefineries,
      minQuantityKg: d.minQuantityKg,
      maxQuantityKg: d.maxQuantityKg,
      isActive: d.isActive,
    });

    return NextResponse.json({ alert: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/account/alerts error:", err);
    return NextResponse.json(
      { error: "Unable to save offer alert preference." },
      { status: 500 }
    );
  }
}
