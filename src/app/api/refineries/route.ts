import { NextResponse } from "next/server";
import { listActiveRefineries } from "@/lib/db";

export async function GET() {
  try {
    const refineries = await listActiveRefineries();
    return NextResponse.json({ refineries });
  } catch (err) {
    console.error("GET /api/refineries error:", err);
    return NextResponse.json(
      { error: "Unable to load refineries" },
      { status: 500 }
    );
  }
}
