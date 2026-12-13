import Link from "next/link";
import { Calendar, ShieldCheck } from "lucide-react";
import { DEFAULT_BOOKING_URL } from "@/lib/constants";

interface BrandHeaderProps {
  isAdminView?: boolean;
}

export function BrandHeader({ isAdminView = false }: BrandHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#C5A059]/30 bg-[#0A1628]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Left: A-B-Sy FABER Consulting logo */}
        <Link
          href="/"
          className="group flex items-center gap-3 focus:outline-none"
          aria-label="A-B-Sy FABER Consulting — Gold Doré Offer Generator Home"
        >
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#C5A059]/45 bg-[#0A192F] p-0.5 transition-colors group-hover:border-[#D4AF37] sm:h-14 sm:w-14">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logos/faber.png"
              alt="A-B-Sy FABER Consulting Seal"
              className="h-full w-full rounded-md object-contain"
            />
          </div>
          <div className="hidden sm:block">
            <p className="font-heading text-base font-bold tracking-wide text-[#F5EDD8] leading-tight">
              A-B-Sy FABER
            </p>
            <p className="font-label text-[10px] text-[#C5A059]">
              Consulting Advisory
            </p>
          </div>
        </Link>

        {/* Center navigation */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-2 sm:gap-5"
        >
          <Link
            href="/#requirement-wizard"
            className="font-label hidden text-[11px] text-[#F5EDD8]/80 transition-colors hover:text-[#E6C888] md:inline-block"
          >
            Match Offer
          </Link>
          <Link
            href="/#methodology"
            className="font-label hidden text-[11px] text-[#F5EDD8]/80 transition-colors hover:text-[#E6C888] lg:inline-block"
          >
            Scoring Model
          </Link>
          <a
            href={DEFAULT_BOOKING_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-gold-outline inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-[10px] sm:px-3.5 sm:text-[11px]"
          >
            <Calendar className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span>Book Call</span>
          </a>
          <Link
            href="/admin"
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-2 text-[10px] font-label transition-colors sm:px-3 sm:text-[11px] ${
              isAdminView
                ? "border-[#D4AF37] bg-[#C5A059]/20 text-[#E6C888]"
                : "border-[#C5A059]/30 bg-[#0A192F]/80 text-[#F5EDD8]/75 hover:border-[#C5A059]/65 hover:text-[#E6C888]"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#C5A059]" />
            <span>Admin</span>
          </Link>
        </nav>

        {/* Right: Gold Processing Taskforce logo */}
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="font-label text-[10px] text-[#E6C888] leading-tight">
              Gold Processing
            </p>
            <p className="font-label text-[10px] text-[#C5A059]/85 leading-tight">
              Taskforce
            </p>
          </div>
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border border-[#C5A059]/50 bg-[#0A192F] p-0.5 sm:h-14 sm:w-14">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logos/taskforce.png"
              alt="Gold Processing Taskforce Seal"
              className="h-full w-full rounded-full object-contain"
            />
          </div>
        </div>
      </div>
    </header>
  );
}
