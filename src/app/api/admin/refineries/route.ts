import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { upsertRefinery } from "@/lib/db";
import { sanitizeText } from "@/lib/validation";

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      name?: string;
      country?: string;
    };
    const name = sanitizeText(body?.name, 120);
    const country = sanitizeText(body?.country, 80) || "International";

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Refinery name is required" },
        { status: 400 }
      );
    }

    const refinery = await upsertRefinery(name, country);
    return NextResponse.json({ refinery }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/refineries error:", err);
    return NextResponse.json(
      { error: "Failed to add refinery" },
      { status: 500 }
    );
  }
}
