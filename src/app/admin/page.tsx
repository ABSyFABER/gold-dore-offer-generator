import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/AdminDashboard";
import { BrandFooter } from "@/components/BrandFooter";
import { BrandHeader } from "@/components/BrandHeader";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  listActiveRefineries,
  listAdminLeads,
  listAdminOffersWithCounts,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    redirect("/admin/login");
  }

  const [initialOffers, initialLeads, refineries] = await Promise.all([
    listAdminOffersWithCounts(),
    listAdminLeads(),
    listActiveRefineries(),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <BrandHeader isAdminView />
      <main className="flex-1">
        <AdminDashboard
          initialOffers={initialOffers}
          initialLeads={initialLeads}
          refineries={refineries}
        />
      </main>
      <BrandFooter />
    </div>
  );
}
