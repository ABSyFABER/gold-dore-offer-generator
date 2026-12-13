import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { listAdminLeads } from "@/lib/db";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const leads = await listAdminLeads();
    const stats = {
      total: leads.length,
      matched: leads.filter((l) => !l.isUnmatched).length,
      unmatched: leads.filter((l) => l.isUnmatched).length,
    };

    return NextResponse.json({ leads, stats });
  } catch (err) {
    console.error("GET /api/admin/leads error:", err);
    return NextResponse.json(
      { error: "Failed to load leads" },
      { status: 500 }
    );
  }
}
