import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { createSeller, listAdminSellers } from "@/lib/db";
import {
  sanitizeOptionalText,
  sanitizeText,
  sellerFormSchema,
} from "@/lib/validation";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const sellers = await listAdminSellers();
    return NextResponse.json({ sellers });
  } catch (err) {
    console.error("GET /api/admin/sellers error:", err);
    return NextResponse.json(
      { error: "Failed to load seller portfolios" },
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
    const seller = await createSeller({
      sellerName: sanitizeText(d.sellerName, 180),
      sellerContactName: sanitizeText(d.sellerContactName, 120),
      sellerPhone: sanitizeText(d.sellerPhone, 60),
      sellerEmail: sanitizeOptionalText(d.sellerEmail, 160),
      sellerAddress: sanitizeOptionalText(d.sellerAddress, 300),
      sellerNotes: sanitizeOptionalText(d.sellerNotes, 1000),
      publishSellerName: Boolean(d.publishSellerName),
    });

    return NextResponse.json({ seller }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/sellers error:", err);
    return NextResponse.json(
      { error: "Failed to create seller portfolio" },
      { status: 500 }
    );
  }
}
