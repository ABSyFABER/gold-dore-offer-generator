import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/AdminDashboard";
import { BrandFooter } from "@/components/BrandFooter";
import { BrandHeader } from "@/components/BrandHeader";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  listActiveRefineries,
  listAdminLeads,
  listAdminOffersWithCounts,
  listAdminSellers,
  listAdminUserAccounts,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Administrator Console | Gold Doré Offer Generator",
  description:
    "Restricted advisory dashboard for managing Gold Processing Taskforce supply offers, sellers, buyer leads, and user analytics.",
  alternates: {
    canonical: "/admin",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default async function AdminPage() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    redirect("/admin/login");
  }

  const [
    initialOffers,
    initialLeads,
    initialSellers,
    initialUsers,
    refineries,
  ] = await Promise.all([
    listAdminOffersWithCounts(),
    listAdminLeads(),
    listAdminSellers(),
    listAdminUserAccounts(),
    listActiveRefineries(),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <BrandHeader isAdminView />
      <main className="flex-1">
        <AdminDashboard
          initialOffers={initialOffers}
          initialLeads={initialLeads}
          initialSellers={initialSellers}
          initialUsers={initialUsers}
          refineries={refineries}
        />
      </main>
      <BrandFooter />
    </div>
  );
}
