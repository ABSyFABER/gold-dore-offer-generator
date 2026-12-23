"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  Download,
  Globe,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  RefreshCw,
  Search,
  Users,
  X,
} from "lucide-react";
import {
  buildNewsletterContactPayload,
  NEWSLETTER_CONTACT_NOTE,
} from "@/lib/contactsSync";
import { getCountryFlag } from "@/lib/countries";
import type { AdminUserAccountRecord } from "@/lib/db";
import {
  analyzeUserLocations,
  resolveUserGeography,
  type AnalyticsRegionLabel,
} from "@/lib/userAnalytics";

interface AdminUserLocationAnalyticsProps {
  users: AdminUserAccountRecord[];
  onRefreshUsers?: () => Promise<void>;
}

const REGION_COLORS: Record<
  AnalyticsRegionLabel,
  { bar: string; dot: string; badge: string }
> = {
  "Middle East": {
    bar: "bg-[#D4AF37]",
    dot: "bg-[#D4AF37]",
    badge: "border-[#D4AF37]/45 bg-[#D4AF37]/15 text-[#F5DE93]",
  },
  Africa: {
    bar: "bg-emerald-400",
    dot: "bg-emerald-400",
    badge: "border-emerald-400/40 bg-emerald-500/15 text-emerald-200",
  },
  Europe: {
    bar: "bg-sky-400",
    dot: "bg-sky-400",
    badge: "border-sky-400/40 bg-sky-500/15 text-sky-200",
  },
  "Asia-Pacific": {
    bar: "bg-amber-400",
    dot: "bg-amber-400",
    badge: "border-amber-400/40 bg-amber-500/15 text-amber-200",
  },
  "North America": {
    bar: "bg-indigo-400",
    dot: "bg-indigo-400",
    badge: "border-indigo-400/40 bg-indigo-500/15 text-indigo-200",
  },
  "Latin America & Caribbean": {
    bar: "bg-rose-400",
    dot: "bg-rose-400",
    badge: "border-rose-400/40 bg-rose-500/15 text-rose-200",
  },
  "Other / Unclassified": {
    bar: "bg-slate-400",
    dot: "bg-slate-400",
    badge: "border-slate-400/35 bg-slate-500/15 text-slate-300",
  },
};

function escapeCsvCell(val: unknown): string {
  return `"${String(val ?? "").replace(/"/g, '""')}"`;
}

function downloadCsv(filename: string, headers: string[], rows: unknown[][]) {
  const csv = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminUserLocationAnalytics({
  users,
  onRefreshUsers,
}: AdminUserLocationAnalyticsProps) {
  const [selectedRegion, setSelectedRegion] =
    useState<AnalyticsRegionLabel | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [countrySort, setCountrySort] = useState<"count" | "name">("count");
  const [userQuery, setUserQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "VERIFIED" | "PENDING" | "NEWSLETTER"
  >("ALL");
  const [syncingContacts, setSyncingContacts] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<{
    kind: "success" | "warn" | "error";
    message: string;
  } | null>(null);

  const analysis = useMemo(() => analyzeUserLocations(users), [users]);

  const enrichedUsers = useMemo(
    () =>
      users.map((u) => ({
        ...u,
        geo: resolveUserGeography(u.location, u.city),
      })),
    [users]
  );

  const visibleCountries = useMemo(() => {
    const list = selectedRegion
      ? analysis.byCountry.filter((c) => c.region === selectedRegion)
      : analysis.byCountry;

    if (countrySort === "name") {
      return [...list].sort((a, b) => {
        if (a.isUnclassified !== b.isUnclassified) {
          return a.isUnclassified ? 1 : -1;
        }
        return a.country.localeCompare(b.country);
      });
    }
    return list;
  }, [analysis.byCountry, selectedRegion, countrySort]);

  const maxCountryCount = useMemo(
    () => Math.max(1, ...visibleCountries.map((c) => c.count)),
    [visibleCountries]
  );

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return enrichedUsers.filter((u) => {
      if (selectedRegion && u.geo.region !== selectedRegion) return false;
      if (selectedCountry && u.geo.country !== selectedCountry) return false;
      if (
        selectedCity &&
        u.geo.city.trim().toLowerCase() !== selectedCity.trim().toLowerCase()
      ) {
        return false;
      }
      if (statusFilter === "VERIFIED" && !u.emailVerified) return false;
      if (statusFilter === "PENDING" && u.emailVerified) return false;
      if (statusFilter === "NEWSLETTER" && !u.newsletterOptIn) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.gmailAddress ?? "").toLowerCase().includes(q) ||
        (u.transactionRole ?? "").toLowerCase().includes(q) ||
        (u.company ?? "").toLowerCase().includes(q) ||
        u.location.toLowerCase().includes(q) ||
        u.geo.country.toLowerCase().includes(q) ||
        u.geo.city.toLowerCase().includes(q) ||
        u.geo.region.toLowerCase().includes(q) ||
        u.whatsappNumber.toLowerCase().includes(q)
      );
    });
  }, [
    enrichedUsers,
    selectedRegion,
    selectedCountry,
    selectedCity,
    statusFilter,
    userQuery,
  ]);

  const handleToggleRegion = (region: AnalyticsRegionLabel) => {
    if (selectedRegion === region) {
      setSelectedRegion(null);
    } else {
      setSelectedRegion(region);
      setSelectedCountry(null);
      setSelectedCity(null);
    }
  };

  const handleToggleCountry = (country: string) => {
    setSelectedCity(null);
    setSelectedCountry((prev) => (prev === country ? null : country));
  };

  const handleSelectCity = (country: string, city: string) => {
    if (selectedCountry === country && selectedCity === city) {
      setSelectedCity(null);
    } else {
      setSelectedCountry(country);
      setSelectedCity(city);
    }
  };

  const clearGeoFilters = () => {
    setSelectedRegion(null);
    setSelectedCountry(null);
    setSelectedCity(null);
  };

  const handleSyncNewsletterContacts = async () => {
    setSyncingContacts(true);
    setSyncFeedback(null);
    try {
      const res = await fetch("/api/admin/contacts-sync", { method: "POST" });
      const data = (await res.json()) as {
        totalNewsletterUsers?: number;
        status?: "synced" | "skipped" | "failed";
        syncedCount?: number;
        failedCount?: number;
        reason?: string;
        error?: string;
      };
      if (!res.ok) {
        setSyncFeedback({
          kind: "error",
          message: data.error || "Unable to sync newsletter contacts.",
        });
        return;
      }
      if (data.status === "skipped") {
        setSyncFeedback({
          kind: "warn",
          message:
            data.reason ||
            "Google Contacts webhook is not configured yet. Deploy the Apps Script web app and set GOOGLE_CONTACTS_WEBHOOK_URL, or use Google Contacts CSV export.",
        });
      } else if (data.status === "failed") {
        setSyncFeedback({
          kind: "error",
          message: data.error || "Sync failed while contacting Google Apps Script.",
        });
      } else {
        setSyncFeedback({
          kind: "success",
          message:
            (data.totalNewsletterUsers ?? 0) === 0
              ? "No newsletter opt-in users to sync yet."
              : `Synced ${data.syncedCount ?? 0} of ${data.totalNewsletterUsers ?? 0} newsletter subscriber(s) to the Contacts Cleanup sheet & Google Contacts${
                  (data.failedCount ?? 0) > 0
                    ? ` (${data.failedCount} failed)`
                    : ""
                }.`,
        });
      }
      if (onRefreshUsers) {
        await onRefreshUsers();
      }
    } catch {
      setSyncFeedback({
        kind: "error",
        message: "Network error while syncing newsletter contacts.",
      });
    } finally {
      setSyncingContacts(false);
    }
  };

  const exportCountryAnalysisCsv = () => {
    const today = new Date().toISOString().slice(0, 10);
    downloadCsv(
      `FABER-User-Locations-Analysis-${today}.csv`,
      [
        "Country",
        "ISO Code",
        "Region",
        "Users",
        "Share (%)",
        "Top Cities",
        "Verified Users",
        "Newsletter Opt-In",
        "Users with Active Alerts",
        "Linked Leads",
        "Latest Signup",
      ],
      analysis.byCountry.map((c) => [
        c.country,
        c.code ?? "",
        c.region,
        c.count,
        c.sharePct,
        c.topCities.map((tc) => `${tc.city} (${tc.count})`).join("; "),
        c.verifiedCount,
        c.newsletterCount,
        c.activeAlertUsers,
        c.totalLeads,
        c.latestSignupAt,
      ])
    );
  };

  const exportUsersCsv = () => {
    const today = new Date().toISOString().slice(0, 10);
    downloadCsv(
      `FABER-User-Accounts-${today}.csv`,
      [
        "Name",
        "Role",
        "Corporate Email",
        "Gmail Address",
        "Company",
        "Country",
        "City",
        "Region",
        "Stored Location",
        "WhatsApp",
        "Email Verified",
        "Newsletter Opt-In",
        "Contacts Sync Status",
        "Active Alerts",
        "Linked Leads",
        "Registered At",
      ],
      filteredUsers.map((u) => [
        u.name,
        u.transactionRole || "Buyer",
        u.email,
        u.gmailAddress ?? "",
        u.company ?? "",
        u.geo.country,
        u.geo.city,
        u.geo.region,
        u.location,
        u.whatsappNumber,
        u.emailVerified ? "Yes" : "No",
        u.newsletterOptIn ? "Yes" : "No",
        u.contactsSyncStatus ?? "",
        u.activeAlertCount,
        u.leadCount,
        u.createdAt,
      ])
    );
  };

  const exportGoogleContactsCsv = () => {
    const today = new Date().toISOString().slice(0, 10);
    const newsletterUsers = users.filter((u) => u.newsletterOptIn);
    const rows = newsletterUsers.map((u) => {
      const payload = buildNewsletterContactPayload(u);
      return [
        payload.firstName,
        payload.lastName,
        payload.workEmail ? "Work" : "",
        payload.workEmail ?? "",
        payload.gmailEmail ? "Gmail" : "",
        payload.gmailEmail ?? "",
        payload.whatsapp ? "WhatsApp" : "",
        payload.whatsapp,
        payload.company ?? "",
        NEWSLETTER_CONTACT_NOTE,
      ];
    });
    downloadCsv(
      `FABER-Newsletter-Google-Contacts-${today}.csv`,
      [
        "First Name",
        "Last Name",
        "E-mail 1 - Type",
        "E-mail 1 - Value",
        "E-mail 2 - Type",
        "E-mail 2 - Value",
        "Phone 1 - Type",
        "Phone 1 - Value",
        "Organization 1 - Name",
        "Notes",
      ],
      rows
    );
  };

  if (users.length === 0) {
    return (
      <div className="faber-panel rounded-2xl p-10 text-center">
        <Globe className="mx-auto h-10 w-10 text-[#C5A059]/70" />
        <h3 className="font-heading mt-3 text-xl font-semibold text-[#F5EDD8]">
          No Registered User Accounts Yet
        </h3>
        <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#F5EDD8]/65">
          Once buyers create accounts and select their country of location, this
          panel will display country rankings, regional distribution, and a
          searchable geographic directory.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Exports */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="font-label text-[10px] text-[#C5A059]">
            Geographic Intelligence &middot; Buyer Accounts
          </p>
          <h2 className="font-heading mt-0.5 text-xl font-bold text-[#F5EDD8]">
            User Location Analysis
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncingContacts || analysis.newsletterOptInUsers === 0}
            onClick={handleSyncNewsletterContacts}
            className="btn-gold-primary inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs disabled:opacity-50"
          >
            {syncingContacts ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Sync Newsletter to Google Contacts ({analysis.newsletterOptInUsers})
          </button>
          <button
            type="button"
            disabled={analysis.newsletterOptInUsers === 0}
            onClick={exportGoogleContactsCsv}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#C5A059]/35 bg-[#0A192F] px-3 py-2 text-xs text-[#E6C888] transition-colors hover:border-[#D4AF37] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Google Contacts CSV
          </button>
          <button
            type="button"
            onClick={exportCountryAnalysisCsv}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#C5A059]/35 bg-[#0A192F] px-3 py-2 text-xs text-[#E6C888] transition-colors hover:border-[#D4AF37]"
          >
            <Download className="h-3.5 w-3.5" />
            Country Breakdown CSV
          </button>
          <button
            type="button"
            onClick={exportUsersCsv}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#C5A059]/35 bg-[#0A192F] px-3 py-2 text-xs text-[#E6C888] transition-colors hover:border-[#D4AF37]"
          >
            <Download className="h-3.5 w-3.5" />
            User Directory CSV
          </button>
        </div>
      </div>

      {syncFeedback && (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs ${
            syncFeedback.kind === "success"
              ? "border-emerald-400/45 bg-emerald-950/35 text-emerald-200"
              : syncFeedback.kind === "warn"
                ? "border-amber-400/50 bg-amber-950/40 text-amber-200"
                : "border-red-400/50 bg-red-950/40 text-red-200"
          }`}
        >
          {syncFeedback.kind === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          )}
          <span className="flex-1">{syncFeedback.message}</span>
          <button
            type="button"
            onClick={() => setSyncFeedback(null)}
            aria-label="Dismiss sync notice"
            className="opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Geographic KPI Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#C5A059]/35 bg-[#0A192F]/90 p-4">
          <p className="font-label text-[10px] text-[#C5A059]">
            Registered Users
          </p>
          <p className="font-heading mt-1.5 text-3xl font-bold text-[#F5EDD8]">
            {analysis.totalUsers}
          </p>
          <p className="mt-1 text-xs text-[#F5EDD8]/65">
            {analysis.verifiedUsers} verified ({analysis.verifiedRatePct}%)
            &middot; {analysis.recent30dUsers} in 30d
          </p>
        </div>

        <div className="rounded-xl border border-[#C5A059]/35 bg-[#0A192F]/90 p-4">
          <p className="font-label text-[10px] text-[#C5A059]">
            Countries &amp; Cities
          </p>
          <p className="font-heading mt-1.5 text-3xl font-bold text-[#F5EDD8]">
            {analysis.uniqueCountries}
          </p>
          <p className="mt-1 text-xs text-[#F5EDD8]/65">
            {analysis.uniqueCities}{" "}
            {analysis.uniqueCities === 1 ? "city" : "cities"} &middot;{" "}
            {analysis.uniqueRegions}{" "}
            {analysis.uniqueRegions === 1 ? "region" : "regions"}
            {analysis.unclassifiedUsers > 0
              ? ` · ${analysis.unclassifiedUsers} legacy`
              : ""}
          </p>
        </div>

        <div className="rounded-xl border border-[#C5A059]/35 bg-[#0A192F]/90 p-4">
          <p className="font-label text-[10px] text-[#C5A059]">Top Country</p>
          <p className="font-heading mt-1.5 flex items-center gap-2 truncate text-2xl font-bold text-[#F5EDD8]">
            {analysis.topCountry ? (
              <>
                <span aria-hidden="true">
                  {getCountryFlag(analysis.topCountry.code)}
                </span>
                <span className="truncate">{analysis.topCountry.country}</span>
              </>
            ) : (
              "—"
            )}
          </p>
          <p className="mt-1 text-xs text-[#F5EDD8]/65">
            {analysis.topCountry
              ? `${analysis.topCountry.count} ${
                  analysis.topCountry.count === 1 ? "user" : "users"
                } (${analysis.topCountry.sharePct}% share)`
              : "No country data"}
          </p>
        </div>

        <div className="rounded-xl border border-[#C5A059]/35 bg-[#0A192F]/90 p-4">
          <p className="font-label text-[10px] text-[#C5A059]">Top Region</p>
          <p className="font-heading mt-1.5 truncate text-2xl font-bold text-[#F5EDD8]">
            {analysis.topRegion ? analysis.topRegion.region : "—"}
          </p>
          <p className="mt-1 text-xs text-[#F5EDD8]/65">
            {analysis.topRegion
              ? `${analysis.topRegion.count} ${
                  analysis.topRegion.count === 1 ? "user" : "users"
                } (${analysis.topRegion.sharePct}%) · ${
                  analysis.topRegion.countryCount
                } ${
                  analysis.topRegion.countryCount === 1
                    ? "country"
                    : "countries"
                }`
              : "No regional data"}
          </p>
        </div>
      </div>

      {/* Main Analytics Grid: Country Ranking + Regional Distribution */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Users by Country Breakdown */}
        <div className="faber-panel rounded-2xl p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-heading text-lg font-semibold text-[#F5EDD8]">
                Users by Country &amp; City
              </h3>
              <p className="text-[11px] text-[#F5EDD8]/60">
                Click any country or city pill to filter the user directory below.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCountrySort("count")}
                className={`rounded-md border px-2.5 py-1 font-label text-[9px] transition-colors ${
                  countrySort === "count"
                    ? "border-[#D4AF37] bg-[#C5A059]/25 text-[#FFF7E4]"
                    : "border-[#C5A059]/25 bg-[#081326] text-[#F5EDD8]/70 hover:border-[#C5A059]/60"
                }`}
              >
                By Users
              </button>
              <button
                type="button"
                onClick={() => setCountrySort("name")}
                className={`rounded-md border px-2.5 py-1 font-label text-[9px] transition-colors ${
                  countrySort === "name"
                    ? "border-[#D4AF37] bg-[#C5A059]/25 text-[#FFF7E4]"
                    : "border-[#C5A059]/25 bg-[#081326] text-[#F5EDD8]/70 hover:border-[#C5A059]/60"
                }`}
              >
                A&ndash;Z
              </button>
            </div>
          </div>

          <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
            {visibleCountries.map((item, idx) => {
              const barWidthPct = Math.max(
                6,
                Math.round((item.count / maxCountryCount) * 100)
              );
              const isSelected = selectedCountry === item.country;
              const regionStyle = REGION_COLORS[item.region];

              return (
                <div
                  key={`${item.code ?? "legacy"}-${item.country}`}
                  className={`rounded-xl border p-3 transition-all ${
                    isSelected
                      ? "border-[#D4AF37] bg-[#C5A059]/18 shadow-[0_0_0_1px_rgba(212,175,55,0.35)]"
                      : "border-[#C5A059]/20 bg-[#081326]/85 hover:border-[#C5A059]/55"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleToggleCountry(item.country)}
                    className="block w-full text-left"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="w-5 shrink-0 text-[11px] font-semibold text-[#C5A059]/75">
                          #{idx + 1}
                        </span>
                        <span
                          aria-hidden="true"
                          className="shrink-0 text-base leading-none"
                        >
                          {getCountryFlag(item.code)}
                        </span>
                        <span className="truncate text-sm font-medium text-[#F5EDD8]">
                          {item.country}
                        </span>
                        <span
                          className={`hidden shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-medium sm:inline-block ${regionStyle.badge}`}
                        >
                          {item.region}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-baseline gap-2">
                        <span className="text-sm font-bold text-[#E6C888]">
                          {item.count}
                        </span>
                        <span className="w-12 text-right text-[11px] text-[#F5EDD8]/60">
                          {item.sharePct}%
                        </span>
                      </div>
                    </div>

                    {/* Proportional Gold Bar */}
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#0A192F]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#C5A059] via-[#D4AF37] to-[#E6C888] transition-all duration-300"
                        style={{ width: `${barWidthPct}%` }}
                      />
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-[#F5EDD8]/55">
                      <span>{item.verifiedCount} verified</span>
                      <span>&middot;</span>
                      <span>{item.newsletterCount} newsletter</span>
                      <span>&middot;</span>
                      <span>{item.totalLeads} linked leads</span>
                    </div>
                  </button>

                  {item.topCities.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-[#C5A059]/15 pt-2">
                      {item.topCities.map((cityStat) => {
                        const cityActive =
                          selectedCountry === item.country &&
                          selectedCity === cityStat.city;
                        return (
                          <button
                            key={cityStat.city}
                            type="button"
                            onClick={() =>
                              handleSelectCity(item.country, cityStat.city)
                            }
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] transition-colors ${
                              cityActive
                                ? "border-[#D4AF37] bg-[#C5A059]/25 text-[#FFF7E4]"
                                : "border-[#C5A059]/25 bg-[#0A192F] text-[#F5EDD8]/80 hover:border-[#D4AF37]/65"
                            }`}
                          >
                            <MapPin className="h-2.5 w-2.5 text-[#C5A059]" />
                            <span>{cityStat.city}</span>
                            <span className="font-semibold text-[#E6C888]">
                              {cityStat.count}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Regional Distribution */}
        <div className="faber-panel rounded-2xl p-5 lg:col-span-5">
          <div className="mb-4">
            <h3 className="font-heading text-lg font-semibold text-[#F5EDD8]">
              Regional Distribution
            </h3>
            <p className="text-[11px] text-[#F5EDD8]/60">
              Share of registered accounts across global markets. Click a region
              to drill down.
            </p>
          </div>

          {/* Stacked Share Bar */}
          <div className="mb-4">
            <div className="flex h-3.5 w-full overflow-hidden rounded-full border border-[#C5A059]/30 bg-[#081326]">
              {analysis.byRegion.map((reg) => (
                <button
                  key={reg.region}
                  type="button"
                  title={`${reg.region}: ${reg.count} (${reg.sharePct}%)`}
                  onClick={() => handleToggleRegion(reg.region)}
                  style={{ width: `${Math.max(reg.sharePct, 2)}%` }}
                  className={`${REGION_COLORS[reg.region].bar} h-full transition-opacity hover:opacity-85 ${
                    selectedRegion && selectedRegion !== reg.region
                      ? "opacity-35"
                      : "opacity-100"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {analysis.byRegion.map((reg) => {
              const isSelected = selectedRegion === reg.region;
              const style = REGION_COLORS[reg.region];

              return (
                <button
                  key={reg.region}
                  type="button"
                  onClick={() => handleToggleRegion(reg.region)}
                  className={`block w-full rounded-xl border p-3.5 text-left transition-all ${
                    isSelected
                      ? "border-[#D4AF37] bg-[#C5A059]/18 shadow-[0_0_0_1px_rgba(212,175,55,0.35)]"
                      : "border-[#C5A059]/20 bg-[#081326]/85 hover:border-[#C5A059]/55"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${style.dot}`}
                      />
                      <span className="text-xs font-semibold text-[#F5EDD8]">
                        {reg.region}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-bold text-[#E6C888]">
                        {reg.count}
                      </span>
                      <span className="text-[11px] text-[#F5EDD8]/60">
                        {reg.sharePct}%
                      </span>
                    </div>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 text-[10px] text-[#F5EDD8]/60">
                    <span>
                      {reg.countryCount}{" "}
                      {reg.countryCount === 1 ? "country" : "countries"}
                    </span>
                    <span>&middot;</span>
                    <span>{reg.verifiedCount} verified</span>
                    <span>&middot;</span>
                    <span>{reg.newsletterCount} newsletter</span>
                  </div>

                  {reg.topCountries.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {reg.topCountries.map((tc) => (
                        <span
                          key={tc.country}
                          className="inline-flex items-center gap-1 rounded-md border border-[#C5A059]/25 bg-[#0A192F] px-2 py-0.5 text-[10px] text-[#F5EDD8]/85"
                        >
                          <span aria-hidden="true">
                            {getCountryFlag(tc.code)}
                          </span>
                          <span>{tc.country}</span>
                          <span className="font-semibold text-[#E6C888]">
                            {tc.count}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filterable User Accounts Directory */}
      <div className="faber-panel rounded-2xl p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-heading text-lg font-semibold text-[#F5EDD8]">
              User Accounts Directory ({filteredUsers.length}
              {filteredUsers.length !== users.length ? ` / ${users.length}` : ""})
            </h3>
            {(selectedRegion || selectedCountry || selectedCity) && (
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                {selectedRegion && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/50 bg-[#C5A059]/20 px-2.5 py-0.5 text-[10px] font-medium text-[#FFF7E4]">
                    Region: {selectedRegion}
                    <button
                      type="button"
                      onClick={() => setSelectedRegion(null)}
                      aria-label="Clear region filter"
                      className="ml-0.5 hover:text-amber-200"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
                {selectedCountry && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/50 bg-[#C5A059]/20 px-2.5 py-0.5 text-[10px] font-medium text-[#FFF7E4]">
                    Country: {selectedCountry}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCountry(null);
                        setSelectedCity(null);
                      }}
                      aria-label="Clear country filter"
                      className="ml-0.5 hover:text-amber-200"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
                {selectedCity && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/50 bg-[#C5A059]/20 px-2.5 py-0.5 text-[10px] font-medium text-[#FFF7E4]">
                    City: {selectedCity}
                    <button
                      type="button"
                      onClick={() => setSelectedCity(null)}
                      aria-label="Clear city filter"
                      className="ml-0.5 hover:text-amber-200"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
                <button
                  type="button"
                  onClick={clearGeoFilters}
                  className="text-[11px] text-[#E6C888] underline hover:text-[#FFF7E4]"
                >
                  Reset geo filters
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "ALL", label: "All", count: users.length },
                {
                  id: "VERIFIED",
                  label: "Verified",
                  count: analysis.verifiedUsers,
                },
                {
                  id: "PENDING",
                  label: "Pending",
                  count: users.length - analysis.verifiedUsers,
                },
                {
                  id: "NEWSLETTER",
                  label: "Newsletter",
                  count: analysis.newsletterOptInUsers,
                },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`rounded-md border px-2.5 py-1 font-label text-[9px] transition-colors ${
                  statusFilter === f.id
                    ? "border-[#D4AF37] bg-[#C5A059]/25 text-[#FFF7E4]"
                    : "border-[#C5A059]/25 bg-[#081326] text-[#F5EDD8]/70 hover:border-[#C5A059]/60"
                }`}
              >
                {f.label} ({f.count})
              </button>
            ))}
          </div>
        </div>

        <div className="relative mb-4 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C5A059]/75" />
          <input
            type="text"
            value={userQuery}
            onChange={(e) => setUserQuery(e.target.value)}
            placeholder="Search name, email, company, country, city, WhatsApp..."
            className="faber-input w-full py-2 pl-10 pr-4 text-xs"
          />
        </div>

        {filteredUsers.length === 0 ? (
          <div className="rounded-xl border border-[#C5A059]/20 bg-[#081326]/70 p-8 text-center text-xs text-[#F5EDD8]/60">
            No user accounts match the active filters.
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredUsers.map((user) => {
              const regionStyle = REGION_COLORS[user.geo.region];
              const locationLabel = user.geo.city
                ? `${user.geo.city}, ${user.geo.country}`
                : user.geo.country;
              const isLegacyRaw =
                user.location.trim().toLowerCase() !==
                user.geo.country.trim().toLowerCase();

              return (
                <div
                  key={user.id}
                  className="rounded-xl border border-[#C5A059]/25 bg-[#081326]/85 p-4 transition-colors hover:border-[#C5A059]/55"
                >
                  <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-heading text-base font-semibold text-[#F5EDD8]">
                          {user.name}
                        </span>
                        <span className="rounded-full border border-[#C5A059]/35 bg-[#0A192F] px-2 py-0.5 text-[10px] text-[#E6C888]">
                          {user.transactionRole || "Buyer"}
                        </span>
                        {user.company && (
                          <span className="text-xs text-[#E6C888]/85">
                            &middot; {user.company}
                          </span>
                        )}
                        {user.emailVerified ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-200">
                            <CheckCircle2 className="h-3 w-3" />
                            Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-200">
                            <Clock className="h-3 w-3" />
                            Pending
                          </span>
                        )}
                        {user.newsletterOptIn && (
                          <span className="rounded-full border border-[#C5A059]/45 bg-[#C5A059]/15 px-2 py-0.5 text-[10px] text-[#E6C888]">
                            Newsletter
                          </span>
                        )}
                        {user.newsletterOptIn && user.contactsSyncStatus && (
                          <span
                            title={
                              user.contactsSyncError ||
                              (user.contactsSyncedAt
                                ? `Synced ${new Date(user.contactsSyncedAt).toLocaleString("en-GB")}`
                                : undefined)
                            }
                            className={`rounded-full border px-2 py-0.5 text-[10px] ${
                              user.contactsSyncStatus === "SYNCED"
                                ? "border-sky-400/40 bg-sky-500/15 text-sky-200"
                                : user.contactsSyncStatus === "FAILED"
                                  ? "border-red-400/40 bg-red-500/15 text-red-200"
                                  : "border-amber-400/40 bg-amber-500/15 text-amber-200"
                            }`}
                          >
                            Contacts: {user.contactsSyncStatus}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#F5EDD8]/75">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#FFF7E4]">
                          <MapPin className="h-3.5 w-3.5 text-[#C5A059]" />
                          <span aria-hidden="true">
                            {getCountryFlag(user.geo.code)}
                          </span>
                          <span>{locationLabel}</span>
                          <span
                            className={`rounded-full border px-1.5 py-0.2 text-[9px] ${regionStyle.badge}`}
                          >
                            {user.geo.region}
                          </span>
                          {isLegacyRaw && user.location.trim() && (
                            <span className="text-[10px] text-[#F5EDD8]/45">
                              (entered: &ldquo;{user.location}&rdquo;)
                            </span>
                          )}
                        </span>
                        <span className="inline-flex items-center gap-1 break-all">
                          <Mail className="h-3 w-3 text-[#C5A059]/80" />
                          {user.email}
                        </span>
                        {user.gmailAddress &&
                          user.gmailAddress.toLowerCase() !==
                            user.email.toLowerCase() && (
                            <span className="inline-flex items-center gap-1 break-all text-sky-200/90">
                              <Mail className="h-3 w-3 text-sky-300/80" />
                              Gmail: {user.gmailAddress}
                            </span>
                          )}
                        <span className="inline-flex items-center gap-1">
                          <MessageCircle className="h-3 w-3 text-[#C5A059]/80" />
                          {user.whatsappNumber}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-3 text-[11px] text-[#F5EDD8]/65">
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#C5A059]/20 bg-[#0A192F] px-2.5 py-1">
                        <BellRing className="h-3 w-3 text-[#C5A059]" />
                        {user.activeAlertCount}{" "}
                        {user.activeAlertCount === 1 ? "alert" : "alerts"}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#C5A059]/20 bg-[#0A192F] px-2.5 py-1">
                        <Users className="h-3 w-3 text-[#C5A059]" />
                        {user.leadCount}{" "}
                        {user.leadCount === 1 ? "lead" : "leads"}
                      </span>
                      <span className="text-[10px] text-[#F5EDD8]/50">
                        Joined{" "}
                        {new Date(user.createdAt).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
