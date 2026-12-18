import type { Metadata } from "next";
import { AccountPortal } from "@/components/AccountPortal";
import { BrandFooter } from "@/components/BrandFooter";
import { BrandHeader } from "@/components/BrandHeader";
import { listActiveRefineries } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Buyer Account & Offer Alerts | Gold Doré Offer Generator",
  description:
    "Create your Gold Offer Generator account, confirm your email address, and receive automatic notifications when new offers match your requirements or custom alert criteria.",
};

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ verified?: string; verifyError?: string }>;
}) {
  const [refineries, params] = await Promise.all([
    listActiveRefineries(),
    searchParams,
  ]);

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <BrandHeader isAccountView />

      <main className="flex-1 py-8 sm:py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <AccountPortal
            refineries={refineries}
            initialVerifiedFlag={params.verified === "1"}
            initialVerifyError={params.verifyError ?? null}
          />
        </div>
      </main>

      <BrandFooter />
    </div>
  );
}
