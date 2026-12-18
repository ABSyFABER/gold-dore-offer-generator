"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Menu,
  Scale,
  ShieldCheck,
  Sparkles,
  UserCircle2,
  X,
} from "lucide-react";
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-[#C5A059]/30 bg-[#0A1628]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 sm:py-3">
        {/* Left: Gold Doré Offer Generator logo & wordmark */}
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="group flex min-w-0 items-center gap-2.5 focus:outline-none sm:gap-3"
          aria-label="Gold Doré Offer Generator Home"
        >
          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full bg-[#0D1627] shadow-[0_0_18px_rgba(212,175,55,0.24)] ring-1 ring-[#D4AF37]/40 transition-all group-hover:ring-[#FFD700]/80 group-hover:shadow-[0_0_22px_rgba(255,215,0,0.35)] sm:h-11 sm:w-11">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logos/gold-offer-generator-logo.png?v=3"
              alt="Gold Doré Offer Generator Logo"
              className="block h-full w-full rounded-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="font-heading truncate text-[15px] font-bold leading-tight tracking-wide text-[#F5EDD8] sm:text-lg">
              Gold Doré Offer Generator
            </p>
            <p className="font-label hidden truncate text-[9px] text-[#C5A059] sm:block">
              Verified Supply Matching
            </p>
          </div>
        </Link>

        {/* Right navigation */}
        <nav
          aria-label="Primary navigation"
          className="flex shrink-0 items-center gap-2 lg:gap-2.5"
        >
          <Link
            href="/#requirement-wizard"
            className="font-label hidden whitespace-nowrap text-[11px] text-[#F5EDD8]/80 transition-colors hover:text-[#E6C888] xl:inline-block"
          >
            Match Offer
          </Link>
          <Link
            href="/#methodology"
            className="font-label hidden whitespace-nowrap text-[11px] text-[#F5EDD8]/80 transition-colors hover:text-[#E6C888] xl:inline-block"
          >
            Scoring Model
          </Link>

          <div className="hidden md:block">
            <InstallAppButton variant="header" />
          </div>

          <Link
            href="/account"
            aria-label="Buyer Account"
            title="Account"
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border font-label text-[11px] leading-none transition-colors sm:h-auto sm:w-auto sm:px-3 sm:py-2 ${
              isAccountView
                ? "border-[#D4AF37] bg-[#C5A059]/20 text-[#E6C888]"
                : "border-[#C5A059]/35 bg-[#0A192F]/80 text-[#F5EDD8]/85 hover:border-[#D4AF37] hover:text-[#E6C888]"
            }`}
          >
            <UserCircle2 className="h-4 w-4 shrink-0 text-[#D4AF37] sm:h-3.5 sm:w-3.5" />
            <span className="hidden sm:inline">Account</span>
          </Link>

          <a
            href={DEFAULT_BOOKING_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-gold-outline hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-[11px] leading-none lg:inline-flex"
          >
            <Calendar className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
            <span>Book Call</span>
          </a>

          <Link
            href="/admin"
            className={`hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-3 py-2 font-label text-[11px] leading-none transition-colors lg:inline-flex ${
              isAdminView
                ? "border-[#D4AF37] bg-[#C5A059]/20 text-[#E6C888]"
                : "border-[#C5A059]/30 bg-[#0A192F]/80 text-[#F5EDD8]/75 hover:border-[#C5A059]/65 hover:text-[#E6C888]"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#C5A059]" />
            <span>Admin</span>
          </Link>

          {/* Mobile & Tablet menu toggle */}
          <button
            id="mobile-nav-toggle"
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-menu"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#C5A059]/40 bg-[#0A192F]/85 text-[#E6C888] transition-colors hover:border-[#D4AF37] lg:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </nav>
      </div>

      {/* Responsive Mobile & Tablet Navigation Drawer */}
      <div
        id="mobile-nav-menu"
        aria-hidden={!mobileMenuOpen}
        className={`${
          mobileMenuOpen ? "block" : "hidden"
        } border-t border-[#C5A059]/25 bg-[#081326]/98 px-4 pb-5 pt-4 shadow-2xl lg:hidden sm:px-6`}
      >
        <div className="mx-auto max-w-6xl space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <Link
              href="/#requirement-wizard"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C5A059]/30 bg-[#0A192F]/85 px-2.5 py-2.5 font-label text-[10px] tracking-[0.08em] text-[#F5EDD8]/90 transition-colors hover:border-[#D4AF37] hover:text-[#E6C888]"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
              <span>Match Offer</span>
            </Link>
            <Link
              href="/#methodology"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C5A059]/30 bg-[#0A192F]/85 px-2.5 py-2.5 font-label text-[10px] tracking-[0.08em] text-[#F5EDD8]/90 transition-colors hover:border-[#D4AF37] hover:text-[#E6C888]"
            >
              <Scale className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
              <span>Scoring Model</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="md:hidden">
              <InstallAppButton
                variant="menu"
                onTrigger={() => setMobileMenuOpen(false)}
              />
            </div>

            <a
              href={DEFAULT_BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="btn-gold-outline flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-3 text-xs leading-none"
            >
              <Calendar className="h-4 w-4 shrink-0 text-[#D4AF37]" />
              <span>Book Consultation Call</span>
            </a>

            <Link
              href="/account"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-4 py-3 font-label text-[11px] leading-none transition-colors sm:hidden ${
                isAccountView
                  ? "border-[#D4AF37] bg-[#C5A059]/20 text-[#E6C888]"
                  : "border-[#C5A059]/35 bg-[#0A192F]/85 text-[#F5EDD8]/90 hover:border-[#D4AF37] hover:text-[#E6C888]"
              }`}
            >
              <UserCircle2 className="h-4 w-4 shrink-0 text-[#D4AF37]" />
              <span>Buyer Account &amp; Alerts</span>
            </Link>

            <Link
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-4 py-3 font-label text-[11px] leading-none transition-colors ${
                isAdminView
                  ? "border-[#D4AF37] bg-[#C5A059]/20 text-[#E6C888]"
                  : "border-[#C5A059]/30 bg-[#0A192F]/85 text-[#F5EDD8]/80 hover:border-[#C5A059]/65 hover:text-[#E6C888]"
              }`}
            >
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#C5A059]" />
              <span>Admin Portal</span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
