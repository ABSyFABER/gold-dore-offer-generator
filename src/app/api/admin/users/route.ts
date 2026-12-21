import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { listAdminUserAccounts } from "@/lib/db";
import { analyzeUserLocations } from "@/lib/userAnalytics";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const users = await listAdminUserAccounts();
    const analysis = analyzeUserLocations(users);

    return NextResponse.json({ users, analysis });
  } catch (err) {
    console.error("GET /api/admin/users error:", err);
    return NextResponse.json(
      { error: "Failed to load user accounts" },
      { status: 500 }
    );
  }
}
