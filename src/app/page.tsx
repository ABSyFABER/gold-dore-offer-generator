import {
  FileText,
  Globe2,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { BrandFooter, RavenSealWatermark } from "@/components/BrandFooter";
import { BrandHeader } from "@/components/BrandHeader";
import { BuyerWizard } from "@/components/BuyerWizard";
import { countPublishedOffers, listActiveRefineries } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [refineries, publishedCount] = await Promise.all([
    listActiveRefineries(),
    countPublishedOffers(),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <BrandHeader />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden pb-14 pt-12 sm:pb-16 sm:pt-16">
          {/* Subtle radial seal glow */}
          <div
            aria-hidden="true"
            className="hero-seal-glow pointer-events-none absolute left-1/2 top-4 h-[460px] w-[760px] -translate-x-1/2 rounded-full"
          />
          <RavenSealWatermark className="pointer-events-none absolute -left-20 top-6 h-72 w-72 text-[#C5A059]/[0.035]" />

          <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6">
            {/* Dual Brand Seals Emblem Row */}
            <div className="mb-7 flex items-center justify-center gap-5 sm:gap-7">
              <div className="h-20 w-20 overflow-hidden rounded-xl border border-[#C5A059]/55 bg-[#0A192F] p-1 shadow-[0_0_30px_rgba(197,160,89,0.18)] sm:h-24 sm:w-24">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logos/faber.png"
                  alt="A-B-Sy FABER Consulting"
                  className="h-full w-full rounded-lg object-contain"
                />
              </div>

              <div className="flex flex-col items-center gap-1.5">
                <div className="h-px w-10 bg-gradient-to-r from-transparent via-[#C5A059] to-transparent sm:w-14" />
                <span className="font-label text-[10px] text-[#C5A059]">
                  &times;
                </span>
                <div className="h-px w-10 bg-gradient-to-r from-transparent via-[#C5A059] to-transparent sm:w-14" />
              </div>

              <div className="h-20 w-20 overflow-hidden rounded-full border border-[#C5A059]/60 bg-[#0A192F] p-1 shadow-[0_0_30px_rgba(212,175,55,0.2)] sm:h-24 sm:w-24">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logos/taskforce.png"
                  alt="Gold Processing Taskforce"
                  className="h-full w-full rounded-full object-contain"
                />
              </div>
            </div>

            <p className="font-label text-[11px] text-[#C5A059]">
              A-B-Sy FABER Consulting &middot; Gold Processing Taskforce
            </p>

            <h1 className="font-heading mx-auto mt-3 max-w-3xl text-4xl font-bold tracking-tight text-[#F5EDD8] sm:text-5xl">
              Gold Doré Offer Generator
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-base font-medium text-[#E6C888] sm:text-lg">
              Answer 4 questions &mdash; receive a verified Gold Doré supply offer
            </p>

            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#F5EDD8]/72">
              Structured institutional matching against live consignments published
              via the Gold Processing Taskforce channel. Qualifying requirements
              (&ge; 75% fit) unlock an instant branded A4 offer PDF and direct
              advisory consultation.
            </p>

            {/* Institutional Trust Signals */}
            <div className="mx-auto mt-9 grid max-w-4xl grid-cols-1 gap-3.5 text-left sm:grid-cols-2 lg:grid-cols-4">
              <TrustCard
                icon={<ShieldCheck className="h-4 w-4 text-[#D4AF37]" />}
                title="Regulated Sourcing"
                desc="Vetted African origins with full export licensing"
              />
              <TrustCard
                icon={<FileText className="h-4 w-4 text-[#D4AF37]" />}
                title="Documented Lots"
                desc="Assay, Certificate of Origin &amp; customs dossier"
              />
              <TrustCard
                icon={<Scale className="h-4 w-4 text-[#D4AF37]" />}
                title="Transparent Fit"
                desc={`Weighted scoring across ${publishedCount} live published ${
                  publishedCount === 1 ? "offer" : "offers"
                }`}
              />
              <TrustCard
                icon={<Globe2 className="h-4 w-4 text-[#D4AF37]" />}
                title="Mandate Privacy"
                desc="Seller identity protected until scheduled consultation"
              />
            </div>
          </div>
        </section>

        {/* WIZARD SECTION */}
        <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
          <BuyerWizard refineries={refineries} />
        </section>

        {/* METHODOLOGY / WEIGHTING SECTION */}
        <section
          id="methodology"
          className="border-t border-[#C5A059]/25 bg-[#081326]/70 py-14"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="mb-8 text-center">
              <p className="font-label text-[10px] text-[#C5A059]">
                Transparent Qualification Standard
              </p>
              <h2 className="font-heading mt-1.5 text-2xl font-bold text-[#F5EDD8] sm:text-3xl">
                How Offers Are Matched
              </h2>
              <p className="mx-auto mt-2 max-w-2xl text-sm text-[#F5EDD8]/70">
                Every published Taskforce consignment is scored out of 100 points.
                Matches scoring 75% or above generate an immediate confidential offer
                introduction PDF.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <WeightCard
                points="30–40 pts"
                title="Incoterm Structure"
                detail="Exact FOB, FCA, EXW, or CIF alignment across multi-incoterm offers."
              />
              <WeightCard
                points="25 pts (CIF/FOB)"
                title="Destination Market"
                detail="Approved delivery corridor for export terms; redistributed automatically for local FCA & EXW."
              />
              <WeightCard
                points="25–35 pts"
                title="Origin Market"
                detail="Exact match across 10 African markets (relevant for CIF procedures and all local FCA/EXW lots)."
              />
              <WeightCard
                points="20–25 pts"
                title="Procedure Detail"
                detail="FCA refinery acceptance, CIF financial instrument, or FOB/EXW payment terms."
              />
            </div>
          </div>
        </section>
      </main>

      <BrandFooter />
    </div>
  );
}

function TrustCard({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="rounded-xl border border-[#C5A059]/30 bg-[#0A192F]/85 px-4 py-3.5">
      <div className="flex items-center gap-2">
        {icon}
        <p className="font-label text-[10px] text-[#E6C888]">{title}</p>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-[#F5EDD8]/70">{desc}</p>
    </div>
  );
}

function WeightCard({
  points,
  title,
  detail,
}: {
  points: string;
  title: string;
  detail: string;
}) {
  return (
    <div className="rounded-xl border border-[#C5A059]/30 bg-[#0A192F]/85 p-5">
      <span className="font-label inline-block rounded border border-[#C5A059]/45 bg-[#0A1628] px-2.5 py-1 text-[10px] text-[#D4AF37]">
        {points}
      </span>
      <h3 className="font-heading mt-3 text-lg font-semibold text-[#F5EDD8]">
        {title}
      </h3>
      <p className="mt-1.5 text-xs leading-relaxed text-[#F5EDD8]/70">{detail}</p>
    </div>
  );
}
