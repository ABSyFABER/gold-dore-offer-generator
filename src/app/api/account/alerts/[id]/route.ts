import { NextRequest, NextResponse } from "next/server";
import { buildDefaultAlertLabel } from "@/lib/alerts";
import {
  deleteOfferAlertPreference,
  updateOfferAlertPreference,
} from "@/lib/db";
import { getAuthenticatedUserId } from "@/lib/userAuth";
import { offerAlertPreferenceSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = (await request.json()) as Record<string, unknown>;

    // Quick toggle of isActive
    if (
      body &&
      typeof body === "object" &&
      Object.keys(body).length === 1 &&
      typeof body.isActive === "boolean"
    ) {
      const updated = await updateOfferAlertPreference(userId, id, {
        isActive: body.isActive,
      });
      if (!updated) {
        return NextResponse.json({ error: "Alert not found" }, { status: 404 });
      }
      return NextResponse.json({ alert: updated });
    }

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

    const updated = await updateOfferAlertPreference(userId, id, {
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

    if (!updated) {
      return NextResponse.json({ error: "Alert not found" }, { status: 404 });
    }

    return NextResponse.json({ alert: updated });
  } catch (err) {
    console.error("PATCH /api/account/alerts/[id] error:", err);
    return NextResponse.json(
      { error: "Unable to update alert preference." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const deleted = await deleteOfferAlertPreference(userId, id);
    if (!deleted) {
      return NextResponse.json({ error: "Alert not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/account/alerts/[id] error:", err);
    return NextResponse.json(
      { error: "Unable to delete alert preference." },
      { status: 500 }
    );
  }
}
