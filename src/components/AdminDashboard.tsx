"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Edit3,
  ExternalLink,
  FileSignature,
  FileText,
  Globe,
  Inbox,
  Layers,
  Lock,
  LogOut,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import {
  OFFER_STATUSES,
  formatSwiftInstruments,
  getCifProcedureShortLabel,
  getQuantityScheduleSummary,
} from "@/lib/constants";
import type { AdminSellerRecord, AdminUserAccountRecord } from "@/lib/db";
import type { AdminOfferDTO } from "@/lib/offers";
import { analyzeUserLocations } from "@/lib/userAnalytics";
import type { RefineryOption } from "./BuyerWizard";
import { AdminUserLocationAnalytics } from "./AdminUserLocationAnalytics";
import { OfferFormModal } from "./OfferFormModal";
import { SellerFormModal } from "./SellerFormModal";

export interface AdminQuoteRequestDTO {
  id: string;
  requestType: "QUOTE" | "TAILORED_OFFER";
  preferredTerms: string;
  targetQuantityKg: number | null;
  targetPricing: string | null;
  deliveryTimeline: string | null;
  status: string;
  createdAt: string;
  offer: {
    id: string;
    referenceCode: string;
    title: string;
  } | null;
}

export interface AdminLeadDTO {
  id: string;
  transactionRole?: string;
  buyerName: string;
  buyerCompany: string;
  buyerEmail: string;
  buyerGmail?: string | null;
  buyerPhone: string;
  destination: string;
  customDestination: string | null;
  originCountry: string;
  incoterm: string;
  fcaRefinery: string | null;
  cifProcedure: string | null;
  fobExwPaymentPref: string | null;
  quantityKg: number | null;
  priceBasisNote: string | null;
  purityExpectation: string | null;
  timeline: string | null;
  remarks: string | null;
  bestMatchScore: number;
  isUnmatched: boolean;
  createdAt: string;
  bestOffer: {
    id: string;
    referenceCode: string;
    title: string;
    originCountry: string;
  } | null;
  matchScores: Array<{
    id: string;
    score: number;
    originScore: number;
    destinationScore: number;
    incotermScore: number;
    procedureScore: number;
    quantityBonus: number;
    isMatch: boolean;
    offer: {
      id: string;
      referenceCode: string;
      title: string;
      originCountry: string;
    };
  }>;
  quoteRequests?: AdminQuoteRequestDTO[];
}

interface AdminDashboardProps {
  initialOffers: AdminOfferDTO[];
  initialLeads: AdminLeadDTO[];
  initialSellers: AdminSellerRecord[];
  initialUsers: AdminUserAccountRecord[];
  refineries: RefineryOption[];
}

export function AdminDashboard({
  initialOffers,
  initialLeads,
  initialSellers,
  initialUsers,
  refineries,
}: AdminDashboardProps) {
  const router = useRouter();
  const [offers, setOffers] = useState<AdminOfferDTO[]>(initialOffers);
  const [leads, setLeads] = useState<AdminLeadDTO[]>(initialLeads);
  const [sellers, setSellers] = useState<AdminSellerRecord[]>(initialSellers);
  const [users, setUsers] = useState<AdminUserAccountRecord[]>(initialUsers);
  const [activeTab, setActiveTab] = useState<
    "offers" | "sellers" | "leads" | "users"
  >("offers");

  // Offer filters & modal state
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [offerQuery, setOfferQuery] = useState("");
  const [editingOffer, setEditingOffer] = useState<AdminOfferDTO | null>(null);
  const [preselectedSeller, setPreselectedSeller] =
    useState<AdminSellerRecord | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Seller portfolios filter & modal state
  const [sellerQuery, setSellerQuery] = useState("");
  const [editingSeller, setEditingSeller] = useState<AdminSellerRecord | null>(
    null
  );
  const [isSellerModalOpen, setIsSellerModalOpen] = useState(false);

  // Lead filters & expanded rows
  const [leadFilter, setLeadFilter] = useState<
    "ALL" | "MATCHED" | "UNMATCHED" | "REQUESTS"
  >("ALL");
  const [expandedLeadId, setExpandedLeadId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<{
    offer: AdminOfferDTO;
    message: string;
  } | null>(null);

  const userLocationSummary = useMemo(
    () => analyzeUserLocations(users),
    [users]
  );

  const stats = useMemo(() => {
    const published = offers.filter((o) => o.status === "PUBLISHED").length;
    const draft = offers.filter((o) => o.status === "DRAFT").length;
    const archived = offers.filter((o) => o.status === "ARCHIVED").length;
    const totalLeads = leads.length;
    const unmatchedLeads = leads.filter((l) => l.isUnmatched).length;
    const leadsWithRequests = leads.filter(
      (l) => (l.quoteRequests?.length ?? 0) > 0
    ).length;
    const matchedLeads = totalLeads - unmatchedLeads;
    const matchRate =
      totalLeads > 0 ? Math.round((matchedLeads / totalLeads) * 100) : 0;
    return {
      published,
      draft,
      archived,
      totalOffers: offers.length,
      totalLeads,
      unmatchedLeads,
      leadsWithRequests,
      matchRate,
    };
  }, [offers, leads]);

  const suggestedRefCode = useMemo(() => {
    const year = new Date().getFullYear();
    const nextNum = String(offers.length + 1).padStart(3, "0");
    return `GPT-OFFER-${year}-${nextNum}`;
  }, [offers.length]);

  const filteredOffers = useMemo(() => {
    const q = offerQuery.trim().toLowerCase();
    return offers.filter((o) => {
      if (statusFilter !== "ALL" && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.referenceCode.toLowerCase().includes(q) ||
        o.title.toLowerCase().includes(q) ||
        o.originCountry.toLowerCase().includes(q) ||
        o.sellerName.toLowerCase().includes(q) ||
        o.destinations.some((d) => d.toLowerCase().includes(q))
      );
    });
  }, [offers, statusFilter, offerQuery]);

  const filteredSellers = useMemo(() => {
    const q = sellerQuery.trim().toLowerCase();
    if (!q) return sellers;
    return sellers.filter(
      (s) =>
        s.sellerName.toLowerCase().includes(q) ||
        s.sellerContactName.toLowerCase().includes(q) ||
        s.sellerPhone.toLowerCase().includes(q) ||
        (s.sellerEmail ?? "").toLowerCase().includes(q) ||
        (s.sellerAddress ?? "").toLowerCase().includes(q)
    );
  }, [sellers, sellerQuery]);

  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      if (leadFilter === "MATCHED") return !l.isUnmatched;
      if (leadFilter === "UNMATCHED") return l.isUnmatched;
      if (leadFilter === "REQUESTS") return (l.quoteRequests?.length ?? 0) > 0;
      return true;
    });
  }, [leads, leadFilter]);

  const refreshData = async () => {
    const [offersRes, leadsRes, sellersRes, usersRes] = await Promise.all([
      fetch("/api/admin/offers"),
      fetch("/api/admin/leads"),
      fetch("/api/admin/sellers"),
      fetch("/api/admin/users"),
    ]);
    if (
      offersRes.status === 401 ||
      leadsRes.status === 401 ||
      sellersRes.status === 401 ||
      usersRes.status === 401
    ) {
      router.push("/admin/login");
      return;
    }
    if (offersRes.ok) {
      const oData = (await offersRes.json()) as { offers: AdminOfferDTO[] };
      setOffers(oData.offers);
    }
    if (leadsRes.ok) {
      const lData = (await leadsRes.json()) as { leads: AdminLeadDTO[] };
      setLeads(lData.leads);
    }
    if (sellersRes.ok) {
      const sData = (await sellersRes.json()) as {
        sellers: AdminSellerRecord[];
      };
      setSellers(sData.sellers);
    }
    if (usersRes.ok) {
      const uData = (await usersRes.json()) as {
        users: AdminUserAccountRecord[];
      };
      setUsers(uData.users);
    }
  };

  const handleQuickStatus = async (offerId: string, newStatus: string) => {
    setBusyId(offerId);
    setStatusError(null);
    try {
      const res = await fetch(`/api/admin/offers/${offerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        await refreshData();
      } else {
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        const target = offers.find((o) => o.id === offerId);
        if (target) {
          setStatusError({
            offer: target,
            message:
              data.error ||
              "Could not update status. Please complete required fields before publishing.",
          });
        }
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteOffer = async (offer: AdminOfferDTO) => {
    if (
      !window.confirm(
        `Permanently delete offer ${offer.referenceCode} (${offer.title})?`
      )
    ) {
      return;
    }
    setBusyId(offer.id);
    try {
      const res = await fetch(`/api/admin/offers/${offer.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await refreshData();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteSeller = async (seller: AdminSellerRecord) => {
    if (
      !window.confirm(
        `Delete seller portfolio "${seller.sellerName}"? Existing offers will not be affected.`
      )
    ) {
      return;
    }
    setBusyId(seller.id);
    try {
      const res = await fetch(`/api/admin/sellers/${seller.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await refreshData();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const exportInternalOffersCsv = () => {
    const headers = [
      "Reference",
      "Status",
      "Title",
      "Origin",
      "Destinations",
      "Incoterms",
      "QtyMinKg",
      "QtyMaxKg",
      "Purity",
      "PricingBasis",
      "ShowPriceToBuyer",
      "SellerName (CONFIDENTIAL)",
      "SellerContact",
      "SellerPhone",
      "SellerEmail",
      "TaskforceLink",
      "MatchCount",
      "LeadCount",
    ];
    const escape = (val: unknown) =>
      `"${String(val ?? "").replace(/"/g, '""')}"`;

    const rows = offers.map((o) =>
      [
        o.referenceCode,
        o.status,
        o.title,
        o.originCountry,
        o.destinations.join("; "),
        o.incoterms.join("; "),
        o.quantityMinKg,
        o.quantityMaxKg,
        o.purityRange,
        o.pricingBasis,
        o.showPriceToBuyer,
        o.sellerName,
        o.sellerContactName,
        o.sellerPhone,
        o.sellerEmail,
        o.sellerNotes,
        o.matchCount ?? 0,
        o.leadCount ?? 0,
      ]
        .map(escape)
        .join(",")
    );

    const csv = [headers.map(escape).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `FABER-Internal-Offers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Top Admin Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-label text-[10px] text-[#C5A059]">
            A-B-Sy FABER Consulting &middot; Offer &amp; Lead Console
          </p>
          <h1 className="font-heading mt-1 text-3xl font-bold text-[#F5EDD8]">
            Gold Processing Taskforce Admin
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            id="create-seller-btn"
            type="button"
            onClick={() => {
              setEditingSeller(null);
              setIsSellerModalOpen(true);
            }}
            className="btn-gold-outline inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs"
          >
            <Users className="h-4 w-4 text-[#D4AF37]" />
            New Seller
          </button>
          <button
            id="create-offer-btn"
            type="button"
            onClick={() => {
              setEditingOffer(null);
              setPreselectedSeller(null);
              setIsModalOpen(true);
            }}
            className="btn-gold-primary inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs"
          >
            <Plus className="h-4 w-4" />
            New Offer
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="btn-gold-outline inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard
          label={
            statusFilter === "PUBLISHED"
              ? "Published Offers"
              : statusFilter === "DRAFT"
                ? "Draft Offers"
                : statusFilter === "ARCHIVED"
                  ? "Archived Offers"
                  : "Total Offers"
          }
          value={String(filteredOffers.length)}
          sub={
            statusFilter === "ALL" && !offerQuery.trim()
              ? `${stats.published} Published · ${stats.draft} Draft · ${stats.archived} Archived`
              : `${stats.totalOffers} total · ${stats.published} Pub · ${stats.draft} Draft · ${stats.archived} Arch`
          }
        />
        <StatCard
          label="Buyer Leads"
          value={String(stats.totalLeads)}
          sub="All wizard submissions"
        />
        <StatCard
          label="Unmatched Demand"
          value={String(stats.unmatchedLeads)}
          sub="Leads below 75% threshold"
          highlight={stats.unmatchedLeads > 0 ? "amber" : undefined}
        />
        <StatCard
          label="Offer Match Rate"
          value={`${stats.matchRate}%`}
          sub="Leads qualifying >= 75%"
        />
        <button
          type="button"
          onClick={() => setActiveTab("users")}
          className="col-span-2 text-left transition-transform hover:-translate-y-0.5 lg:col-span-1"
        >
          <StatCard
            label="User Accounts"
            value={String(users.length)}
            sub={
              userLocationSummary.uniqueCountries > 0
                ? `${userLocationSummary.uniqueCountries} ${
                    userLocationSummary.uniqueCountries === 1
                      ? "country"
                      : "countries"
                  } · View analysis →`
                : "View location analysis →"
            }
          />
        </button>
      </div>

      {/* Tab Switcher */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#C5A059]/30 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            id="tab-offers"
            type="button"
            onClick={() => setActiveTab("offers")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-label transition-colors ${
              activeTab === "offers"
                ? "border border-[#D4AF37] bg-[#C5A059]/20 text-[#FFF7E4]"
                : "border border-transparent text-[#F5EDD8]/70 hover:text-[#E6C888]"
            }`}
          >
            <Layers className="h-4 w-4 text-[#D4AF37]" />
            {statusFilter === "ALL" && !offerQuery.trim()
              ? `Offers (${stats.totalOffers})`
              : `Offers (${filteredOffers.length} / ${stats.totalOffers})`}
          </button>
          <button
            id="tab-sellers"
            type="button"
            onClick={() => setActiveTab("sellers")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-label transition-colors ${
              activeTab === "sellers"
                ? "border border-[#D4AF37] bg-[#C5A059]/20 text-[#FFF7E4]"
                : "border border-transparent text-[#F5EDD8]/70 hover:text-[#E6C888]"
            }`}
          >
            <Users className="h-4 w-4 text-[#D4AF37]" />
            Seller Portfolios ({sellers.length})
          </button>
          <button
            id="tab-leads"
            type="button"
            onClick={() => setActiveTab("leads")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-label transition-colors ${
              activeTab === "leads"
                ? "border border-[#D4AF37] bg-[#C5A059]/20 text-[#FFF7E4]"
                : "border border-transparent text-[#F5EDD8]/70 hover:text-[#E6C888]"
            }`}
          >
            <Inbox className="h-4 w-4 text-[#D4AF37]" />
            Lead Inbox ({leads.length})
            {stats.unmatchedLeads > 0 && (
              <span className="ml-1 rounded-full bg-amber-500/25 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                {stats.unmatchedLeads} unmatched
              </span>
            )}
          </button>
          <button
            id="tab-users"
            type="button"
            onClick={() => setActiveTab("users")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-label transition-colors ${
              activeTab === "users"
                ? "border border-[#D4AF37] bg-[#C5A059]/20 text-[#FFF7E4]"
                : "border border-transparent text-[#F5EDD8]/70 hover:text-[#E6C888]"
            }`}
          >
            <Globe className="h-4 w-4 text-[#D4AF37]" />
            Users &amp; Locations ({users.length})
          </button>
        </div>

        {activeTab === "offers" && (
          <button
            type="button"
            onClick={exportInternalOffersCsv}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#C5A059]/35 bg-[#0A192F] px-3 py-2 text-xs text-[#E6C888] hover:border-[#D4AF37]"
          >
            <Download className="h-3.5 w-3.5" />
            Internal CSV Export (incl. Seller Info)
          </button>
        )}
      </div>

      {/* TAB 1: OFFERS LIST */}
      {activeTab === "offers" && (
        <div className="space-y-4">
          {statusError && (
            <div
              role="alert"
              className="flex flex-col justify-between gap-3 rounded-xl border border-amber-400/50 bg-amber-950/35 px-4 py-3 text-xs text-amber-100 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <span>{statusError.message}</span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingOffer(statusError.offer);
                    setPreselectedSeller(null);
                    setStatusError(null);
                    setIsModalOpen(true);
                  }}
                  className="btn-gold-primary rounded-md px-3 py-1.5 text-[11px]"
                >
                  Edit Draft
                </button>
                <button
                  type="button"
                  onClick={() => setStatusError(null)}
                  className="rounded-md border border-amber-400/40 px-2.5 py-1.5 text-[11px] text-amber-200 hover:border-amber-300"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C5A059]/75" />
              <input
                type="text"
                value={offerQuery}
                onChange={(e) => setOfferQuery(e.target.value)}
                placeholder="Search reference, title, origin, seller..."
                className="faber-input w-full py-2.5 pl-10 pr-4 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "ALL", label: "ALL", count: stats.totalOffers },
                  {
                    id: "PUBLISHED",
                    label: "PUBLISHED",
                    count: stats.published,
                  },
                  { id: "DRAFT", label: "DRAFT", count: stats.draft },
                  { id: "ARCHIVED", label: "ARCHIVED", count: stats.archived },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={`rounded-md border px-3 py-1.5 font-label text-[10px] transition-colors ${
                    statusFilter === st.id
                      ? "border-[#D4AF37] bg-[#C5A059]/25 text-[#FFF7E4]"
                      : "border-[#C5A059]/25 bg-[#0A192F] text-[#F5EDD8]/70 hover:border-[#C5A059]/60"
                  }`}
                >
                  {st.label} ({st.count})
                </button>
              ))}
            </div>
          </div>

          {/* Live Offer Count Summary */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#C5A059]/25 bg-[#081326]/75 px-4 py-2.5 text-xs text-[#F5EDD8]/80">
            <p>
              Showing{" "}
              <strong className="text-[#E6C888]">
                {filteredOffers.length}{" "}
                {statusFilter === "ALL"
                  ? filteredOffers.length === 1
                    ? "offer"
                    : "offers"
                  : `${statusFilter.toLowerCase()} ${
                      filteredOffers.length === 1 ? "offer" : "offers"
                    }`}
              </strong>
              {offerQuery.trim() ? ` matching "${offerQuery.trim()}"` : ""}
            </p>
            <p className="text-[#F5EDD8]/70">
              <strong className="text-[#E6C888]">
                Total Offers: {stats.totalOffers}
              </strong>{" "}
              <span className="text-[#F5EDD8]/55">
                ({stats.published} Published &middot; {stats.draft} Draft
                &middot; {stats.archived} Archived)
              </span>
            </p>
          </div>

          <div className="space-y-3.5">
            {filteredOffers.length === 0 ? (
              <div className="faber-panel rounded-xl p-10 text-center text-sm text-[#F5EDD8]/65">
                No offers match the current filter.
              </div>
            ) : (
              filteredOffers.map((offer) => (
                <div
                  key={offer.id}
                  className="faber-panel overflow-hidden rounded-xl p-5 transition-colors hover:border-[#C5A059]/60"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-label rounded border border-[#C5A059]/45 bg-[#0A1628] px-2.5 py-0.5 text-[10px] text-[#E6C888]">
                          {offer.referenceCode}
                        </span>
                        <StatusBadge status={offer.status} />
                        <span className="text-xs text-[#F5EDD8]/55">
                          Published{" "}
                          {new Date(offer.publicationDate).toLocaleDateString(
                            "en-GB"
                          )}
                        </span>
                        {offer.showPriceToBuyer ? (
                          <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300">
                            Price Visible
                          </span>
                        ) : (
                          <span className="rounded bg-[#0A1628] px-2 py-0.5 text-[10px] text-[#F5EDD8]/55">
                            Price Confidential
                          </span>
                        )}
                      </div>

                      <h3 className="font-heading break-words text-xl font-semibold text-[#F5EDD8]">
                        {offer.title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#F5EDD8]/80">
                        <span>
                          <strong className="text-[#C5A059]">Route:</strong>{" "}
                          {offer.originCountry || "Origin TBD"}
                          {offer.destinations.length > 0 ? (
                            <> &rarr; {offer.destinations.join(", ")}</>
                          ) : (
                            " (Origin / Local)"
                          )}
                        </span>
                        <span>
                          <strong className="text-[#C5A059]">Incoterms:</strong>{" "}
                          {offer.incoterms.length > 0
                            ? offer.incoterms.join(", ")
                            : "Not set"}
                        </span>
                        <span>
                          <strong className="text-[#C5A059]">Qty:</strong>{" "}
                          {offer.quantityMinKg > 0 && offer.quantityMaxKg > 0
                            ? `${offer.quantityMinKg}–${offer.quantityMaxKg} kg`
                            : offer.quantityMinKg > 0
                              ? `Min ${offer.quantityMinKg} kg`
                              : offer.quantityMaxKg > 0
                                ? `Up to ${offer.quantityMaxKg} kg`
                                : "On request"}
                        </span>
                        <span>
                          <strong className="text-[#C5A059]">Purity:</strong>{" "}
                          {offer.purityRange || "Upon assay"}
                        </span>
                        {offer.cifProcedures.includes("SBLC_DLC_BLOCKED_FUNDS") &&
                          offer.swiftInstruments &&
                          offer.swiftInstruments.length > 0 && (
                            <span>
                              <strong className="text-[#C5A059]">SWIFT:</strong>{" "}
                              {formatSwiftInstruments(offer.swiftInstruments)}
                            </span>
                          )}
                      </div>

                      {(() => {
                        const sched = getQuantityScheduleSummary({
                          trialQuantityKg: offer.trialQuantityKg,
                          monthlyQuantityKg: offer.monthlyQuantityKg,
                          quantitySchedule: offer.quantitySchedule,
                        });
                        if (!sched.hasAnySchedule) return null;
                        return (
                          <div className="text-xs text-[#F5EDD8]/75">
                            <strong className="text-[#C5A059]">
                              12-Month Schedule:
                            </strong>{" "}
                            <span className="break-words">
                              {sched.compactSummary}
                            </span>
                          </div>
                        );
                      })()}

                      {/* Internal confidential seller line */}
                      <div className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-md border border-amber-500/25 bg-amber-950/20 px-3 py-1 text-xs text-amber-200/90">
                        <Lock className="h-3 w-3 shrink-0 text-amber-300" />
                        <span className="min-w-0 break-words">
                          <strong>Seller (Internal):</strong>{" "}
                          {offer.sellerName || "Not assigned yet"}
                          {offer.sellerContactName
                            ? ` · ${offer.sellerContactName}`
                            : ""}
                          {offer.sellerPhone ? ` · ${offer.sellerPhone}` : ""}
                        </span>
                      </div>

                      {offer.sellerNotes && (
                        <div className="max-w-full">
                          {/^https?:\/\//i.test(offer.sellerNotes) ? (
                            <a
                              href={offer.sellerNotes}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={offer.sellerNotes}
                              className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-md border border-[#C5A059]/30 bg-[#081326] px-2.5 py-1.5 text-xs text-[#E6C888] transition-colors hover:border-[#D4AF37] hover:text-[#FFD700]"
                            >
                              <strong className="shrink-0 text-[#C5A059]">
                                Taskforce Link:
                              </strong>
                              <span className="min-w-0 truncate">
                                {offer.sellerNotes.replace(/^https?:\/\//i, "")}
                              </span>
                              <ExternalLink className="h-3 w-3 shrink-0 text-[#C5A059]" />
                            </a>
                          ) : (
                            <p className="break-words text-xs text-[#F5EDD8]/75">
                              <strong className="text-[#C5A059]">
                                Taskforce Link:
                              </strong>{" "}
                              {offer.sellerNotes}
                            </p>
                          )}
                        </div>
                      )}
                      {offer.procedurePdfFilename && (
                        <div className="max-w-full">
                          <a
                            href={`/api/offers/${offer.id}/procedure-pdf?preview=1`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={offer.procedurePdfFilename}
                            className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-md border border-emerald-500/35 bg-emerald-950/25 px-2.5 py-1.5 text-xs text-emerald-200 transition-colors hover:border-emerald-400 hover:text-emerald-100"
                          >
                            <FileText className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                            <strong className="shrink-0 text-emerald-300">
                              Procedure PDF:
                            </strong>
                            <span className="min-w-0 truncate">
                              {offer.procedurePdfFilename}
                            </span>
                            <ExternalLink className="h-3 w-3 shrink-0 text-emerald-300" />
                          </a>
                        </div>
                      )}
                    </div>

                    {/* Right side: metrics & actions */}
                    <div className="flex flex-col items-start gap-3 lg:items-end">
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg border border-[#C5A059]/25 bg-[#081326] px-3 py-1.5 text-center">
                          <p className="font-label text-[9px] text-[#C5A059]">
                            Matches
                          </p>
                          <p className="text-base font-bold text-[#E6C888]">
                            {offer.matchCount ?? 0}
                          </p>
                        </div>
                        <div className="rounded-lg border border-[#C5A059]/25 bg-[#081326] px-3 py-1.5 text-center">
                          <p className="font-label text-[9px] text-[#C5A059]">
                            Top Leads
                          </p>
                          <p className="text-base font-bold text-[#F5EDD8]">
                            {offer.leadCount ?? 0}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label={`Change status for ${offer.referenceCode}`}
                          disabled={busyId === offer.id}
                          value={offer.status}
                          onChange={(e) =>
                            handleQuickStatus(offer.id, e.target.value)
                          }
                          className="faber-input px-2.5 py-1.5 text-xs"
                        >
                          {OFFER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>

                        <a
                          href={`/api/offers/${offer.id}/pdf?preview=1`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-md border border-[#C5A059]/35 bg-[#0A1628] px-2.5 py-1.5 text-xs text-[#E6C888] hover:border-[#D4AF37]"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          PDF
                        </a>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingOffer(offer);
                            setIsModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-[#C5A059]/35 bg-[#0A1628] px-2.5 py-1.5 text-xs text-[#F5EDD8] hover:border-[#D4AF37]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>

                        {offer.status !== "ARCHIVED" && (
                          <button
                            type="button"
                            disabled={busyId === offer.id}
                            onClick={() =>
                              handleQuickStatus(offer.id, "ARCHIVED")
                            }
                            title="Archive offer"
                            className="inline-flex items-center gap-1 rounded-md border border-[#C5A059]/25 bg-[#0A1628] px-2.5 py-1.5 text-xs text-[#F5EDD8]/70 hover:border-amber-400/50 hover:text-amber-200"
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={busyId === offer.id}
                          onClick={() => handleDeleteOffer(offer)}
                          title="Delete offer"
                          className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-950/30 px-2.5 py-1.5 text-xs text-red-300 hover:border-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LEAD INBOX */}
      {activeTab === "leads" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "ALL", label: `All Leads (${leads.length})` },
                {
                  id: "MATCHED",
                  label: `Matched >= 75% (${stats.totalLeads - stats.unmatchedLeads})`,
                },
                {
                  id: "UNMATCHED",
                  label: `Unmatched Demand (${stats.unmatchedLeads})`,
                },
                {
                  id: "REQUESTS",
                  label: `Quote / Tailored Requests (${stats.leadsWithRequests})`,
                },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setLeadFilter(f.id)}
                className={`rounded-md border px-3.5 py-1.5 font-label text-[10px] transition-colors ${
                  leadFilter === f.id
                    ? "border-[#D4AF37] bg-[#C5A059]/25 text-[#FFF7E4]"
                    : "border-[#C5A059]/25 bg-[#0A192F] text-[#F5EDD8]/70 hover:border-[#C5A059]/60"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredLeads.length === 0 ? (
            <div className="faber-panel rounded-xl p-10 text-center text-sm text-[#F5EDD8]/65">
              No buyer submissions recorded yet.
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredLeads.map((lead) => {
                const expanded = expandedLeadId === lead.id;
                const leadRequests = lead.quoteRequests ?? [];
                const hasTailoredReq = leadRequests.some(
                  (r) => r.requestType === "TAILORED_OFFER"
                );
                const hasQuoteReq = leadRequests.some(
                  (r) => r.requestType === "QUOTE"
                );
                return (
                  <div key={lead.id} className="faber-panel rounded-xl p-5">
                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="font-heading text-lg font-semibold text-[#F5EDD8]">
                            {lead.buyerName} &mdash;{" "}
                            <span className="text-[#E6C888]">
                              {lead.buyerCompany}
                            </span>
                          </h3>
                          <span className="rounded-full border border-[#C5A059]/45 bg-[#0A1628] px-2.5 py-0.5 font-label text-[10px] text-[#E6C888]">
                            {lead.transactionRole || "Buyer"}
                          </span>
                          {lead.isUnmatched ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                              <AlertTriangle className="h-3 w-3" />
                              Unmatched Demand ({lead.bestMatchScore}%)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/45 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                              <CheckCircle2 className="h-3 w-3" />
                              Matched ({lead.bestMatchScore}%)
                            </span>
                          )}
                          {hasQuoteReq && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/60 bg-[#C5A059]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#E6C888]">
                              <FileSignature className="h-3 w-3" />
                              Quote Requested
                            </span>
                          )}
                          {hasTailoredReq && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/60 bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#FFD700]">
                              <FileSignature className="h-3 w-3" />
                              Tailored Offer Requested
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-[#F5EDD8]/70">
                          {lead.buyerEmail}
                          {lead.buyerGmail ? ` · Gmail: ${lead.buyerGmail}` : ""}{" "}
                          &middot; {lead.buyerPhone} &middot;{" "}
                          {new Date(lead.createdAt).toLocaleString("en-GB")}
                        </p>

                        <div className="flex flex-wrap gap-2 pt-1 text-xs">
                          <span className="rounded border border-[#C5A059]/30 bg-[#081326] px-2.5 py-1 text-[#E6C888]">
                            {lead.destination === "N/A" ? (
                              <>
                                Origin: {lead.originCountry} (
                                {lead.incoterm === "FOB"
                                  ? "FOB / T1 Transit"
                                  : "Local"}
                                )
                              </>
                            ) : (
                              <>
                                {lead.originCountry} &rarr;{" "}
                                {lead.destination === "Other" &&
                                lead.customDestination
                                  ? `Other (${lead.customDestination})`
                                  : lead.destination}
                              </>
                            )}
                          </span>
                          <span className="rounded border border-[#C5A059]/30 bg-[#081326] px-2.5 py-1 text-[#F5EDD8]">
                            {lead.incoterm}
                          </span>
                          {lead.fcaRefinery && (
                            <span className="rounded border border-[#C5A059]/30 bg-[#081326] px-2.5 py-1 text-[#F5EDD8]/85">
                              Refinery: {lead.fcaRefinery}
                            </span>
                          )}
                          {lead.cifProcedure && (
                            <span className="rounded border border-[#C5A059]/30 bg-[#081326] px-2.5 py-1 text-[#F5EDD8]/85">
                              CIF: {getCifProcedureShortLabel(lead.cifProcedure)}
                            </span>
                          )}
                          {lead.quantityKg && (
                            <span className="rounded border border-[#C5A059]/30 bg-[#081326] px-2.5 py-1 text-[#F5EDD8]/85">
                              Qty: {lead.quantityKg} kg
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col items-start gap-2 md:items-end">
                        {lead.bestOffer ? (
                          <div className="text-xs md:text-right">
                            <p className="font-label text-[9px] text-[#C5A059]">
                              Best Matched Offer
                            </p>
                            <p className="font-medium text-[#E6C888]">
                              {lead.bestOffer.referenceCode}
                            </p>
                            <p className="text-[#F5EDD8]/65">
                              {lead.bestOffer.title}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-amber-200/80">
                            Requires manual sourcing call
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedLeadId(expanded ? null : lead.id)
                          }
                          className="inline-flex items-center gap-1 text-xs text-[#E6C888] hover:text-[#FFD700]"
                        >
                          {expanded ? (
                            <>
                              <ChevronUp className="h-3.5 w-3.5" /> Hide details
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-3.5 w-3.5" /> Inspect
                              scores &amp; notes
                              {leadRequests.length > 0 &&
                                ` (${leadRequests.length} req)`}
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {expanded && (
                      <div className="mt-4 space-y-3 border-t border-[#C5A059]/20 pt-4 text-xs">
                        {leadRequests.length > 0 && (
                          <div className="space-y-2.5">
                            <p className="font-label text-[9px] text-[#D4AF37]">
                              Quote &amp; Tailored Offer Requests (
                              {leadRequests.length})
                            </p>
                            {leadRequests.map((req) => (
                              <div
                                key={req.id}
                                className="rounded-lg border border-[#D4AF37]/45 bg-[#0A192F]/90 p-3.5"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="rounded border border-[#D4AF37]/50 bg-[#0A1628] px-2 py-0.5 font-label text-[9px] text-[#E6C888]">
                                      {req.requestType === "TAILORED_OFFER"
                                        ? "Tailored Offer Request"
                                        : "Formal Quote Request"}
                                    </span>
                                    <span className="font-mono text-[11px] text-[#C5A059]">
                                      QR-{req.id.slice(0, 8).toUpperCase()}
                                    </span>
                                    {req.offer && (
                                      <span className="text-[#E6C888]">
                                        Offer: {req.offer.referenceCode}
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[11px] text-[#F5EDD8]/55">
                                    {new Date(req.createdAt).toLocaleString(
                                      "en-GB"
                                    )}
                                  </span>
                                </div>

                                <p className="mt-2 whitespace-pre-wrap text-[#F5EDD8]/90">
                                  {req.preferredTerms}
                                </p>

                                {(req.targetQuantityKg ||
                                  req.targetPricing ||
                                  req.deliveryTimeline) && (
                                  <div className="mt-2.5 flex flex-wrap gap-3 text-[11px] text-[#F5EDD8]/75">
                                    {req.targetQuantityKg && (
                                      <span>
                                        <strong className="text-[#C5A059]">
                                          Target Qty:
                                        </strong>{" "}
                                        {req.targetQuantityKg} kg
                                      </span>
                                    )}
                                    {req.targetPricing && (
                                      <span>
                                        <strong className="text-[#C5A059]">
                                          Target Price:
                                        </strong>{" "}
                                        {req.targetPricing}
                                      </span>
                                    )}
                                    {req.deliveryTimeline && (
                                      <span>
                                        <strong className="text-[#C5A059]">
                                          Timeline:
                                        </strong>{" "}
                                        {req.deliveryTimeline}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                          <DetailPair
                            label="Purity Expectation"
                            value={lead.purityExpectation || "Not specified"}
                          />
                          <DetailPair
                            label="Price Basis Note"
                            value={lead.priceBasisNote || "Not specified"}
                          />
                          <DetailPair
                            label="Timeline"
                            value={lead.timeline || "Not specified"}
                          />
                          <DetailPair
                            label="FOB/EXW Payment Pref"
                            value={lead.fobExwPaymentPref || "N/A"}
                          />
                        </div>
                        {lead.remarks && (
                          <div className="rounded-lg border border-[#C5A059]/20 bg-[#081326] p-3">
                            <p className="font-label text-[9px] text-[#C5A059]">
                              Buyer Remarks
                            </p>
                            <p className="mt-1 text-[#F5EDD8]/85">
                              {lead.remarks}
                            </p>
                          </div>
                        )}
                        {lead.matchScores.length > 0 && (
                          <div>
                            <p className="font-label mb-2 text-[9px] text-[#C5A059]">
                              Evaluated Offer Scores
                            </p>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {lead.matchScores.map((ms) => (
                                <div
                                  key={ms.id}
                                  className="flex items-center justify-between rounded border border-[#C5A059]/20 bg-[#081326] px-3 py-2"
                                >
                                  <div>
                                    <p className="font-medium text-[#E6C888]">
                                      {ms.offer.referenceCode} (
                                      {ms.offer.originCountry})
                                    </p>
                                    <p className="text-[11px] text-[#F5EDD8]/60">
                                      Orig {ms.originScore} · Dest{" "}
                                      {ms.destinationScore} · Term{" "}
                                      {ms.incotermScore} · Proc{" "}
                                      {ms.procedureScore} · Qty +
                                      {ms.quantityBonus}
                                    </p>
                                  </div>
                                  <span
                                    className={`font-bold ${
                                      ms.isMatch
                                        ? "text-emerald-300"
                                        : "text-[#F5EDD8]/55"
                                    }`}
                                  >
                                    {ms.score}%
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: SELLER PORTFOLIOS */}
      {activeTab === "sellers" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C5A059]/75" />
              <input
                type="text"
                value={sellerQuery}
                onChange={(e) => setSellerQuery(e.target.value)}
                placeholder="Search seller entity, contact, phone, email, address..."
                className="faber-input w-full py-2.5 pl-10 pr-4 text-sm"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingSeller(null);
                setIsSellerModalOpen(true);
              }}
              className="btn-gold-primary inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs"
            >
              <Plus className="h-4 w-4" />
              Add Seller Portfolio
            </button>
          </div>

          {filteredSellers.length === 0 ? (
            <div className="faber-panel rounded-xl p-10 text-center text-sm text-[#F5EDD8]/65">
              {sellers.length === 0
                ? "No seller portfolios saved yet. Create a seller portfolio to auto-fill seller details whenever you publish a new offer."
                : "No seller portfolios match your search."}
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredSellers.map((seller) => {
                const sellerOfferCount = offers.filter(
                  (o) =>
                    o.sellerName.trim().toLowerCase() ===
                    seller.sellerName.trim().toLowerCase()
                ).length;

                return (
                  <div
                    key={seller.id}
                    className="faber-panel overflow-hidden rounded-xl p-5 transition-colors hover:border-[#C5A059]/60"
                  >
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="font-heading break-words text-xl font-semibold text-[#F5EDD8]">
                            {seller.sellerName}
                          </h3>
                          <span className="rounded-full border border-[#C5A059]/40 bg-[#0A1628] px-2.5 py-0.5 text-[10px] font-medium text-[#E6C888]">
                            {sellerOfferCount}{" "}
                            {sellerOfferCount === 1 ? "Offer" : "Offers"}
                          </span>
                          {seller.publishSellerName ? (
                            <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300">
                              PDF Name Whitelisted
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded bg-[#0A1628] px-2 py-0.5 text-[10px] text-[#F5EDD8]/60">
                              <Lock className="h-2.5 w-2.5 text-[#C5A059]" />
                              Name Private
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#F5EDD8]/80">
                          <span className="break-words">
                            <strong className="text-[#C5A059]">Contact:</strong>{" "}
                            {seller.sellerContactName}
                          </span>
                          <span className="break-words">
                            <strong className="text-[#C5A059]">
                              Phone / WhatsApp:
                            </strong>{" "}
                            {seller.sellerPhone}
                          </span>
                          {seller.sellerEmail && (
                            <span className="break-all">
                              <strong className="text-[#C5A059]">Email:</strong>{" "}
                              {seller.sellerEmail}
                            </span>
                          )}
                          {seller.sellerAddress && (
                            <span className="break-words">
                              <strong className="text-[#C5A059]">
                                Address / Vault:
                              </strong>{" "}
                              {seller.sellerAddress}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingOffer(null);
                            setPreselectedSeller(seller);
                            setIsModalOpen(true);
                          }}
                          className="btn-gold-primary inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          New Offer
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingSeller(seller);
                            setIsSellerModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-[#C5A059]/35 bg-[#0A1628] px-2.5 py-1.5 text-xs text-[#F5EDD8] hover:border-[#D4AF37]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>

                        <button
                          type="button"
                          disabled={busyId === seller.id}
                          onClick={() => handleDeleteSeller(seller)}
                          title="Delete seller portfolio"
                          className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-950/30 px-2.5 py-1.5 text-xs text-red-300 hover:border-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: USERS & LOCATIONS */}
      {activeTab === "users" && (
        <AdminUserLocationAnalytics
          users={users}
          onRefreshUsers={refreshData}
        />
      )}

      {isModalOpen && (
        <OfferFormModal
          offer={editingOffer}
          sellers={sellers}
          preselectedSeller={preselectedSeller}
          refineries={refineries}
          suggestedRefCode={suggestedRefCode}
          onClose={() => {
            setIsModalOpen(false);
            setPreselectedSeller(null);
          }}
          onSaved={async () => {
            setIsModalOpen(false);
            setPreselectedSeller(null);
            await refreshData();
          }}
          onSellerCreated={(newSeller) => {
            setSellers((prev) =>
              [...prev, newSeller].sort((a, b) =>
                a.sellerName.localeCompare(b.sellerName)
              )
            );
          }}
        />
      )}

      {isSellerModalOpen && (
        <SellerFormModal
          seller={editingSeller}
          onClose={() => setIsSellerModalOpen(false)}
          onSaved={async () => {
            setIsSellerModalOpen(false);
            await refreshData();
          }}
        />
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  highlight,
}: {
  label: string;
  value: string;
  sub: string;
  highlight?: "amber";
}) {
  return (
    <div
      className={`rounded-xl border p-4 ${
        highlight === "amber"
          ? "border-amber-400/50 bg-amber-950/25"
          : "border-[#C5A059]/35 bg-[#0A192F]/90"
      }`}
    >
      <p className="font-label text-[10px] text-[#C5A059]">{label}</p>
      <p
        className={`font-heading mt-1.5 text-3xl font-bold ${
          highlight === "amber" ? "text-amber-300" : "text-[#F5EDD8]"
        }`}
      >
        {value}
      </p>
      <p className="mt-1 text-xs text-[#F5EDD8]/60">{sub}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "PUBLISHED") {
    return (
      <span className="rounded-full border border-emerald-400/45 bg-emerald-500/20 px-2.5 py-0.5 font-label text-[9px] text-emerald-200">
        Published
      </span>
    );
  }
  if (status === "DRAFT") {
    return (
      <span className="rounded-full border border-amber-400/45 bg-amber-500/20 px-2.5 py-0.5 font-label text-[9px] text-amber-200">
        Draft
      </span>
    );
  }
  return (
    <span className="rounded-full border border-slate-400/35 bg-slate-600/25 px-2.5 py-0.5 font-label text-[9px] text-slate-300">
      Archived
    </span>
  );
}

function DetailPair({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-[#C5A059]/20 bg-[#081326] p-2.5">
      <p className="font-label text-[9px] text-[#C5A059]">{label}</p>
      <p className="mt-0.5 text-[#F5EDD8]/85">{value}</p>
    </div>
  );
}
