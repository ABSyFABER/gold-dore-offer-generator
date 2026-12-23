"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  MailCheck,
  MapPin,
  MessageCircle,
  UserPlus,
} from "lucide-react";
import {
  DESTINATIONS,
  GMAIL_HELPER_TEXT,
  INCOTERMS,
  ORIGIN_COUNTRIES,
  TRANSACTION_ROLE_OPTIONS,
} from "@/lib/constants";
import { resolveCountry } from "@/lib/countries";
import { CitySelect } from "./CitySelect";
import { CountrySelect } from "./CountrySelect";

interface PublicUserSummary {
  id: string;
  email: string;
  gmailAddress?: string | null;
  transactionRole?: string;
  name: string;
  company: string | null;
  location: string;
  city: string;
  whatsappNumber: string;
  emailVerified: boolean;
  notifyOnUnmatchedRequirements: boolean;
}

interface AccountPromptCardProps {
  isMatched: boolean;
  leadId: string;
  defaultName: string;
  defaultEmail: string;
  defaultGmail?: string;
  defaultRole?: string;
  defaultCompany: string;
  defaultWhatsapp: string;
  defaultIncoterm?: string;
  defaultOriginCountry?: string;
  defaultDestination?: string;
}

export function AccountPromptCard({
  isMatched,
  leadId,
  defaultName,
  defaultEmail,
  defaultGmail = "",
  defaultRole = "Buyer",
  defaultCompany,
  defaultWhatsapp,
  defaultIncoterm,
  defaultOriginCountry,
  defaultDestination,
}: AccountPromptCardProps) {
  const [authChecked, setAuthChecked] = useState(false);
  const [signedInUser, setSignedInUser] = useState<PublicUserSummary | null>(
    null
  );
  const [mode, setMode] = useState<"register" | "login">("register");

  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [gmailAddress, setGmailAddress] = useState(defaultGmail);
  const [transactionRole, setTransactionRole] = useState(
    defaultRole || "Buyer"
  );
  const [company, setCompany] = useState(defaultCompany);
  const [location, setLocation] = useState("");
  const [city, setCity] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState(defaultWhatsapp);
  const [password, setPassword] = useState("");
  const [notifyUnmatched, setNotifyUnmatched] = useState(true);
  const [newsletterOptIn, setNewsletterOptIn] = useState(false);

  const [showAlertPicker, setShowAlertPicker] = useState(false);
  const [alertIncoterms, setAlertIncoterms] = useState<string[]>(
    defaultIncoterm ? [defaultIncoterm] : []
  );
  const [alertOrigins, setAlertOrigins] = useState<string[]>(
    defaultOriginCountry ? [defaultOriginCountry] : []
  );
  const [alertDestinations, setAlertDestinations] = useState<string[]>(
    defaultDestination && defaultDestination !== "N/A"
      ? [defaultDestination]
      : []
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [registeredInfo, setRegisteredInfo] = useState<{
    email: string;
    verificationEmailSent: boolean;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/account/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { authenticated?: boolean; user?: PublicUserSummary } | null) => {
        if (!active) return;
        if (data?.authenticated && data.user) {
          setSignedInUser(data.user);
        }
      })
      .catch(() => {
        // Ignore silent auth check failures
      })
      .finally(() => {
        if (active) setAuthChecked(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleSelection = (
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    value: string
  ) => {
    setter(
      list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
    );
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid corporate email address.");
      return;
    }
    if (
      gmailAddress.trim() !== "" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gmailAddress.trim())
    ) {
      setError("Please enter a valid Gmail address (or leave it blank).");
      return;
    }
    if (!resolveCountry(location)) {
      setError("Please select the country you are located in.");
      return;
    }
    if (city.trim().length < 2) {
      setError("Please select or enter the city you are located in.");
      return;
    }
    if (!/^[+\d\s().-]{6,40}$/.test(whatsappNumber.trim())) {
      setError("Please enter a valid WhatsApp number (including country code).");
      return;
    }
    if (password.length < 8) {
      setError("Please choose a password of at least 8 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      const hasInitialAlertFilters =
        showAlertPicker &&
        (alertIncoterms.length > 0 ||
          alertOrigins.length > 0 ||
          alertDestinations.length > 0);

      const res = await fetch("/api/account/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          gmailAddress: gmailAddress.trim() || null,
          transactionRole,
          company: company.trim() || null,
          location: location.trim(),
          city: city.trim(),
          whatsappNumber: whatsappNumber.trim(),
          password,
          leadId,
          notifyOnUnmatchedRequirements: notifyUnmatched,
          newsletterOptIn,
          initialAlert: hasInitialAlertFilters
            ? {
                incoterms: alertIncoterms,
                originCountries: alertOrigins,
                destinations: alertDestinations,
              }
            : null,
        }),
      });

      const data = (await res.json()) as {
        user?: PublicUserSummary;
        verificationEmailSent?: boolean;
        error?: string;
        issues?: Array<{ message: string }>;
      };

      if (!res.ok) {
        setError(
          data.issues?.[0]?.message ||
            data.error ||
            "Unable to create your account right now."
        );
        return;
      }

      if (data.user) {
        setSignedInUser(data.user);
        setRegisteredInfo({
          email: data.user.email,
          verificationEmailSent: Boolean(data.verificationEmailSent),
        });
      }
    } catch {
      setError("Network error while creating your account. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/account/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });
      const data = (await res.json()) as {
        user?: PublicUserSummary;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Invalid email address or password.");
        return;
      }
      if (data.user) {
        setSignedInUser(data.user);
      }
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (registeredInfo) {
    return (
      <div
        id="account-created-confirmation"
        className="animate-step-reveal rounded-xl border border-emerald-400/45 bg-emerald-950/35 p-5 sm:p-6"
      >
        <div className="flex items-start gap-3.5">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/60 bg-emerald-500/20 text-emerald-300">
            <MailCheck className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="font-label text-[10px] text-emerald-300">
              Account Created &middot; Confirm Your Email
            </p>
            <h3 className="font-heading mt-1 text-xl font-bold text-[#F5EDD8]">
              Please confirm your email address to activate alerts.
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#F5EDD8]/85 sm:text-sm">
              {registeredInfo.verificationEmailSent ? (
                <>
                  We sent a confirmation link to{" "}
                  <span className="font-semibold text-[#E6C888]">
                    {registeredInfo.email}
                  </span>
                  . Click the link in your inbox to verify your email and receive
                  automatic notifications whenever new Gold Doré offers match your
                  requirements or alert preferences.
                </>
              ) : (
                <>
                  Your account for{" "}
                  <span className="font-semibold text-[#E6C888]">
                    {registeredInfo.email}
                  </span>{" "}
                  has been created. Open your Account Portal to resend your
                  confirmation email and manage your offer alert preferences.
                </>
              )}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/account"
                className="btn-gold-primary inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-xs"
              >
                Manage My Offer Alerts
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (authChecked && signedInUser) {
    return (
      <div
        id="account-signed-in-banner"
        className="rounded-xl border border-[#C5A059]/45 bg-[#081326]/90 p-5"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#D4AF37]/50 bg-[#0A192F] text-[#E6C888]">
              {signedInUser.emailVerified ? (
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-300" />
              ) : (
                <BellRing className="h-4.5 w-4.5 text-amber-300" />
              )}
            </div>
            <div>
              <p className="font-label text-[10px] text-[#C5A059]">
                Signed In as {signedInUser.name}
              </p>
              <p className="mt-0.5 text-sm font-medium text-[#F5EDD8]">
                {signedInUser.emailVerified
                  ? isMatched
                    ? "Your account is active — customize alerts for future offers anytime."
                    : "This unmatched requirement is linked to your account. We'll notify you as soon as a matching offer arrives."
                  : "Please confirm your email address in your Account Portal to activate automatic offer alerts."}
              </p>
            </div>
          </div>
          <Link
            href="/account"
            className="btn-gold-outline inline-flex shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs"
          >
            Open Account Portal
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      id="create-account-prompt"
      className="animate-step-reveal rounded-xl border border-[#D4AF37]/50 bg-gradient-to-br from-[#0A192F]/95 to-[#081326]/95 p-5 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-[#C5A059]/25 pb-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#D4AF37]/55 bg-[#D4AF37]/15 text-[#E6C888]">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <p className="font-label text-[10px] text-[#E6C888]">
              Gold Offer Generator Account &middot; Automatic Supply Alerts
            </p>
            <h3 className="font-heading mt-0.5 text-xl font-bold text-[#F5EDD8]">
              {isMatched
                ? "Open an account to receive alerts for future matching offers"
                : "Open an account to be notified as soon as a matching offer arrives"}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#F5EDD8]/75">
              Confirm your email address and tell us where you are located, your
              WhatsApp number, and the offer types you want to track. We will
              notify you automatically when matching Gold Doré consignments are
              published.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setMode((prev) => (prev === "register" ? "login" : "register"));
            setError(null);
          }}
          className="text-xs font-medium text-[#E6C888] underline decoration-[#C5A059]/60 underline-offset-4 hover:text-[#FFD700]"
        >
          {mode === "register"
            ? "Already have an account? Sign in"
            : "Need an account? Register"}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-lg border border-amber-400/50 bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-200"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
          <span>{error}</span>
        </div>
      )}

      {mode === "login" ? (
        <form
          method="post"
          autoComplete="on"
          onSubmit={handleLogin}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="prompt-login-email"
                className="mb-1 block text-xs font-medium text-[#E6C888]"
              >
                Email Address *
              </label>
              <input
                id="prompt-login-email"
                name="username"
                type="email"
                required
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onInput={(e) => setEmail((e.target as HTMLInputElement).value)}
                className="faber-input w-full px-3.5 py-2.5 text-base sm:text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="prompt-login-password"
                className="mb-1 block text-xs font-medium text-[#E6C888]"
              >
                Password *
              </label>
              <input
                id="prompt-login-password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="go"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onInput={(e) =>
                  setPassword((e.target as HTMLInputElement).value)
                }
                placeholder="Enter your password"
                className="faber-input w-full px-3.5 py-2.5 text-base sm:text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-gold-primary inline-flex items-center gap-2 rounded-lg px-5 py-3 text-xs"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign In & Link Requirements"
              )}
            </button>
          </div>
        </form>
      ) : (
        <form
          method="post"
          autoComplete="on"
          onSubmit={handleRegister}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label
                htmlFor="prompt-reg-name"
                className="mb-1 block text-xs font-medium text-[#E6C888]"
              >
                Full Name *
              </label>
              <input
                id="prompt-reg-name"
                name="name"
                type="text"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="faber-input w-full px-3.5 py-2.5 text-base sm:text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="prompt-reg-email"
                className="mb-1 block text-xs font-medium text-[#E6C888]"
              >
                Corporate Email (Confirmation Required) *
              </label>
              <input
                id="prompt-reg-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="faber-input w-full px-3.5 py-2.5 text-base sm:text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="prompt-reg-gmail"
                className="mb-1 block text-xs font-medium text-[#E6C888]"
              >
                Gmail Address (Optional)
              </label>
              <input
                id="prompt-reg-gmail"
                name="gmailAddress"
                type="email"
                value={gmailAddress}
                onChange={(e) => setGmailAddress(e.target.value)}
                placeholder="yourname@gmail.com"
                className="faber-input w-full px-3.5 py-2.5 text-base sm:text-sm"
              />
              <p className="mt-1 text-[11px] leading-snug text-[#F5EDD8]/70">
                {GMAIL_HELPER_TEXT}
              </p>
            </div>
            <div>
              <label
                htmlFor="prompt-reg-role"
                className="mb-1 block text-xs font-medium text-[#E6C888]"
              >
                Your Role *
              </label>
              <select
                id="prompt-reg-role"
                name="transactionRole"
                value={transactionRole}
                onChange={(e) => setTransactionRole(e.target.value)}
                className="faber-input w-full px-3.5 py-2.5 text-base sm:text-sm"
              >
                {TRANSACTION_ROLE_OPTIONS.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label} — {role.subtitle}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="prompt-reg-location"
                className="mb-1 flex items-center gap-1 text-xs font-medium text-[#E6C888]"
              >
                <MapPin className="h-3.5 w-3.5 text-[#C5A059]" />
                Country of Location *
              </label>
              <CountrySelect
                id="prompt-reg-location"
                required
                value={location}
                onChange={(nextCountry) => {
                  if (nextCountry !== location) setCity("");
                  setLocation(nextCountry);
                }}
                placeholder="Select your country..."
              />
            </div>
            <div>
              <label
                htmlFor="prompt-reg-city"
                className="mb-1 flex items-center gap-1 text-xs font-medium text-[#E6C888]"
              >
                City *
              </label>
              <CitySelect
                id="prompt-reg-city"
                country={location}
                required
                value={city}
                onChange={setCity}
              />
            </div>
            <div>
              <label
                htmlFor="prompt-reg-whatsapp"
                className="mb-1 flex items-center gap-1 text-xs font-medium text-[#E6C888]"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#C5A059]" />
                WhatsApp Number *
              </label>
              <input
                id="prompt-reg-whatsapp"
                name="tel"
                type="tel"
                required
                autoComplete="tel"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="+971 50 123 4567"
                className="faber-input w-full px-3.5 py-2.5 text-base sm:text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="prompt-reg-company"
                className="mb-1 block text-xs font-medium text-[#E6C888]"
              >
                Company / Entity (Optional)
              </label>
              <input
                id="prompt-reg-company"
                name="organization"
                type="text"
                autoComplete="organization"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company or desk name"
                className="faber-input w-full px-3.5 py-2.5 text-base sm:text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="prompt-reg-password"
                className="mb-1 block text-xs font-medium text-[#E6C888]"
              >
                Account Password (8+ chars) *
              </label>
              <input
                id="prompt-reg-password"
                name="new-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a secure password"
                className="faber-input w-full px-3.5 py-2.5 text-base sm:text-sm"
              />
            </div>
          </div>

          <div className="space-y-3 rounded-lg border border-[#C5A059]/25 bg-[#0A1628]/70 p-3.5">
            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#F5EDD8]/90">
              <input
                type="checkbox"
                checked={notifyUnmatched}
                onChange={(e) => setNotifyUnmatched(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#D4AF37]"
              />
              <span>
                Automatically email me whenever newly published offers match my
                unmatched requirements.
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#F5EDD8]/90">
              <input
                id="prompt-reg-newsletter"
                type="checkbox"
                checked={newsletterOptIn}
                onChange={(e) => setNewsletterOptIn(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#D4AF37]"
              />
              <span>
                Opt in to receive our newsletter concerning new Gold Doré
                procedures and strategic partnerships.
              </span>
            </label>

            <button
              type="button"
              onClick={() => setShowAlertPicker((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E6C888] hover:text-[#FFD700]"
            >
              {showAlertPicker ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
              {showAlertPicker
                ? "Hide custom offer alert types"
                : "Choose specific offer types to be notified for (optional)"}
            </button>

            {showAlertPicker && (
              <div className="space-y-3 border-t border-[#C5A059]/20 pt-3">
                <div>
                  <p className="font-label mb-1.5 text-[10px] text-[#C5A059]">
                    Preferred Incoterms (leave empty for any)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {INCOTERMS.map((term) => {
                      const active = alertIncoterms.includes(term.code);
                      return (
                        <button
                          key={term.code}
                          type="button"
                          onClick={() =>
                            toggleSelection(
                              alertIncoterms,
                              setAlertIncoterms,
                              term.code
                            )
                          }
                          className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                            active
                              ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#FFD700]"
                              : "border-[#C5A059]/30 bg-[#0A192F] text-[#F5EDD8]/75 hover:border-[#C5A059]/60"
                          }`}
                        >
                          {term.code}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="font-label mb-1.5 text-[10px] text-[#C5A059]">
                    Preferred African Origins (leave empty for any)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {ORIGIN_COUNTRIES.map((country) => {
                      const active = alertOrigins.includes(country);
                      return (
                        <button
                          key={country}
                          type="button"
                          onClick={() =>
                            toggleSelection(
                              alertOrigins,
                              setAlertOrigins,
                              country
                            )
                          }
                          className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                            active
                              ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#FFD700]"
                              : "border-[#C5A059]/30 bg-[#0A192F] text-[#F5EDD8]/75 hover:border-[#C5A059]/60"
                          }`}
                        >
                          {country}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="font-label mb-1.5 text-[10px] text-[#C5A059]">
                    Preferred Destinations (leave empty for any)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {DESTINATIONS.map((dest) => {
                      const active = alertDestinations.includes(dest);
                      return (
                        <button
                          key={dest}
                          type="button"
                          onClick={() =>
                            toggleSelection(
                              alertDestinations,
                              setAlertDestinations,
                              dest
                            )
                          }
                          className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                            active
                              ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#FFD700]"
                              : "border-[#C5A059]/30 bg-[#0A192F] text-[#F5EDD8]/75 hover:border-[#C5A059]/60"
                          }`}
                        >
                          {dest}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse items-stretch justify-between gap-3 pt-1 sm:flex-row sm:items-center">
            <p className="text-center text-[11px] text-[#F5EDD8]/60 sm:text-left">
              You can add or edit alert preferences anytime in your Account
              Portal.
            </p>
            <button
              id="create-account-prompt-submit"
              type="submit"
              disabled={isSubmitting}
              className="btn-gold-primary inline-flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-center text-xs sm:w-auto"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                  Creating Account...
                </>
              ) : (
                <>
                  <UserPlus className="h-3.5 w-3.5 shrink-0" />
                  Create Account &amp; Send Confirmation Email
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
