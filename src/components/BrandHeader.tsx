import Link from "next/link";
import { Calendar, ShieldCheck, UserCircle2 } from "lucide-react";
import { DEFAULT_BOOKING_URL } from "@/lib/constants";
import { InstallAppButton } from "./InstallAppButton";

interface BrandHeaderProps {
  isAdminView?: boolean;
  isAccountView?: boolean;
}

export function BrandHeader({
  isAdminView = false,
  isAccountView = false,
}: BrandHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#C5A059]/30 bg-[#0A1628]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Left: Gold Doré Offer Generator logo & wordmark */}
        <Link
          href="/"
          className="group flex items-center gap-3 focus:outline-none"
          aria-label="Gold Doré Offer Generator Home"
        >
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border border-[#D4AF37]/65 bg-[#0A192F] p-0.5 shadow-[0_0_18px_rgba(212,175,55,0.2)] transition-colors group-hover:border-[#FFD700] sm:h-13 sm:w-13">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logos/gold-offer-generator-share.jpg?v=2"
              alt="Gold Offer Generator Logo"
              className="h-full w-full rounded-full object-cover"
            />
          </div>
          <div>
            <p className="font-heading text-base font-bold tracking-wide text-[#F5EDD8] leading-tight sm:text-lg">
              Gold Doré Offer Generator
            </p>
            <p className="font-label hidden text-[9px] text-[#C5A059] sm:block">
              Verified Supply Matching
            </p>
          </div>
        </Link>

        {/* Right navigation */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-2 sm:gap-3"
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
          <InstallAppButton variant="header" />
          <Link
            href="/account"
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-2 text-[10px] font-label transition-colors sm:px-3 sm:text-[11px] ${
              isAccountView
                ? "border-[#D4AF37] bg-[#C5A059]/20 text-[#E6C888]"
                : "border-[#C5A059]/35 bg-[#0A192F]/80 text-[#F5EDD8]/85 hover:border-[#D4AF37] hover:text-[#E6C888]"
            }`}
          >
            <UserCircle2 className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span>Account</span>
          </Link>
          <a
            href={DEFAULT_BOOKING_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-gold-outline inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-[10px] sm:px-3.5 sm:text-[11px]"
          >
            <Calendar className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span className="hidden xs:inline sm:inline">Book Call</span>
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
      </div>
    </header>
  );
}
