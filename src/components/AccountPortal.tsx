"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  BellOff,
  BellRing,
  Calendar,
  CheckCircle2,
  Download,
  History,
  Loader2,
  LogOut,
  Mail,
  MailCheck,
  MapPin,
  MessageCircle,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  UserCheck,
  UserPlus,
} from "lucide-react";
import type { OfferAlertPreferenceDTO, TrackedLeadDTO } from "@/lib/alerts";
import {
  CIF_PROCEDURES,
  DEFAULT_BOOKING_URL,
  DESTINATIONS,
  GMAIL_HELPER_TEXT,
  INCOTERMS,
  ORIGIN_COUNTRIES,
  TRANSACTION_ROLE_OPTIONS,
  getCifProcedureShortLabel,
} from "@/lib/constants";
import type {
  OfferNotificationHistoryItem,
  PublicUserAccount,
} from "@/lib/db";
import {
  getCountryFlag,
  parseUserLocation,
  resolveCountry,
} from "@/lib/countries";
import type { RefineryOption } from "./BuyerWizard";
import { CitySelect } from "./CitySelect";
import { CountrySelect } from "./CountrySelect";

interface AccountPortalProps {
  refineries: RefineryOption[];
  initialVerifiedFlag?: boolean;
  initialVerifyError?: string | null;
}

interface AccountMeResponse {
  authenticated: boolean;
  user: PublicUserAccount | null;
  alerts?: OfferAlertPreferenceDTO[];
  leads?: TrackedLeadDTO[];
  notifications?: OfferNotificationHistoryItem[];
}

export function AccountPortal({
  refineries,
  initialVerifiedFlag = false,
  initialVerifyError = null,
}: AccountPortalProps) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<PublicUserAccount | null>(null);
  const [alerts, setAlerts] = useState<OfferAlertPreferenceDTO[]>([]);
  const [leads, setLeads] = useState<TrackedLeadDTO[]>([]);
  const [notifications, setNotifications] = useState<
    OfferNotificationHistoryItem[]
  >([]);
  const [activeTab, setActiveTab] = useState<
    "alerts" | "requirements" | "history" | "profile"
  >("alerts");

  // Auth forms (when signed out)
  const [authMode, setAuthMode] = useState<"register" | "login">("register");
  const [authEmail, setAuthEmail] = useState("");
  const [authGmail, setAuthGmail] = useState("");
  const [authRole, setAuthRole] = useState("Buyer");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authCompany, setAuthCompany] = useState("");
  const [authLocation, setAuthLocation] = useState("");
  const [authCity, setAuthCity] = useState("");
  const [authWhatsapp, setAuthWhatsapp] = useState("");
  const [authNewsletterOptIn, setAuthNewsletterOptIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Status feedback banners
  const [bannerMessage, setBannerMessage] = useState<string | null>(
    initialVerifiedFlag
      ? "Your email address is confirmed! Automatic offer alerts are now active."
      : null
  );
  const [bannerError, setBannerError] = useState<string | null>(
    initialVerifyError === "expired"
      ? "That confirmation link expired. Sign in and request a fresh verification email below."
      : initialVerifyError === "invalid"
        ? "That confirmation link is invalid or has already been used."
        : null
  );
  const [resendingEmail, setResendingEmail] = useState(false);

  // New Offer Alert form state
  const [alertLabel, setAlertLabel] = useState("");
  const [alertIncoterms, setAlertIncoterms] = useState<string[]>([]);
  const [alertOrigins, setAlertOrigins] = useState<string[]>([]);
  const [alertDestinations, setAlertDestinations] = useState<string[]>([]);
  const [alertCifProcs, setAlertCifProcs] = useState<string[]>([]);
  const [alertRefineries, setAlertRefineries] = useState<string[]>([]);
  const [alertMinKg, setAlertMinKg] = useState("");
  const [alertMaxKg, setAlertMaxKg] = useState("");
  const [savingAlert, setSavingAlert] = useState(false);
  const [alertError, setAlertError] = useState<string | null>(null);

  // Profile editor state
  const [profileName, setProfileName] = useState("");
  const [profileGmail, setProfileGmail] = useState("");
  const [profileRole, setProfileRole] = useState("Buyer");
  const [profileCompany, setProfileCompany] = useState("");
  const [profileLocation, setProfileLocation] = useState("");
  const [profileCity, setProfileCity] = useState("");
  const [profileWhatsapp, setProfileWhatsapp] = useState("");
  const [profileNotifyUnmatched, setProfileNotifyUnmatched] = useState(true);
  const [profileNewsletterOptIn, setProfileNewsletterOptIn] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const loadAccount = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/account/me", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as AccountMeResponse;
      if (data.authenticated && data.user) {
        const parsedLoc = parseUserLocation(
          data.user.location,
          data.user.city
        );
        setUser(data.user);
        setAlerts(data.alerts ?? []);
        setLeads(data.leads ?? []);
        setNotifications(data.notifications ?? []);
        setProfileName(data.user.name);
        setProfileGmail(data.user.gmailAddress ?? "");
        setProfileRole(data.user.transactionRole || "Buyer");
        setProfileCompany(data.user.company ?? "");
        setProfileLocation(parsedLoc.country?.name ?? data.user.location);
        setProfileCity(parsedLoc.city);
        setProfileWhatsapp(data.user.whatsappNumber);
        setProfileNotifyUnmatched(data.user.notifyOnUnmatchedRequirements);
        setProfileNewsletterOptIn(Boolean(data.user.newsletterOptIn));
      } else {
        setUser(null);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAccount();
  }, [loadAccount]);

  const toggleMulti = (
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
    setAuthError(null);
    if (
      authGmail.trim() !== "" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authGmail.trim())
    ) {
      setAuthError("Please enter a valid Gmail address (or leave it blank).");
      return;
    }
    if (!resolveCountry(authLocation)) {
      setAuthError("Please select the country you are located in.");
      return;
    }
    if (authCity.trim().length < 2) {
      setAuthError("Please select or enter the city you are located in.");
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch("/api/account/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: authName.trim(),
          email: authEmail.trim(),
          gmailAddress: authGmail.trim() || null,
          transactionRole: authRole,
          company: authCompany.trim() || null,
          location: authLocation.trim(),
          city: authCity.trim(),
          whatsappNumber: authWhatsapp.trim(),
          password: authPassword,
          notifyOnUnmatchedRequirements: true,
          newsletterOptIn: authNewsletterOptIn,
        }),
      });
      const data = (await res.json()) as {
        user?: PublicUserAccount;
        verificationEmailSent?: boolean;
        error?: string;
        issues?: Array<{ message: string }>;
      };
      if (!res.ok) {
        setAuthError(
          data.issues?.[0]?.message ||
            data.error ||
            "Unable to create your account."
        );
        return;
      }
      setBannerError(null);
      setBannerMessage(
        data.verificationEmailSent
          ? `Account created! We sent a confirmation link to ${data.user?.email}. Please confirm your email to activate automatic alerts.`
          : "Account created! Please confirm your email address to activate automatic alerts."
      );
      setAuthPassword("");
      await loadAccount();
    } catch {
      setAuthError("Network error while creating your account.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await fetch("/api/account/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: authEmail.trim(),
          password: authPassword,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setAuthError(data.error || "Invalid email address or password.");
        return;
      }
      setAuthPassword("");
      await loadAccount();
    } catch {
      setAuthError("Network error while signing in.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/account/logout", { method: "POST" });
    setUser(null);
    setAlerts([]);
    setLeads([]);
    setNotifications([]);
    setBannerMessage("You have been signed out.");
  };

  const handleResendVerification = async () => {
    setResendingEmail(true);
    setBannerError(null);
    try {
      const res = await fetch("/api/account/resend-verification", {
        method: "POST",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        alreadyVerified?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setBannerError(
          data.error || "Unable to send confirmation email right now."
        );
        return;
      }
      if (data.alreadyVerified) {
        await loadAccount();
        setBannerMessage("Your email address is already confirmed.");
      } else {
        setBannerMessage(
          `A fresh confirmation email has been sent to ${user?.email}. Please check your inbox.`
        );
      }
    } catch {
      setBannerError("Network error while resending confirmation email.");
    } finally {
      setResendingEmail(false);
    }
  };

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertError(null);
    setSavingAlert(true);
    try {
      const res = await fetch("/api/account/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: alertLabel.trim(),
          incoterms: alertIncoterms,
          originCountries: alertOrigins,
          destinations: alertDestinations,
          cifProcedures: alertCifProcs,
          fcaRefineries: alertRefineries,
          minQuantityKg: alertMinKg.trim() ? Number(alertMinKg) : null,
          maxQuantityKg: alertMaxKg.trim() ? Number(alertMaxKg) : null,
          isActive: true,
        }),
      });
      const data = (await res.json()) as {
        alert?: OfferAlertPreferenceDTO;
        error?: string;
        issues?: Array<{ message: string }>;
      };
      if (!res.ok) {
        setAlertError(
          data.issues?.[0]?.message ||
            data.error ||
            "Unable to save offer alert."
        );
        return;
      }
      if (data.alert) {
        setAlerts((prev) => [data.alert as OfferAlertPreferenceDTO, ...prev]);
        setAlertLabel("");
        setAlertIncoterms([]);
        setAlertOrigins([]);
        setAlertDestinations([]);
        setAlertCifProcs([]);
        setAlertRefineries([]);
        setAlertMinKg("");
        setAlertMaxKg("");
        setBannerMessage(
          `Offer alert "${data.alert.label}" saved. You will be notified when matching offers are published.`
        );
      }
    } catch {
      setAlertError("Network error while saving offer alert.");
    } finally {
      setSavingAlert(false);
    }
  };

  const handleToggleAlert = async (alert: OfferAlertPreferenceDTO) => {
    const res = await fetch(`/api/account/alerts/${alert.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !alert.isActive }),
    });
    if (res.ok) {
      const data = (await res.json()) as { alert: OfferAlertPreferenceDTO };
      setAlerts((prev) =>
        prev.map((a) => (a.id === alert.id ? data.alert : a))
      );
    }
  };

  const handleDeleteAlert = async (alertId: string) => {
    const res = await fetch(`/api/account/alerts/${alertId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAlerts((prev) => prev.filter((a) => a.id !== alertId));
    }
  };

  const handleSaveProfile = async (
    overrideNotifyUnmatched?: boolean
  ) => {
    if (
      profileGmail.trim() !== "" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileGmail.trim())
    ) {
      setBannerError("Please enter a valid Gmail address (or leave it blank).");
      setActiveTab("profile");
      return;
    }
    if (!resolveCountry(profileLocation)) {
      setBannerError("Please select the country you are located in.");
      setActiveTab("profile");
      return;
    }
    if (profileCity.trim().length < 2) {
      setBannerError("Please select or enter the city you are located in.");
      setActiveTab("profile");
      return;
    }
    setSavingProfile(true);
    setBannerError(null);
    try {
      const nextNotify =
        typeof overrideNotifyUnmatched === "boolean"
          ? overrideNotifyUnmatched
          : profileNotifyUnmatched;
      const res = await fetch("/api/account/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profileName.trim(),
          gmailAddress: profileGmail.trim() || null,
          transactionRole: profileRole,
          company: profileCompany.trim() || null,
          location: profileLocation.trim(),
          city: profileCity.trim(),
          whatsappNumber: profileWhatsapp.trim(),
          notifyOnUnmatchedRequirements: nextNotify,
          newsletterOptIn: profileNewsletterOptIn,
        }),
      });
      const data = (await res.json()) as {
        user?: PublicUserAccount;
        error?: string;
        issues?: Array<{ message: string }>;
      };
      if (!res.ok) {
        setBannerError(
          data.issues?.[0]?.message || data.error || "Unable to update profile."
        );
        return;
      }
      if (data.user) {
        setUser(data.user);
        setProfileGmail(data.user.gmailAddress ?? "");
        setProfileRole(data.user.transactionRole || "Buyer");
        setProfileLocation(data.user.location);
        setProfileCity(data.user.city);
        setProfileNotifyUnmatched(data.user.notifyOnUnmatchedRequirements);
        setProfileNewsletterOptIn(Boolean(data.user.newsletterOptIn));
        setBannerMessage("Account preferences saved.");
      }
    } catch {
      setBannerError("Network error while saving profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  if (loading) {
    return (
      <div className="faber-panel flex min-h-[280px] items-center justify-center rounded-2xl p-10">
        <div className="flex items-center gap-3 text-sm text-[#E6C888]">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading your account...
        </div>
      </div>
    );
  }

  // ---------------- SIGNED-OUT VIEW (REGISTER / LOGIN) ----------------
  if (!user) {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        {bannerMessage && (
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-400/45 bg-emerald-950/35 px-4 py-3.5 text-sm text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
            <span>{bannerMessage}</span>
          </div>
        )}
        {bannerError && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/50 bg-amber-950/40 px-4 py-3.5 text-sm text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span>{bannerError}</span>
          </div>
        )}

        <div className="faber-panel rounded-2xl p-6 sm:p-9">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#C5A059]/25 pb-5">
            <div>
              <p className="font-label text-[10px] text-[#C5A059]">
                Gold Doré Offer Generator &middot; Buyer Account
              </p>
              <h1 className="font-heading mt-1 text-2xl font-bold text-[#F5EDD8] sm:text-3xl">
                {authMode === "register"
                  ? "Create Your Account"
                  : "Sign In to Your Account"}
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-[#F5EDD8]/75 sm:text-sm">
                {authMode === "register"
                  ? "Confirm your email address to get automatically notified whenever new offers match your unmatched requirements or chosen offer types."
                  : "Access your saved offer alert preferences, tracked requirements, and notification history."}
              </p>
            </div>
          </div>

          {/* Mode tabs */}
          <div className="mb-6 grid grid-cols-2 gap-2 rounded-lg border border-[#C5A059]/30 bg-[#081326] p-1">
            <button
              type="button"
              onClick={() => {
                setAuthMode("register");
                setAuthError(null);
              }}
              className={`rounded-md py-2.5 text-xs font-semibold transition-colors ${
                authMode === "register"
                  ? "bg-gradient-to-r from-[#C5A059] to-[#D4AF37] text-[#0A1628]"
                  : "text-[#F5EDD8]/75 hover:text-[#E6C888]"
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("login");
                setAuthError(null);
              }}
              className={`rounded-md py-2.5 text-xs font-semibold transition-colors ${
                authMode === "login"
                  ? "bg-gradient-to-r from-[#C5A059] to-[#D4AF37] text-[#0A1628]"
                  : "text-[#F5EDD8]/75 hover:text-[#E6C888]"
              }`}
            >
              Sign In
            </button>
          </div>

          {authError && (
            <div
              role="alert"
              className="mb-5 flex items-center gap-2 rounded-lg border border-amber-400/50 bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-200"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
              <span>{authError}</span>
            </div>
          )}

          {authMode === "register" ? (
            <form
              method="post"
              autoComplete="on"
              onSubmit={handleRegister}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="acc-reg-name"
                    className="mb-1 block text-xs font-medium text-[#E6C888]"
                  >
                    Full Name *
                  </label>
                  <input
                    id="acc-reg-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="e.g., Alexander Vance"
                    className="faber-input w-full px-3.5 py-2.5 text-base sm:text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="acc-reg-email"
                    className="mb-1 block text-xs font-medium text-[#E6C888]"
                  >
                    Corporate Email (Confirmation Required) *
                  </label>
                  <input
                    id="acc-reg-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="faber-input w-full px-3.5 py-2.5 text-base sm:text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="acc-reg-gmail"
                    className="mb-1 block text-xs font-medium text-[#E6C888]"
                  >
                    Gmail Address (Optional)
                  </label>
                  <input
                    id="acc-reg-gmail"
                    name="gmailAddress"
                    type="email"
                    value={authGmail}
                    onChange={(e) => setAuthGmail(e.target.value)}
                    placeholder="yourname@gmail.com"
                    className="faber-input w-full px-3.5 py-2.5 text-base sm:text-sm"
                  />
                  <p className="mt-1 text-[11px] leading-relaxed text-[#F5EDD8]/70">
                    {GMAIL_HELPER_TEXT}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="acc-reg-role"
                    className="mb-1 block text-xs font-medium text-[#E6C888]"
                  >
                    Your Role in the Transaction *
                  </label>
                  <select
                    id="acc-reg-role"
                    name="transactionRole"
                    value={authRole}
                    onChange={(e) => setAuthRole(e.target.value)}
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
                    htmlFor="acc-reg-location"
                    className="mb-1 block text-xs font-medium text-[#E6C888]"
                  >
                    Country of Location *
                  </label>
                  <CountrySelect
                    id="acc-reg-location"
                    required
                    value={authLocation}
                    onChange={(nextCountry) => {
                      if (nextCountry !== authLocation) setAuthCity("");
                      setAuthLocation(nextCountry);
                    }}
                    placeholder="Select your country..."
                  />
                </div>
                <div>
                  <label
                    htmlFor="acc-reg-city"
                    className="mb-1 block text-xs font-medium text-[#E6C888]"
                  >
                    City *
                  </label>
                  <CitySelect
                    id="acc-reg-city"
                    country={authLocation}
                    required
                    value={authCity}
                    onChange={setAuthCity}
                  />
                </div>
                <div>
                  <label
                    htmlFor="acc-reg-whatsapp"
                    className="mb-1 block text-xs font-medium text-[#E6C888]"
                  >
                    WhatsApp Number *
                  </label>
                  <input
                    id="acc-reg-whatsapp"
                    name="tel"
                    type="tel"
                    required
                    autoComplete="tel"
                    value={authWhatsapp}
                    onChange={(e) => setAuthWhatsapp(e.target.value)}
                    placeholder="+971 50 123 4567"
                    className="faber-input w-full px-3.5 py-2.5 text-base sm:text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="acc-reg-company"
                    className="mb-1 block text-xs font-medium text-[#E6C888]"
                  >
                    Company / Entity (Optional)
                  </label>
                  <input
                    id="acc-reg-company"
                    name="organization"
                    type="text"
                    autoComplete="organization"
                    value={authCompany}
                    onChange={(e) => setAuthCompany(e.target.value)}
                    placeholder="Optional entity name"
                    className="faber-input w-full px-3.5 py-2.5 text-base sm:text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="acc-reg-password"
                    className="mb-1 block text-xs font-medium text-[#E6C888]"
                  >
                    Password (8+ characters) *
                  </label>
                  <input
                    id="acc-reg-password"
                    name="new-password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Create a secure password"
                    className="faber-input w-full px-3.5 py-2.5 text-base sm:text-sm"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#C5A059]/25 bg-[#081326] px-4 py-3 text-xs text-[#F5EDD8]/90">
                <input
                  id="acc-reg-newsletter"
                  type="checkbox"
                  checked={authNewsletterOptIn}
                  onChange={(e) => setAuthNewsletterOptIn(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#D4AF37]"
                />
                <span>
                  Opt in to receive our newsletter concerning new Gold Doré
                  procedures and strategic partnerships.
                </span>
              </label>

              <button
                type="submit"
                disabled={authBusy}
                className="btn-gold-primary mt-2 flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3.5 text-xs sm:text-sm"
              >
                {authBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    Create Account &amp; Send Confirmation Email
                  </>
                )}
              </button>
            </form>
          ) : (
            <form
              method="post"
              autoComplete="on"
              onSubmit={handleLogin}
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="acc-login-email"
                  className="mb-1 block text-xs font-medium text-[#E6C888]"
                >
                  Email Address *
                </label>
                <input
                  id="acc-login-email"
                  name="username"
                  type="email"
                  required
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  onInput={(e) =>
                    setAuthEmail((e.target as HTMLInputElement).value)
                  }
                  placeholder="name@company.com"
                  className="faber-input w-full px-3.5 py-2.5 text-base sm:text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="acc-login-password"
                  className="mb-1 block text-xs font-medium text-[#E6C888]"
                >
                  Password *
                </label>
                <input
                  id="acc-login-password"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="go"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  onInput={(e) =>
                    setAuthPassword((e.target as HTMLInputElement).value)
                  }
                  placeholder="Enter your password"
                  className="faber-input w-full px-3.5 py-2.5 text-base sm:text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={authBusy}
                className="btn-gold-primary flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3.5 text-xs sm:text-sm"
              >
                {authBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  "Sign In"
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // ---------------- SIGNED-IN ACCOUNT PORTAL ----------------
  const unmatchedCount = leads.filter((l) => l.isUnmatched).length;
  const activeAlertsCount = alerts.filter((a) => a.isActive).length;

  return (
    <div className="space-y-6">
      {/* Status Banners */}
      {bannerMessage && (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-400/45 bg-emerald-950/35 px-4 py-3.5 text-sm text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
          <span>{bannerMessage}</span>
        </div>
      )}
      {bannerError && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/50 bg-amber-950/40 px-4 py-3.5 text-sm text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <span>{bannerError}</span>
        </div>
      )}

      {/* Email Verification Pending Warning */}
      {!user.emailVerified && (
        <div
          id="email-verification-pending-banner"
          className="rounded-xl border border-amber-400/55 bg-amber-950/35 p-5"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              <div>
                <p className="font-label text-[10px] text-amber-300">
                  Action Required &middot; Confirm Your Email Address
                </p>
                <p className="mt-1 text-sm font-medium text-[#F5EDD8]">
                  Automatic offer notifications are paused until{" "}
                  <span className="text-[#E6C888]">{user.email}</span> is
                  confirmed.
                </p>
                <p className="mt-0.5 text-xs text-[#F5EDD8]/75">
                  Check your inbox (and spam folder) for our confirmation link,
                  or send a new link now.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={resendingEmail}
              className="btn-gold-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs"
            >
              {resendingEmail ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <RefreshCw className="h-3.5 w-3.5" />
                  Resend Confirmation Email
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Legacy Account Location Update Prompt */}
      {(() => {
        const parsedLoc = parseUserLocation(user.location, user.city);
        if (!parsedLoc.needsLocationUpdate || activeTab === "profile") {
          return null;
        }
        return (
          <div className="rounded-xl border border-[#C5A059]/45 bg-[#0A192F]/90 p-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                <div>
                  <p className="font-label text-[10px] text-[#C5A059]">
                    Profile Update Recommended
                  </p>
                  <p className="mt-0.5 text-xs text-[#F5EDD8]/85">
                    Please confirm your{" "}
                    <strong className="text-[#E6C888]">
                      Country &amp; City
                    </strong>{" "}
                    in Profile &amp; Details so your account uses the updated
                    country and city directory.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("profile")}
                className="btn-gold-outline shrink-0 rounded-lg px-3.5 py-2 text-[11px]"
              >
                Confirm Country &amp; City
              </button>
            </div>
          </div>
        );
      })()}

      {/* Account Header Summary */}
      <div className="faber-panel rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-label text-[10px] text-[#C5A059]">
                Buyer Account Portal
              </p>
              {user.emailVerified ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                  <MailCheck className="h-3 w-3" />
                  Email Confirmed &middot; Alerts Active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300">
                  <AlertTriangle className="h-3 w-3" />
                  Pending Email Confirmation
                </span>
              )}
            </div>
            <h1 className="font-heading mt-1.5 text-2xl font-bold text-[#F5EDD8] sm:text-3xl">
              {user.name}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#F5EDD8]/75">
              <span>{user.email}</span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#C5A059]" />
                {(() => {
                  const parsedLoc = parseUserLocation(user.location, user.city);
                  return parsedLoc.country ? (
                    <>
                      <span aria-hidden="true">
                        {getCountryFlag(parsedLoc.country.code)}
                      </span>
                      <span>{parsedLoc.formatted}</span>
                    </>
                  ) : (
                    user.location
                  );
                })()}
              </span>
              <span className="inline-flex items-center gap-1">
                <MessageCircle className="h-3.5 w-3.5 text-[#C5A059]" />
                {user.whatsappNumber}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/#requirement-wizard"
              className="btn-gold-outline inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-xs"
            >
              Submit New Requirement
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5A059]/30 bg-[#081326] px-3.5 py-2.5 text-xs text-[#F5EDD8]/75 transition-colors hover:border-[#D4AF37] hover:text-[#E6C888]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-t border-[#C5A059]/20 pt-5">
          {[
            {
              id: "alerts" as const,
              label: `Offer Alert Preferences (${activeAlertsCount})`,
              icon: BellRing,
            },
            {
              id: "requirements" as const,
              label: `Tracked Requirements (${unmatchedCount} unmatched)`,
              icon: Bell,
            },
            {
              id: "history" as const,
              label: `Alerts Received (${notifications.length})`,
              icon: History,
            },
            {
              id: "profile" as const,
              label: "Profile & Details",
              icon: UserCheck,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-[#D4AF37] bg-[#C5A059]/20 text-[#FFD700]"
                    : "border-[#C5A059]/25 bg-[#081326]/80 text-[#F5EDD8]/75 hover:border-[#C5A059]/55 hover:text-[#E6C888]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: OFFER ALERT PREFERENCES */}
      {activeTab === "alerts" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* Left: Create New Offer Alert */}
          <div className="faber-panel rounded-2xl p-6 lg:col-span-3">
            <p className="font-label text-[10px] text-[#C5A059]">
              Custom Supply Alerts
            </p>
            <h2 className="font-heading mt-1 text-xl font-bold text-[#F5EDD8]">
              Choose Offer Types to Be Notified For
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#F5EDD8]/75">
              Select the incoterms, African origins, destinations, procedures,
              or volume ranges you want to monitor. Leave any category
              unselected to match all options in that category.
            </p>

            {alertError && (
              <div
                role="alert"
                className="mt-4 flex items-center gap-2 rounded-lg border border-amber-400/50 bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-200"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
                <span>{alertError}</span>
              </div>
            )}

            <form onSubmit={handleCreateAlert} className="mt-5 space-y-5">
              <div>
                <label
                  htmlFor="alert-label-input"
                  className="mb-1 block text-xs font-medium text-[#E6C888]"
                >
                  Alert Name (Optional)
                </label>
                <input
                  id="alert-label-input"
                  type="text"
                  maxLength={120}
                  value={alertLabel}
                  onChange={(e) => setAlertLabel(e.target.value)}
                  placeholder="e.g., Ghana & Uganda CIF Dubai — SBLC"
                  className="faber-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              {/* Incoterms */}
              <div>
                <p className="font-label mb-2 text-[10px] text-[#C5A059]">
                  Incoterms
                </p>
                <div className="flex flex-wrap gap-2">
                  {INCOTERMS.map((t) => {
                    const active = alertIncoterms.includes(t.code);
                    return (
                      <button
                        key={t.code}
                        type="button"
                        onClick={() =>
                          toggleMulti(alertIncoterms, setAlertIncoterms, t.code)
                        }
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#FFD700]"
                            : "border-[#C5A059]/30 bg-[#081326] text-[#F5EDD8]/80 hover:border-[#C5A059]/60"
                        }`}
                      >
                        {t.code} &mdash; {t.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Origins */}
              <div>
                <p className="font-label mb-2 text-[10px] text-[#C5A059]">
                  African Origin Markets
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {ORIGIN_COUNTRIES.map((country) => {
                    const active = alertOrigins.includes(country);
                    return (
                      <button
                        key={country}
                        type="button"
                        onClick={() =>
                          toggleMulti(alertOrigins, setAlertOrigins, country)
                        }
                        className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
                          active
                            ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#FFD700]"
                            : "border-[#C5A059]/30 bg-[#081326] text-[#F5EDD8]/80 hover:border-[#C5A059]/60"
                        }`}
                      >
                        {country}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Destinations */}
              <div>
                <p className="font-label mb-2 text-[10px] text-[#C5A059]">
                  Destination Markets
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {DESTINATIONS.map((dest) => {
                    const active = alertDestinations.includes(dest);
                    return (
                      <button
                        key={dest}
                        type="button"
                        onClick={() =>
                          toggleMulti(
                            alertDestinations,
                            setAlertDestinations,
                            dest
                          )
                        }
                        className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
                          active
                            ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#FFD700]"
                            : "border-[#C5A059]/30 bg-[#081326] text-[#F5EDD8]/80 hover:border-[#C5A059]/60"
                        }`}
                      >
                        {dest}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* CIF Procedures */}
              {(alertIncoterms.length === 0 ||
                alertIncoterms.includes("CIF")) && (
                <div>
                  <p className="font-label mb-2 text-[10px] text-[#C5A059]">
                    CIF Financial Procedures (Optional)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {CIF_PROCEDURES.map((proc) => {
                      const active = alertCifProcs.includes(proc.code);
                      return (
                        <button
                          key={proc.code}
                          type="button"
                          onClick={() =>
                            toggleMulti(
                              alertCifProcs,
                              setAlertCifProcs,
                              proc.code
                            )
                          }
                          className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
                            active
                              ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#FFD700]"
                              : "border-[#C5A059]/30 bg-[#081326] text-[#F5EDD8]/80 hover:border-[#C5A059]/60"
                          }`}
                        >
                          {proc.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* FCA Refineries */}
              {(alertIncoterms.length === 0 ||
                alertIncoterms.includes("FCA")) &&
                refineries.length > 0 && (
                  <div>
                    <p className="font-label mb-2 text-[10px] text-[#C5A059]">
                      FCA Refineries (Optional)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {refineries.map((ref) => {
                        const active = alertRefineries.includes(ref.name);
                        return (
                          <button
                            key={ref.id}
                            type="button"
                            onClick={() =>
                              toggleMulti(
                                alertRefineries,
                                setAlertRefineries,
                                ref.name
                              )
                            }
                            className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
                              active
                                ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#FFD700]"
                                : "border-[#C5A059]/30 bg-[#081326] text-[#F5EDD8]/80 hover:border-[#C5A059]/60"
                            }`}
                          >
                            {ref.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

              {/* Quantity range */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="alert-min-kg"
                    className="mb-1 block text-xs font-medium text-[#E6C888]"
                  >
                    Min Quantity (kg, Optional)
                  </label>
                  <input
                    id="alert-min-kg"
                    type="number"
                    min="1"
                    max="100000"
                    step="any"
                    value={alertMinKg}
                    onChange={(e) => setAlertMinKg(e.target.value)}
                    placeholder="e.g., 25"
                    className="faber-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="alert-max-kg"
                    className="mb-1 block text-xs font-medium text-[#E6C888]"
                  >
                    Max Quantity (kg, Optional)
                  </label>
                  <input
                    id="alert-max-kg"
                    type="number"
                    min="1"
                    max="100000"
                    step="any"
                    value={alertMaxKg}
                    onChange={(e) => setAlertMaxKg(e.target.value)}
                    placeholder="e.g., 500"
                    className="faber-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingAlert}
                className="btn-gold-primary inline-flex items-center gap-2 rounded-lg px-5 py-3 text-xs"
              >
                {savingAlert ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving Alert...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    Add Offer Alert Preference
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Right: Active Saved Alerts */}
          <div className="faber-panel rounded-2xl p-6 lg:col-span-2">
            <p className="font-label text-[10px] text-[#C5A059]">
              Your Active Monitors
            </p>
            <h2 className="font-heading mt-1 text-xl font-bold text-[#F5EDD8]">
              Saved Offer Alerts ({alerts.length})
            </h2>

            {alerts.length === 0 ? (
              <div className="mt-5 rounded-xl border border-[#C5A059]/25 bg-[#081326]/80 p-5 text-xs leading-relaxed text-[#F5EDD8]/70">
                No custom offer alerts yet. Use the form on the left to choose
                specific incoterms, origins, destinations, or quantities you
                want email alerts for.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`rounded-xl border p-4 ${
                      alert.isActive
                        ? "border-[#D4AF37]/45 bg-[#081326]/90"
                        : "border-[#C5A059]/20 bg-[#081326]/45 opacity-70"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-sm text-[#F5EDD8]">
                          {alert.label}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#C5A059]">
                          {alert.isActive ? "Active alert" : "Paused"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleAlert(alert)}
                          title={alert.isActive ? "Pause alert" : "Resume alert"}
                          className="rounded-md border border-[#C5A059]/30 p-1.5 text-[#E6C888] hover:border-[#D4AF37]"
                        >
                          {alert.isActive ? (
                            <Bell className="h-3.5 w-3.5" />
                          ) : (
                            <BellOff className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAlert(alert.id)}
                          title="Delete alert"
                          className="rounded-md border border-red-400/30 p-1.5 text-red-300 hover:border-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <dl className="mt-3 space-y-1 text-[11px] text-[#F5EDD8]/75">
                      <div>
                        <span className="text-[#C5A059]">Incoterms:</span>{" "}
                        {alert.incoterms.length > 0
                          ? alert.incoterms.join(", ")
                          : "Any"}
                      </div>
                      <div>
                        <span className="text-[#C5A059]">Origins:</span>{" "}
                        {alert.originCountries.length > 0
                          ? alert.originCountries.join(", ")
                          : "Any African Origin"}
                      </div>
                      <div>
                        <span className="text-[#C5A059]">Destinations:</span>{" "}
                        {alert.destinations.length > 0
                          ? alert.destinations.join(", ")
                          : "Any"}
                      </div>
                      {alert.cifProcedures.length > 0 && (
                        <div>
                          <span className="text-[#C5A059]">CIF Procedures:</span>{" "}
                          {alert.cifProcedures
                            .map(getCifProcedureShortLabel)
                            .join(", ")}
                        </div>
                      )}
                      {alert.fcaRefineries.length > 0 && (
                        <div>
                          <span className="text-[#C5A059]">FCA Refineries:</span>{" "}
                          {alert.fcaRefineries.join(", ")}
                        </div>
                      )}
                      {(alert.minQuantityKg || alert.maxQuantityKg) && (
                        <div>
                          <span className="text-[#C5A059]">Quantity:</span>{" "}
                          {alert.minQuantityKg
                            ? `${alert.minQuantityKg} kg`
                            : "Any"}{" "}
                          &ndash;{" "}
                          {alert.maxQuantityKg
                            ? `${alert.maxQuantityKg} kg`
                            : "Any"}
                        </div>
                      )}
                    </dl>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: TRACKED REQUIREMENTS */}
      {activeTab === "requirements" && (
        <div className="faber-panel rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#C5A059]/20 pb-5 sm:flex-row sm:items-center">
            <div>
              <p className="font-label text-[10px] text-[#C5A059]">
                Automatic Unmatched Requirement Tracking
              </p>
              <h2 className="font-heading mt-1 text-xl font-bold text-[#F5EDD8]">
                Your Submitted Requirements ({leads.length})
              </h2>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#C5A059]/30 bg-[#081326] px-4 py-2.5 text-xs text-[#F5EDD8]">
              <input
                type="checkbox"
                checked={profileNotifyUnmatched}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setProfileNotifyUnmatched(checked);
                  void handleSaveProfile(checked);
                }}
                className="h-4 w-4 accent-[#D4AF37]"
              />
              <span>Notify me when new offers match my unmatched requests</span>
            </label>
          </div>

          {leads.length === 0 ? (
            <div className="mt-6 rounded-xl border border-[#C5A059]/25 bg-[#081326]/80 p-6 text-center">
              <p className="text-sm text-[#F5EDD8]/80">
                No requirements linked to your account yet.
              </p>
              <Link
                href="/#requirement-wizard"
                className="btn-gold-primary mt-4 inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-xs"
              >
                Submit a Gold Doré Requirement
              </Link>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {leads.map((lead) => (
                <div
                  key={lead.id}
                  className="rounded-xl border border-[#C5A059]/30 bg-[#081326]/85 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-[#C5A059]/45 bg-[#0A192F] px-2 py-0.5 font-label text-[10px] text-[#E6C888]">
                        {lead.incoterm}
                      </span>
                      <span className="font-semibold text-sm text-[#F5EDD8]">
                        {lead.originCountry}
                        {lead.destination && lead.destination !== "N/A"
                          ? ` → ${
                              lead.destination === "Other" &&
                              lead.customDestination
                                ? `Other (${lead.customDestination})`
                                : lead.destination
                            }`
                          : " (Origin / Local)"}
                      </span>
                    </div>
                    {lead.isUnmatched ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/45 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                        <BellRing className="h-3 w-3" />
                        Unmatched ({lead.bestMatchScore}%) &middot; Watching for
                        New Offers
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/45 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Matched ({lead.bestMatchScore}%)
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#F5EDD8]/70">
                    {lead.quantityKg && (
                      <span>
                        Quantity: {lead.quantityKg.toLocaleString("en-US")} kg
                      </span>
                    )}
                    {lead.fcaRefinery && (
                      <span>Refinery: {lead.fcaRefinery}</span>
                    )}
                    {lead.cifProcedure && (
                      <span>
                        Procedure: {getCifProcedureShortLabel(lead.cifProcedure)}
                      </span>
                    )}
                    <span>
                      Submitted: {new Date(lead.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: NOTIFICATION HISTORY */}
      {activeTab === "history" && (
        <div className="faber-panel rounded-2xl p-6 sm:p-8">
          <p className="font-label text-[10px] text-[#C5A059]">
            Matching Offer Alerts Sent
          </p>
          <h2 className="font-heading mt-1 text-xl font-bold text-[#F5EDD8]">
            Notification History ({notifications.length})
          </h2>

          {notifications.length === 0 ? (
            <div className="mt-5 rounded-xl border border-[#C5A059]/25 bg-[#081326]/80 p-6 text-xs leading-relaxed text-[#F5EDD8]/75">
              You have not received any offer alerts yet. As soon as new
              published offers match your unmatched requirements or saved alert
              preferences, they will appear here and be sent to{" "}
              <span className="text-[#E6C888]">{user.email}</span>.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {notifications.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[#D4AF37]/35 bg-[#081326]/85 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-label text-[10px] text-[#C5A059]">
                        {item.offerReferenceCode || "Published Offer"} &middot;{" "}
                        {new Date(item.createdAt).toLocaleString()}
                      </p>
                      <h3 className="font-heading mt-0.5 text-lg font-semibold text-[#F5EDD8]">
                        {item.offerOriginCountry || "Gold Doré"} (
                        {item.offerIncoterms.join(" / ") || "Offer"})
                      </h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={`/api/offers/${item.offerId}/pdf`}
                        className="btn-gold-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download Offer PDF
                      </a>
                      <a
                        href={DEFAULT_BOOKING_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-gold-outline inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs"
                      >
                        <Calendar className="h-3.5 w-3.5" />
                        Book Call
                      </a>
                    </div>
                  </div>
                  {item.matchedDetails.length > 0 && (
                    <ul className="mt-3 space-y-1 border-t border-[#C5A059]/20 pt-2.5 text-xs text-[#F5EDD8]/80">
                      {item.matchedDetails.map((detail, idx) => (
                        <li key={idx}>&bull; {detail}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: PROFILE SETTINGS */}
      {activeTab === "profile" && (
        <div className="faber-panel rounded-2xl p-6 sm:p-8">
          <p className="font-label text-[10px] text-[#C5A059]">
            Contact &amp; Location Details
          </p>
          <h2 className="font-heading mt-1 text-xl font-bold text-[#F5EDD8]">
            Account Profile
          </h2>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSaveProfile();
            }}
            className="mt-5 max-w-2xl space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="prof-name"
                  className="mb-1 block text-xs font-medium text-[#E6C888]"
                >
                  Full Name *
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="faber-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="prof-email"
                  className="mb-1 block text-xs font-medium text-[#E6C888]"
                >
                  Corporate Email Address
                </label>
                <input
                  id="prof-email"
                  type="email"
                  disabled
                  value={user.email}
                  className="faber-input w-full cursor-not-allowed px-3.5 py-2.5 text-sm opacity-70"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="prof-gmail"
                  className="mb-1 block text-xs font-medium text-[#E6C888]"
                >
                  Gmail Address (Optional)
                </label>
                <input
                  id="prof-gmail"
                  type="email"
                  value={profileGmail}
                  onChange={(e) => setProfileGmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  className="faber-input w-full px-3.5 py-2.5 text-sm"
                />
                <p className="mt-1 text-[11px] leading-relaxed text-[#F5EDD8]/70">
                  {GMAIL_HELPER_TEXT}
                </p>
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="prof-role"
                  className="mb-1 block text-xs font-medium text-[#E6C888]"
                >
                  Your Role in the Transaction *
                </label>
                <select
                  id="prof-role"
                  value={profileRole}
                  onChange={(e) => setProfileRole(e.target.value)}
                  className="faber-input w-full px-3.5 py-2.5 text-sm"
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
                  htmlFor="prof-location"
                  className="mb-1 block text-xs font-medium text-[#E6C888]"
                >
                  Country of Location *
                </label>
                <CountrySelect
                  id="prof-location"
                  required
                  value={profileLocation}
                  onChange={(nextCountry) => {
                    if (nextCountry !== profileLocation) setProfileCity("");
                    setProfileLocation(nextCountry);
                  }}
                  placeholder="Select your country..."
                />
                {user.location &&
                  user.location !== profileLocation && (
                    <p className="mt-1 text-[11px] text-[#E6C888]/70">
                      Previously saved as &ldquo;{user.location}&rdquo; &mdash; click Save to update to country &amp; city selection.
                    </p>
                  )}
              </div>
              <div>
                <label
                  htmlFor="prof-city"
                  className="mb-1 block text-xs font-medium text-[#E6C888]"
                >
                  City *
                </label>
                <CitySelect
                  id="prof-city"
                  country={profileLocation}
                  required
                  value={profileCity}
                  onChange={setProfileCity}
                />
              </div>
              <div>
                <label
                  htmlFor="prof-whatsapp"
                  className="mb-1 block text-xs font-medium text-[#E6C888]"
                >
                  WhatsApp Number *
                </label>
                <input
                  id="prof-whatsapp"
                  type="tel"
                  required
                  value={profileWhatsapp}
                  onChange={(e) => setProfileWhatsapp(e.target.value)}
                  className="faber-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="prof-company"
                  className="mb-1 block text-xs font-medium text-[#E6C888]"
                >
                  Company / Entity (Optional)
                </label>
                <input
                  id="prof-company"
                  type="text"
                  value={profileCompany}
                  onChange={(e) => setProfileCompany(e.target.value)}
                  className="faber-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#C5A059]/25 bg-[#081326] px-4 py-3 text-xs text-[#F5EDD8]">
              <input
                type="checkbox"
                checked={profileNotifyUnmatched}
                onChange={(e) => setProfileNotifyUnmatched(e.target.checked)}
                className="h-4 w-4 accent-[#D4AF37]"
              />
              <span>
                Automatically email me whenever new published offers match my
                unmatched requirements.
              </span>
            </label>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#C5A059]/25 bg-[#081326] px-4 py-3 text-xs text-[#F5EDD8]">
              <input
                id="prof-newsletter"
                type="checkbox"
                checked={profileNewsletterOptIn}
                onChange={(e) => setProfileNewsletterOptIn(e.target.checked)}
                className="h-4 w-4 accent-[#D4AF37]"
              />
              <span>
                Receive our newsletter concerning new Gold Doré procedures and
                strategic partnerships.
              </span>
            </label>

            <button
              type="submit"
              disabled={savingProfile}
              className="btn-gold-primary inline-flex items-center gap-2 rounded-lg px-5 py-3 text-xs"
            >
              {savingProfile ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  Save Profile Changes
                </>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
