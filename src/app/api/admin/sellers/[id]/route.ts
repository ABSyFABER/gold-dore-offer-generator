import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { deleteSeller, getSellerById, updateSeller } from "@/lib/db";
import {
  sanitizeOptionalText,
  sanitizeText,
  sellerFormSchema,
} from "@/lib/validation";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const seller = await getSellerById(id);
  if (!seller) {
    return NextResponse.json(
      { error: "Seller portfolio not found" },
      { status: 404 }
    );
  }
  return NextResponse.json({ seller });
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
    const existing = await getSellerById(id);
    if (!existing) {
      return NextResponse.json(
        { error: "Seller portfolio not found" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const parsed = sellerFormSchema.safeParse(body);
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
    const seller = await updateSeller(id, {
      sellerName: sanitizeText(d.sellerName, 180),
      sellerContactName: sanitizeText(d.sellerContactName, 120),
      sellerPhone: sanitizeText(d.sellerPhone, 60),
      sellerEmail: sanitizeOptionalText(d.sellerEmail, 160),
      sellerAddress: sanitizeOptionalText(d.sellerAddress, 300),
      sellerNotes: sanitizeOptionalText(d.sellerNotes, 1000),
      publishSellerName: Boolean(d.publishSellerName),
    });

    return NextResponse.json({ seller });
  } catch (err) {
    console.error("PATCH /api/admin/sellers/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update seller portfolio" },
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
    const existing = await getSellerById(id);
    if (!existing) {
      return NextResponse.json(
        { error: "Seller portfolio not found" },
        { status: 404 }
      );
    }

    await deleteSeller(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/sellers/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete seller portfolio" },
      { status: 500 }
    );
  }
}
