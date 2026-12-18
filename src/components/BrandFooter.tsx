import Link from "next/link";
import { Calendar, ExternalLink, Lock } from "lucide-react";
import { DEFAULT_BOOKING_URL } from "@/lib/constants";
import { InstallAppButton } from "./InstallAppButton";

const FABER_CONSULTING_URL = "https://faberconsulting.buildandprotect.workers.dev/";
const TASKFORCE_WHATSAPP_URL =
  "https://whatsapp.com/channel/0029Vb6W8BeGE56qMc1mJ21k";

export function RavenSealWatermark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 240"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="120"
        cy="120"
        r="110"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle
        cx="120"
        cy="120"
        r="96"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="4 6"
      />
      <circle
        cx="120"
        cy="120"
        r="72"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      {/* Stylized architectural raven silhouette + circuit wing accents */}
      <path
        d="M84 166 C88 140, 96 112, 114 96 C122 89, 136 86, 150 91 L168 97 L153 105 C154 118, 148 134, 134 148 L156 164 L132 162 L120 174 L112 160 L84 166 Z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M116 116 L132 126 L124 142"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <circle cx="137" cy="98" r="2.6" fill="currentColor" />
    </svg>
  );
}

export function BrandFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-[#C5A059]/35 bg-[#071120] py-12">
      {/* Subtle architectural raven-seal watermark */}
      <RavenSealWatermark className="pointer-events-none absolute -right-12 -bottom-16 h-64 w-64 text-[#C5A059]/[0.045]" />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          {/* Powered by A-B-Sy FABER Consulting & Gold Processing Taskforce */}
          <div className="w-full lg:w-auto">
            <p className="font-label mb-3 text-[10px] text-[#C5A059]">
              Powered by
            </p>
            <div className="grid grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:items-center sm:gap-4">
              <a
                href={FABER_CONSULTING_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex min-w-0 items-center gap-3 rounded-xl border border-[#C5A059]/30 bg-[#0A192F]/80 px-3.5 py-2.5 transition-colors hover:border-[#D4AF37] hover:bg-[#0E2240]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logos/faber.png"
                  alt="A-B-Sy FABER Consulting"
                  className="h-10 w-10 shrink-0 rounded-lg border border-[#C5A059]/40 bg-[#0A1628] object-contain p-0.5"
                />
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-heading text-sm font-semibold text-[#F5EDD8] group-hover:text-[#E6C888]">
                    <span className="truncate">A-B-Sy FABER Consulting</span>
                    <ExternalLink className="h-3 w-3 shrink-0 text-[#C5A059]" />
                  </p>
                  <p className="text-[11px] text-[#F5EDD8]/60">
                    Advisory &amp; Mandate Desk
                  </p>
                </div>
              </a>

              <a
                href={TASKFORCE_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex min-w-0 items-center gap-3 rounded-xl border border-[#C5A059]/30 bg-[#0A192F]/80 px-3.5 py-2.5 transition-colors hover:border-[#D4AF37] hover:bg-[#0E2240]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logos/taskforce.png?v=2"
                  alt="Gold Processing Taskforce"
                  className="h-10 w-10 shrink-0 rounded-full border border-[#C5A059]/45 bg-[#0A1628] object-contain p-0.5"
                />
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-heading text-sm font-semibold text-[#F5EDD8] group-hover:text-[#E6C888]">
                    <span className="truncate">Gold Processing Taskforce</span>
                    <ExternalLink className="h-3 w-3 shrink-0 text-[#C5A059]" />
                  </p>
                  <p className="text-[11px] text-[#F5EDD8]/60">
                    Official WhatsApp Channel
                  </p>
                </div>
              </a>
            </div>
          </div>

          <div className="flex w-full flex-wrap items-center gap-3 sm:gap-4 lg:w-auto">
            <InstallAppButton variant="footer" />
            <a
              href={DEFAULT_BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold-outline inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-4 py-2.5 text-[11px] leading-none"
            >
              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
              Schedule Consultation
            </a>
            <Link
              href="/admin"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs text-[#F5EDD8]/60 transition-colors hover:text-[#E6C888]"
            >
              <Lock className="h-3.5 w-3.5 shrink-0" />
              Administrator Login
            </Link>
          </div>
        </div>

        <div className="gold-rule my-7 opacity-60" />

        <div className="flex flex-col justify-between gap-4 text-xs leading-relaxed text-[#F5EDD8]/60 md:flex-row md:items-center">
          <p className="max-w-3xl">
            This platform provides structured introductions to verified Gold Doré supply
            opportunities published via the{" "}
            <a
              href={TASKFORCE_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#E6C888] underline decoration-[#C5A059]/50 underline-offset-2 hover:text-[#FFD700]"
            >
              Gold Processing Taskforce
            </a>{" "}
            channel and powered by{" "}
            <a
              href={FABER_CONSULTING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#E6C888] underline decoration-[#C5A059]/50 underline-offset-2 hover:text-[#FFD700]"
            >
              A-B-Sy FABER Consulting
            </a>
            . Full commercial terms, seller identity, KYC/CIS documentation, and Sale &amp;
            Purchase Agreements are disclosed exclusively after a scheduled consultation.
          </p>
          <p className="shrink-0 font-label text-[10px] text-[#C5A059]/75">
            &copy; {new Date().getFullYear()} Gold Doré Offer Generator
          </p>
        </div>
      </div>
    </footer>
  );
}
