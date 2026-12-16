"use client";

import React, { useState } from "react";
import {
  BookmarkPlus,
  Check,
  FileText,
  Link2,
  Loader2,
  Lock,
  Plus,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  CIF_PROCEDURES,
  CONTRACT_TOTAL_MONTHS,
  DESTINATIONS,
  DOCUMENTATION_OPTIONS,
  INCOTERMS,
  OFFER_STATUSES,
  ORIGIN_COUNTRIES,
  SWIFT_INSTRUMENTS,
  SWIFT_INSTRUMENT_PRESETS,
  getQuantityScheduleSummary,
  type QuantitySchedulePhase,
} from "@/lib/constants";
import type { AdminSellerRecord } from "@/lib/db";
import type { AdminOfferDTO } from "@/lib/offers";
import type { RefineryOption } from "./BuyerWizard";

interface OfferFormModalProps {
  offer: AdminOfferDTO | null;
  sellers: AdminSellerRecord[];
  preselectedSeller?: AdminSellerRecord | null;
  refineries: RefineryOption[];
  suggestedRefCode: string;
  onClose: () => void;
  onSaved: () => void;
  onSellerCreated?: (seller: AdminSellerRecord) => void;
}

export function OfferFormModal({
  offer,
  sellers,
  preselectedSeller = null,
  refineries,
  suggestedRefCode,
  onClose,
  onSaved,
  onSellerCreated,
}: OfferFormModalProps) {
  const isEditing = Boolean(offer);

  const [referenceCode, setReferenceCode] = useState(
    offer?.referenceCode ?? suggestedRefCode
  );
  const [title, setTitle] = useState(offer?.title ?? "");
  const [publicationDate, setPublicationDate] = useState(
    offer?.publicationDate
      ? (typeof offer.publicationDate === "string"
          ? offer.publicationDate
          : offer.publicationDate.toISOString()
        ).slice(0, 10)
      : new Date().toISOString().slice(0, 10)
  );
  const [validityText, setValidityText] = useState(
    offer?.validityText ?? "14 days from date of issue"
  );
  const [originCountry, setOriginCountry] = useState<string>(
    offer?.originCountry ?? ""
  );
  const [destinations, setDestinations] = useState<string[]>(
    offer?.destinations ?? []
  );
  const [customDestination, setCustomDestination] = useState(
    offer?.customDestination ?? ""
  );
  const [incoterms, setIncoterms] = useState<string[]>(
    offer?.incoterms ?? []
  );
  const [fcaRefineries, setFcaRefineries] = useState<string[]>(
    offer?.fcaRefineries ?? []
  );
  const [customRefineryInput, setCustomRefineryInput] = useState("");
  const [cifProcedures, setCifProcedures] = useState<string[]>(
    offer?.cifProcedures ?? []
  );
  const [swiftInstruments, setSwiftInstruments] = useState<string[]>(
    offer?.swiftInstruments ?? []
  );
  const [fobExwPaymentTerms, setFobExwPaymentTerms] = useState(
    offer?.fobExwPaymentTerms ?? ""
  );
  const [quantityMinKg, setQuantityMinKg] = useState(
    offer && offer.quantityMinKg > 0 ? String(offer.quantityMinKg) : ""
  );
  const [quantityMaxKg, setQuantityMaxKg] = useState(
    offer && offer.quantityMaxKg > 0 ? String(offer.quantityMaxKg) : ""
  );
  const [trialQuantityKg, setTrialQuantityKg] = useState(
    offer?.trialQuantityKg && offer.trialQuantityKg > 0
      ? String(offer.trialQuantityKg)
      : ""
  );
  const [monthlyQuantityKg, setMonthlyQuantityKg] = useState(
    offer?.monthlyQuantityKg && offer.monthlyQuantityKg > 0
      ? String(offer.monthlyQuantityKg)
      : ""
  );
  const [schedulePhases, setSchedulePhases] = useState<
    Array<{ quantityKg: string; months: string }>
  >(
    (offer?.quantitySchedule ?? []).map((p) => ({
      quantityKg: String(p.quantityKg),
      months: String(p.months),
    }))
  );
  const [purityRange, setPurityRange] = useState(offer?.purityRange ?? "");
  const [pricingBasis, setPricingBasis] = useState(offer?.pricingBasis ?? "");
  const [showPriceToBuyer, setShowPriceToBuyer] = useState(
    offer?.showPriceToBuyer ?? false
  );

  // Offer-specific Internal Taskforce Channel link (stored in sellerNotes DB column; admin only)
  const [sellerNotes, setSellerNotes] = useState(offer?.sellerNotes ?? "");

  // Confidential seller identity (initialized from offer when editing, or preselectedSeller when creating)
  const initialSeller = offer ? null : preselectedSeller;
  const [selectedSellerId, setSelectedSellerId] = useState<string>(
    initialSeller?.id ?? ""
  );
  const [sellerName, setSellerName] = useState(
    offer?.sellerName ?? initialSeller?.sellerName ?? ""
  );
  const [sellerContactName, setSellerContactName] = useState(
    offer?.sellerContactName ?? initialSeller?.sellerContactName ?? ""
  );
  const [sellerPhone, setSellerPhone] = useState(
    offer?.sellerPhone ?? initialSeller?.sellerPhone ?? ""
  );
  const [sellerEmail, setSellerEmail] = useState(
    offer?.sellerEmail ?? initialSeller?.sellerEmail ?? ""
  );
  const [sellerAddress, setSellerAddress] = useState(
    offer?.sellerAddress ?? initialSeller?.sellerAddress ?? ""
  );
  const [publishSellerName, setPublishSellerName] = useState(
    offer?.publishSellerName ?? initialSeller?.publishSellerName ?? false
  );
  const [savingPortfolio, setSavingPortfolio] = useState(false);
  const [portfolioNotice, setPortfolioNotice] = useState<string | null>(
    initialSeller
      ? `Auto-filled seller details from "${initialSeller.sellerName}".`
      : null
  );

  const [description, setDescription] = useState(offer?.description ?? "");
  const [termsAndConditions, setTermsAndConditions] = useState(
    offer?.termsAndConditions ?? ""
  );
  const [documentation, setDocumentation] = useState<string[]>(
    offer?.documentation ?? []
  );
  const [customDocInput, setCustomDocInput] = useState("");
  const [selectedProcedureFile, setSelectedProcedureFile] =
    useState<File | null>(null);
  const [removeProcedurePdf, setRemoveProcedurePdf] = useState(false);
  const [status, setStatus] = useState<string>(offer?.status ?? "DRAFT");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const destinationIrrelevant =
    incoterms.length > 0 &&
    incoterms.every((t) => t === "EXW" || t === "FCA");
  const isPublishing = status === "PUBLISHED";

  const applySellerPortfolio = (sellerId: string) => {
    setSelectedSellerId(sellerId);
    setPortfolioNotice(null);
    if (!sellerId) return;
    const chosen = sellers.find((s) => s.id === sellerId);
    if (!chosen) return;
    setSellerName(chosen.sellerName);
    setSellerContactName(chosen.sellerContactName);
    setSellerPhone(chosen.sellerPhone);
    setSellerEmail(chosen.sellerEmail ?? "");
    setSellerAddress(chosen.sellerAddress ?? "");
    setPublishSellerName(chosen.publishSellerName);
    setPortfolioNotice(
      `Auto-filled seller details from "${chosen.sellerName}". You can adjust any seller field below for this offer.`
    );
  };

  const handleSaveAsSellerPortfolio = async () => {
    setError(null);
    setPortfolioNotice(null);
    if (
      sellerName.trim().length < 2 ||
      sellerContactName.trim().length < 2 ||
      sellerPhone.trim().length < 4
    ) {
      setError(
        "Fill in Seller Entity Name, Contact Person, and Phone/WhatsApp before saving to Seller Portfolios."
      );
      return;
    }

    setSavingPortfolio(true);
    try {
      const res = await fetch("/api/admin/sellers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sellerName: sellerName.trim(),
          sellerContactName: sellerContactName.trim(),
          sellerPhone: sellerPhone.trim(),
          sellerEmail: sellerEmail.trim() || null,
          sellerAddress: sellerAddress.trim() || null,
          publishSellerName,
        }),
      });
      const data = (await res.json()) as {
        seller?: AdminSellerRecord;
        error?: string;
        issues?: Array<{ message: string }>;
      };
      if (!res.ok || !data.seller) {
        setError(
          data.issues?.[0]?.message ||
            data.error ||
            "Failed to save seller portfolio."
        );
        return;
      }
      setSelectedSellerId(data.seller.id);
      onSellerCreated?.(data.seller);
      setPortfolioNotice(
        `Saved "${data.seller.sellerName}" to Seller Portfolios for future offers.`
      );
    } catch {
      setError("Network error while saving seller portfolio.");
    } finally {
      setSavingPortfolio(false);
    }
  };

  const toggleInList = (
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    item: string
  ) => {
    setter(
      list.includes(item) ? list.filter((i) => i !== item) : [...list, item]
    );
  };

  const addCustomRefinery = () => {
    const trimmed = customRefineryInput.trim();
    if (!trimmed) return;
    if (!fcaRefineries.includes(trimmed)) {
      setFcaRefineries([...fcaRefineries, trimmed]);
    }
    setCustomRefineryInput("");
  };

  const addCustomDoc = () => {
    const trimmed = customDocInput.trim();
    if (!trimmed) return;
    if (!documentation.includes(trimmed)) {
      setDocumentation([...documentation, trimmed]);
    }
    setCustomDocInput("");
  };

  const parsedTrialQty =
    trialQuantityKg.trim() !== "" && Number(trialQuantityKg) > 0
      ? Number(trialQuantityKg)
      : null;
  const parsedMonthlyQty =
    monthlyQuantityKg.trim() !== "" && Number(monthlyQuantityKg) > 0
      ? Number(monthlyQuantityKg)
      : null;
  const parsedPhases: QuantitySchedulePhase[] = schedulePhases
    .map((p) => ({
      quantityKg: Number(p.quantityKg),
      months: Math.round(Number(p.months)),
    }))
    .filter(
      (p) =>
        Number.isFinite(p.quantityKg) &&
        p.quantityKg > 0 &&
        Number.isFinite(p.months) &&
        p.months >= 1
    );

  const liveScheduleSummary = getQuantityScheduleSummary({
    trialQuantityKg: parsedTrialQty,
    monthlyQuantityKg: parsedMonthlyQty,
    quantitySchedule: parsedPhases,
  });

  const trialMonthsUsed = parsedTrialQty !== null ? 1 : 0;
  const enteredPhaseMonths = schedulePhases.reduce((sum, p) => {
    const m = Math.round(Number(p.months));
    return sum + (Number.isFinite(m) && m > 0 ? m : 0);
  }, 0);
  const totalEnteredMonths = trialMonthsUsed + enteredPhaseMonths;
  const remainingToTwelve = CONTRACT_TOTAL_MONTHS - totalEnteredMonths;

  const addSchedulePhase = () => {
    const defaultMonths = remainingToTwelve > 0 ? String(remainingToTwelve) : "1";
    const defaultQty =
      schedulePhases.length === 0 && parsedMonthlyQty
        ? String(parsedMonthlyQty)
        : "";
    setSchedulePhases([
      ...schedulePhases,
      { quantityKg: defaultQty, months: defaultMonths },
    ]);
  };

  const updateSchedulePhase = (
    idx: number,
    field: "quantityKg" | "months",
    value: string
  ) => {
    setSchedulePhases((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const removeSchedulePhase = (idx: number) => {
    setSchedulePhases((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const effectiveDestinations = destinationIrrelevant ? [] : destinations;
      const payload = {
        referenceCode: referenceCode.trim(),
        title: title.trim(),
        publicationDate,
        validityText: validityText.trim(),
        originCountry,
        destinations: effectiveDestinations,
        customDestination:
          !destinationIrrelevant && effectiveDestinations.includes("Other")
            ? customDestination.trim() || null
            : null,
        incoterms,
        fcaRefineries: incoterms.includes("FCA") ? fcaRefineries : [],
        cifProcedures: incoterms.includes("CIF") ? cifProcedures : [],
        swiftInstruments:
          incoterms.includes("CIF") &&
          cifProcedures.includes("SBLC_DLC_BLOCKED_FUNDS")
            ? swiftInstruments
            : [],
        fobExwPaymentTerms:
          incoterms.includes("FOB") || incoterms.includes("EXW")
            ? fobExwPaymentTerms.trim() || null
            : null,
        quantityMinKg: quantityMinKg.trim() === "" ? 0 : Number(quantityMinKg),
        quantityMaxKg: quantityMaxKg.trim() === "" ? 0 : Number(quantityMaxKg),
        trialQuantityKg:
          trialQuantityKg.trim() === "" ? null : Number(trialQuantityKg),
        monthlyQuantityKg:
          monthlyQuantityKg.trim() === "" ? null : Number(monthlyQuantityKg),
        quantitySchedule: parsedPhases,
        purityRange: purityRange.trim(),
        pricingBasis: pricingBasis.trim(),
        showPriceToBuyer,
        sellerName: sellerName.trim(),
        sellerContactName: sellerContactName.trim(),
        sellerPhone: sellerPhone.trim(),
        sellerEmail: sellerEmail.trim() || null,
        sellerAddress: sellerAddress.trim() || null,
        sellerNotes: sellerNotes.trim(),
        publishSellerName,
        description: description.trim(),
        termsAndConditions: termsAndConditions.trim(),
        documentation,
        status,
      };

      const url = isEditing
        ? `/api/admin/offers/${offer!.id}`
        : "/api/admin/offers";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        offer?: { id: string };
        error?: string;
        issues?: Array<{ message: string }>;
      };
      if (!res.ok) {
        const issueMsg =
          data.issues && data.issues.length > 0
            ? data.issues.map((i) => i.message).join(" ")
            : null;
        setError(issueMsg || data.error || "Failed to save offer.");
        return;
      }

      const savedOfferId = data.offer?.id ?? offer?.id;
      if (savedOfferId) {
        if (selectedProcedureFile) {
          const fd = new FormData();
          fd.append("file", selectedProcedureFile);
          const uploadRes = await fetch(
            `/api/admin/offers/${savedOfferId}/procedure-pdf`,
            {
              method: "POST",
              body: fd,
            }
          );
          if (!uploadRes.ok) {
            const upData = (await uploadRes.json().catch(() => ({}))) as {
              error?: string;
            };
            setError(
              upData.error ||
                "Offer saved, but uploading the procedure PDF failed. Please retry editing the offer."
            );
            return;
          }
        } else if (removeProcedurePdf && offer?.procedurePdfFilename) {
          const delRes = await fetch(
            `/api/admin/offers/${savedOfferId}/procedure-pdf`,
            { method: "DELETE" }
          );
          if (!delRes.ok) {
            setError(
              "Offer saved, but removing the existing procedure PDF failed."
            );
            return;
          }
        }
      }

      onSaved();
    } catch {
      setError("Network error while saving offer.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? "Edit Offer" : "Create Offer"}
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm sm:py-8"
    >
      <div className="faber-panel relative w-full max-w-4xl rounded-2xl p-6 sm:p-8">
        <div className="mb-6 flex items-center justify-between border-b border-[#C5A059]/30 pb-4">
          <div>
            <p className="font-label text-[10px] text-[#C5A059]">
              Gold Processing Taskforce Supply Registry
            </p>
            <h2 className="font-heading mt-1 text-2xl font-bold text-[#F5EDD8]">
              {isEditing
                ? `Edit Offer — ${offer!.referenceCode}`
                : "Create Gold Doré Offer"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg border border-[#C5A059]/30 p-2 text-[#F5EDD8]/75 hover:border-[#D4AF37] hover:text-[#E6C888]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-red-400/50 bg-red-950/45 px-4 py-3 text-sm text-red-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Core Metadata */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-[#E6C888]">
                Internal Offer Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Ghana Ashanti Doré — FCA Dubai (auto-filled if empty)"
                className="faber-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#E6C888]">
                Reference Code
              </label>
              <input
                type="text"
                value={referenceCode}
                onChange={(e) => setReferenceCode(e.target.value)}
                placeholder="GPT-OFFER-2026-006"
                className="faber-input w-full px-3.5 py-2.5 text-sm uppercase"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#E6C888]">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setError(null);
                }}
                className="faber-input w-full px-3.5 py-2.5 text-sm"
              >
                {OFFER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className="-mt-3 text-xs text-[#F5EDD8]/65">
            {isPublishing ? (
              <>
                <strong className="text-[#E6C888]">Publishing mode:</strong>{" "}
                Fields marked with <span className="text-[#E6C888]">*</span> are
                required before this offer goes live for buyers.
              </>
            ) : (
              <>
                <strong className="text-[#E6C888]">Draft / Archive mode:</strong>{" "}
                No fields are mandatory &mdash; save now and complete required
                fields whenever you are ready to publish.
              </>
            )}
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#E6C888]">
                Publication Date
              </label>
              <input
                type="date"
                value={publicationDate}
                onChange={(e) => setPublicationDate(e.target.value)}
                className="faber-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#E6C888]">
                Origin Country
              </label>
              <select
                value={originCountry}
                onChange={(e) => setOriginCountry(e.target.value)}
                className="faber-input w-full px-3.5 py-2.5 text-sm"
              >
                <option value="">-- Optional --</option>
                {ORIGIN_COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#E6C888]">
                Validity Period
              </label>
              <input
                type="text"
                value={validityText}
                onChange={(e) => setValidityText(e.target.value)}
                placeholder="14 days from date of issue"
                className="faber-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Offer-Specific Internal Taskforce Channel Link */}
          <div className="rounded-xl border border-[#C5A059]/30 bg-[#081326]/75 p-4">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="offer-taskforce-link"
                className="flex items-center gap-1.5 text-xs font-medium text-[#E6C888]"
              >
                <Link2 className="h-3.5 w-3.5 text-[#D4AF37]" />
                Internal Taskforce Link {isPublishing ? "*" : ""}
              </label>
              <span className="inline-flex items-center gap-1 text-[11px] text-[#F5EDD8]/60">
                <Lock className="h-3 w-3 text-[#C5A059]" />
                Offer-specific &middot; Admin only
              </span>
            </div>
            <input
              id="offer-taskforce-link"
              type="text"
              required={isPublishing}
              value={sellerNotes}
              onChange={(e) => setSellerNotes(e.target.value)}
              placeholder="WhatsApp Gold Processing Taskforce Channel link to this offer..."
              className="faber-input w-full px-3.5 py-2.5 text-sm"
            />
            <p className="mt-1.5 text-[11px] text-[#F5EDD8]/55">
              Direct link to this offer in the Gold Processing Taskforce Channel
              (never exposed in buyer UI or PDF).
            </p>
          </div>

          {/* Supported Incoterms & Conditional Sections */}
          <div className="rounded-xl border border-[#C5A059]/25 bg-[#081326]/70 p-4 space-y-5">
            <div>
              <label className="font-label mb-3 block text-[10px] text-[#C5A059]">
                Supported Incoterms
              </label>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {INCOTERMS.map((term) => {
                  const checked = incoterms.includes(term.code);
                  return (
                    <button
                      key={term.code}
                      type="button"
                      onClick={() =>
                        toggleInList(incoterms, setIncoterms, term.code)
                      }
                      className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                        checked
                          ? "border-[#D4AF37] bg-[#C5A059]/25 text-[#FFF7E4]"
                          : "border-[#C5A059]/30 bg-[#0A1628] text-[#F5EDD8]/70 hover:border-[#C5A059]/60"
                      }`}
                    >
                      <p className="font-label text-xs text-[#E6C888]">
                        {term.code}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#F5EDD8]/70">
                        {term.shortLabel}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Conditional FCA Refineries */}
            {incoterms.includes("FCA") && (
              <div className="border-t border-[#C5A059]/20 pt-4">
                <label className="font-label mb-2 block text-[10px] text-[#E6C888]">
                  FCA Accepted Refineries
                </label>
                <div className="flex flex-wrap gap-2">
                  {refineries.map((ref) => {
                    const selected = fcaRefineries.includes(ref.name);
                    return (
                      <button
                        key={ref.id}
                        type="button"
                        onClick={() =>
                          toggleInList(fcaRefineries, setFcaRefineries, ref.name)
                        }
                        className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
                          selected
                            ? "border-[#D4AF37] bg-[#C5A059]/25 text-[#FFF7E4]"
                            : "border-[#C5A059]/25 bg-[#0A1628] text-[#F5EDD8]/70 hover:border-[#C5A059]/60"
                        }`}
                      >
                        {ref.name}
                      </button>
                    );
                  })}
                  {/* Display custom added refineries not in master list */}
                  {fcaRefineries
                    .filter((r) => !refineries.some((m) => m.name === r))
                    .map((customRef) => (
                      <button
                        key={customRef}
                        type="button"
                        onClick={() =>
                          setFcaRefineries(
                            fcaRefineries.filter((r) => r !== customRef)
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-[#D4AF37] bg-[#C5A059]/25 px-2.5 py-1.5 text-xs text-[#FFF7E4]"
                      >
                        {customRef}
                        <X className="h-3 w-3" />
                      </button>
                    ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={customRefineryInput}
                    onChange={(e) => setCustomRefineryInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustomRefinery();
                      }
                    }}
                    placeholder="Add another accepted refinery..."
                    className="faber-input flex-1 px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={addCustomRefinery}
                    className="btn-gold-outline inline-flex items-center gap-1 rounded-md px-3 py-2 text-[11px]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </div>
              </div>
            )}

            {/* Conditional CIF Procedures */}
            {incoterms.includes("CIF") && (
              <div className="border-t border-[#C5A059]/20 pt-4">
                <label className="font-label mb-2.5 block text-[10px] text-[#E6C888]">
                  CIF Procedures Accepted
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {CIF_PROCEDURES.map((proc) => {
                    const checked = cifProcedures.includes(proc.code);
                    return (
                      <button
                        key={proc.code}
                        type="button"
                        onClick={() =>
                          toggleInList(cifProcedures, setCifProcedures, proc.code)
                        }
                        className={`rounded-lg border px-3.5 py-2.5 text-left text-xs transition-colors ${
                          checked
                            ? "border-[#D4AF37] bg-[#C5A059]/25 text-[#FFF7E4]"
                            : "border-[#C5A059]/25 bg-[#0A1628] text-[#F5EDD8]/70 hover:border-[#C5A059]/60"
                        }`}
                      >
                        <p className="font-semibold text-[#E6C888]">
                          {proc.shortLabel}
                        </p>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-[11px] text-[#F5EDD8]/55">
                  Select &ldquo;Custom / Financier Procedure&rdquo; if this supplier
                  accommodates bespoke buyer or financier-backed structures upon request.
                </p>

                {/* Conditional SWIFT Message Transfers specification when SBLC / DLC / Blocked Funds / Admin Hold is selected */}
                {cifProcedures.includes("SBLC_DLC_BLOCKED_FUNDS") && (
                  <div className="mt-4 rounded-lg border border-[#D4AF37]/40 bg-[#0A1628]/85 p-4">
                    <label className="font-label mb-2 block text-[10px] text-[#E6C888]">
                      Acceptable SWIFT Message Transfers
                    </label>
                    <p className="mb-3 text-[11px] text-[#F5EDD8]/65">
                      Choose a quick preset or toggle the exact SWIFT instruments accepted by this supplier:
                    </p>

                    {/* Quick Presets */}
                    <div className="mb-3 flex flex-wrap gap-2">
                      {SWIFT_INSTRUMENT_PRESETS.map((preset) => {
                        const presetSorted = [...preset.codes].sort().join(",");
                        const currentSorted = [...swiftInstruments].sort().join(",");
                        const active = presetSorted === currentSorted;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setSwiftInstruments([...preset.codes])}
                            className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                              active
                                ? "border-[#D4AF37] bg-[#C5A059]/30 text-[#FFF7E4]"
                                : "border-[#C5A059]/30 bg-[#081326] text-[#F5EDD8]/75 hover:border-[#C5A059]/70 hover:text-[#E6C888]"
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Individual SWIFT Instrument Toggles */}
                    <div className="flex flex-wrap items-center gap-2 border-t border-[#C5A059]/20 pt-3">
                      <span className="text-[11px] text-[#F5EDD8]/55">
                        Individual selection:
                      </span>
                      {SWIFT_INSTRUMENTS.map((inst) => {
                        const selected = swiftInstruments.includes(inst.code);
                        return (
                          <button
                            key={inst.code}
                            type="button"
                            onClick={() =>
                              toggleInList(
                                swiftInstruments,
                                setSwiftInstruments,
                                inst.code
                              )
                            }
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors ${
                              selected
                                ? "border-[#D4AF37] bg-[#C5A059]/25 text-[#FFF7E4]"
                                : "border-[#C5A059]/25 bg-[#0A192F] text-[#F5EDD8]/65 hover:border-[#C5A059]/60"
                            }`}
                          >
                            {selected && <Check className="h-3 w-3 text-[#D4AF37]" />}
                            {inst.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Conditional FOB / EXW Payment Terms */}
            {(incoterms.includes("FOB") || incoterms.includes("EXW")) && (
              <div className="border-t border-[#C5A059]/20 pt-4">
                <label className="mb-1.5 block text-xs font-medium text-[#E6C888]">
                  FOB / EXW Payment Terms Note
                </label>
                <input
                  type="text"
                  value={fobExwPaymentTerms}
                  onChange={(e) => setFobExwPaymentTerms(e.target.value)}
                  placeholder="e.g., TT / MT103 Wire within 48 hours after final fire assay or T1 Transfer"
                  className="faber-input w-full px-3.5 py-2.5 text-sm"
                />
                {incoterms.includes("FOB") && (
                  <p className="mt-1.5 text-[11px] text-[#F5EDD8]/55">
                    Note: FOB can also be executed as a T1 Transfer in Transit Markets.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Destinations Multi-Select (hidden when only EXW / FCA are selected) */}
          {destinationIrrelevant ? (
            <div className="rounded-xl border border-[#C5A059]/20 bg-[#081326]/55 px-4 py-3 text-xs text-[#F5EDD8]/65">
              <span className="font-label text-[10px] text-[#C5A059]">
                Approved Destination(s):
              </span>{" "}
              Not applicable when only EXW or FCA are selected.
            </div>
          ) : (
            <div className="rounded-xl border border-[#C5A059]/25 bg-[#081326]/70 p-4">
              <label className="font-label mb-3 block text-[10px] text-[#C5A059]">
                Approved Destination(s)
              </label>
              <div className="flex flex-wrap gap-2.5">
                {DESTINATIONS.map((dest) => {
                  const checked = destinations.includes(dest);
                  return (
                    <button
                      key={dest}
                      type="button"
                      onClick={() =>
                        toggleInList(destinations, setDestinations, dest)
                      }
                      className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                        checked
                          ? "border-[#D4AF37] bg-[#C5A059]/25 text-[#FFF7E4]"
                          : "border-[#C5A059]/30 bg-[#0A1628] text-[#F5EDD8]/70 hover:border-[#C5A059]/60"
                      }`}
                    >
                      {dest}
                    </button>
                  );
                })}
              </div>
              {destinations.includes("Other") && (
                <div className="mt-3">
                  <input
                    type="text"
                    value={customDestination}
                    onChange={(e) => setCustomDestination(e.target.value)}
                    placeholder="Specify other supported destinations (e.g., Switzerland, Turkey, India)"
                    className="faber-input w-full px-3.5 py-2 text-xs"
                  />
                </div>
              )}
            </div>
          )}

          {/* Quantities & 12-Month Delivery Schedule */}
          <div className="space-y-4 rounded-xl border border-[#C5A059]/25 bg-[#081326]/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-label block text-[10px] text-[#C5A059]">
                Quantities &amp; 12-Month Delivery Schedule
              </label>
              <span className="text-[11px] text-[#F5EDD8]/60">
                Total contract duration: 12 months (Trial = Month 1)
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#E6C888]">
                  Min Quantity (kg)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={quantityMinKg}
                  onChange={(e) => setQuantityMinKg(e.target.value)}
                  placeholder="Optional"
                  className="faber-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#E6C888]">
                  Max Quantity (kg)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={quantityMaxKg}
                  onChange={(e) => setQuantityMaxKg(e.target.value)}
                  placeholder="Optional"
                  className="faber-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#E6C888]">
                  Trial Quantity (kg &middot; Mo 1)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={trialQuantityKg}
                  onChange={(e) => setTrialQuantityKg(e.target.value)}
                  placeholder="e.g., 100"
                  className="faber-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#E6C888]">
                  Monthly Quantity (kg/mo)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={monthlyQuantityKg}
                  onChange={(e) => setMonthlyQuantityKg(e.target.value)}
                  placeholder="e.g., 300"
                  className="faber-input w-full px-3.5 py-2.5 text-sm"
                />
                {schedulePhases.length > 0 && (
                  <p className="mt-1 text-[10px] text-[#F5EDD8]/55">
                    Using varying schedule phases below
                  </p>
                )}
              </div>
            </div>

            {/* Varying Quantities Builder (always totals 12 months; Trial = Month 1) */}
            <div className="border-t border-[#C5A059]/20 pt-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-label text-[10px] text-[#E6C888]">
                    Varying Monthly Quantities (Optional Ramp-Up Schedule)
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#F5EDD8]/60">
                    Example: Trial 100 kg (Mo 1), then 300 kg/mo for 3 months, then 500 kg/mo for 8 months (= 12 months total).
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {schedulePhases.length > 0 && (
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        totalEnteredMonths === CONTRACT_TOTAL_MONTHS
                          ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                          : totalEnteredMonths > CONTRACT_TOTAL_MONTHS
                            ? "border-red-400/50 bg-red-500/20 text-red-200"
                            : "border-amber-400/50 bg-amber-500/20 text-amber-200"
                      }`}
                    >
                      {totalEnteredMonths} / {CONTRACT_TOTAL_MONTHS} months
                      {remainingToTwelve > 0
                        ? ` (${remainingToTwelve} left)`
                        : remainingToTwelve < 0
                          ? ` (${Math.abs(remainingToTwelve)} over)`
                          : ""}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={addSchedulePhase}
                    disabled={schedulePhases.length >= CONTRACT_TOTAL_MONTHS}
                    className="btn-gold-outline inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-[11px] disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Phase
                  </button>
                </div>
              </div>

              {schedulePhases.length > 0 && (
                <div className="space-y-2.5">
                  {/* Fixed Month 1 Trial row when trialQuantityKg is set */}
                  {parsedTrialQty !== null && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D4AF37]/40 bg-[#C5A059]/10 px-3.5 py-2 text-xs">
                      <span className="font-semibold text-[#E6C888]">
                        Month 1 (Trial Shipment)
                      </span>
                      <span className="text-[#F5EDD8]">
                        <strong>{parsedTrialQty.toLocaleString("en-US")} kg</strong>{" "}
                        &times; 1 month
                      </span>
                    </div>
                  )}

                  {(() => {
                    let cursor = parsedTrialQty !== null ? 2 : 1;
                    return schedulePhases.map((phase, idx) => {
                      const mosNum = Math.max(1, Math.round(Number(phase.months) || 1));
                      const startM = cursor;
                      const endM = cursor + mosNum - 1;
                      cursor = endM + 1;
                      const rangeText =
                        mosNum === 1 ? `Month ${startM}` : `Months ${startM}–${endM}`;

                      return (
                        <div
                          key={idx}
                          className="grid grid-cols-1 items-end gap-2.5 rounded-lg border border-[#C5A059]/25 bg-[#0A1628] p-3 sm:grid-cols-[120px_1fr_130px_auto]"
                        >
                          <div>
                            <p className="font-label text-[9px] text-[#C5A059]">
                              Phase {idx + 1}
                            </p>
                            <p className="mt-1 text-xs font-medium text-[#E6C888]">
                              {rangeText}
                            </p>
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] text-[#F5EDD8]/75">
                              Quantity (kg / month)
                            </label>
                            <input
                              type="number"
                              min="1"
                              step="any"
                              value={phase.quantityKg}
                              onChange={(e) =>
                                updateSchedulePhase(idx, "quantityKg", e.target.value)
                              }
                              placeholder="e.g., 300"
                              className="faber-input w-full px-3 py-1.5 text-sm"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] text-[#F5EDD8]/75">
                              Duration (months)
                            </label>
                            <input
                              type="number"
                              min="1"
                              max={CONTRACT_TOTAL_MONTHS}
                              step="1"
                              value={phase.months}
                              onChange={(e) =>
                                updateSchedulePhase(idx, "months", e.target.value)
                              }
                              placeholder="e.g., 3"
                              className="faber-input w-full px-3 py-1.5 text-sm"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => removeSchedulePhase(idx)}
                            title="Remove phase"
                            className="inline-flex h-9 items-center justify-center rounded-md border border-red-500/30 bg-red-950/30 px-2.5 text-red-300 hover:border-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}

              {/* Live 12-Month Summary Preview */}
              {liveScheduleSummary.hasAnySchedule && (
                <div className="mt-3 rounded-lg border border-[#C5A059]/25 bg-[#0A1628]/90 px-3.5 py-2.5 text-xs text-[#F5EDD8]/85">
                  <span className="font-label text-[9px] text-[#C5A059]">
                    Schedule Preview:
                  </span>{" "}
                  <span className="text-[#E6C888]">
                    {liveScheduleSummary.compactSummary}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Purity & Pricing */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#E6C888]">
                Fineness / Purity Range
              </label>
              <input
                type="text"
                value={purityRange}
                onChange={(e) => setPurityRange(e.target.value)}
                placeholder="e.g., 92–96%"
                className="faber-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#E6C888]">
                Pricing Basis
              </label>
              <input
                type="text"
                value={pricingBasis}
                onChange={(e) => setPricingBasis(e.target.value)}
                placeholder="LBMA minus 6% or On request"
                className="faber-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-[#C5A059]/30 bg-[#081326]/70 px-4 py-3 text-xs text-[#F5EDD8]/85">
            <input
              type="checkbox"
              checked={showPriceToBuyer}
              onChange={(e) => setShowPriceToBuyer(e.target.checked)}
              className="h-4 w-4 accent-[#D4AF37]"
            />
            <span>
              <strong className="text-[#E6C888]">Show price to buyer</strong>{" "}
              (when unchecked, pricing basis is hidden from the buyer summary and
              PDF as &ldquo;Confidential &mdash; disclosed upon consultation&rdquo;)
            </span>
          </label>

          {/* Confidential Seller Details */}
          <div className="rounded-xl border border-amber-500/40 bg-amber-950/15 p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-label flex items-center gap-2 text-[10px] text-amber-300">
                <Lock className="h-3.5 w-3.5" />
                Confidential Seller Identity &amp; Contact (Admin Only)
              </h3>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={savingPortfolio}
                  onClick={handleSaveAsSellerPortfolio}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#C5A059]/45 bg-[#0A1628] px-2.5 py-1 text-[11px] font-medium text-[#E6C888] transition-colors hover:border-[#D4AF37] hover:bg-[#C5A059]/15 disabled:opacity-50"
                >
                  {savingPortfolio ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <BookmarkPlus className="h-3 w-3 text-[#D4AF37]" />
                  )}
                  Save to Seller Portfolios
                </button>
                <span className="hidden text-[11px] text-amber-200/75 sm:inline">
                  Never exposed in buyer UI or PDF
                </span>
              </div>
            </div>

            {/* Seller Portfolio Auto-Fill Selector */}
            <div className="mb-4 rounded-lg border border-[#C5A059]/35 bg-[#0A1628]/80 p-3.5">
              <label
                htmlFor="seller-portfolio-select"
                className="font-label mb-2 flex items-center gap-1.5 text-[10px] text-[#E6C888]"
              >
                <Users className="h-3.5 w-3.5 text-[#D4AF37]" />
                Select Seller Portfolio (Auto-Fill)
              </label>
              <select
                id="seller-portfolio-select"
                value={selectedSellerId}
                onChange={(e) => applySellerPortfolio(e.target.value)}
                className="faber-input w-full px-3.5 py-2.5 text-sm"
              >
                <option value="">
                  {sellers.length > 0
                    ? "-- Choose a saved seller portfolio to auto-fill --"
                    : "-- No seller portfolios saved yet (enter manually or create in Seller Portfolios tab) --"}
                </option>
                {sellers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.sellerName} — {s.sellerContactName} ({s.sellerPhone})
                  </option>
                ))}
              </select>
              {portfolioNotice && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-300">
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  {portfolioNotice}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[#F5EDD8]/80">
                  Seller Entity / Company Name {isPublishing ? "*" : ""}
                </label>
                <input
                  type="text"
                  required={isPublishing}
                  value={sellerName}
                  onChange={(e) => setSellerName(e.target.value)}
                  placeholder="Confidential exporter entity"
                  className="faber-input w-full px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#F5EDD8]/80">
                  Seller Contact Person {isPublishing ? "*" : ""}
                </label>
                <input
                  type="text"
                  required={isPublishing}
                  value={sellerContactName}
                  onChange={(e) => setSellerContactName(e.target.value)}
                  placeholder="Direct mandate or director"
                  className="faber-input w-full px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#F5EDD8]/80">
                  Seller Phone / WhatsApp {isPublishing ? "*" : ""}
                </label>
                <input
                  type="text"
                  required={isPublishing}
                  value={sellerPhone}
                  onChange={(e) => setSellerPhone(e.target.value)}
                  placeholder="+233 ..."
                  className="faber-input w-full px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#F5EDD8]/80">
                  Seller Email
                </label>
                <input
                  type="email"
                  value={sellerEmail}
                  onChange={(e) => setSellerEmail(e.target.value)}
                  placeholder="exports@seller.com"
                  className="faber-input w-full px-3.5 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-[#F5EDD8]/80">
                  Seller Address / Vault Location
                </label>
                <input
                  type="text"
                  value={sellerAddress}
                  onChange={(e) => setSellerAddress(e.target.value)}
                  placeholder="City, region, licensed vault address..."
                  className="faber-input w-full px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <label className="mt-3.5 flex cursor-pointer items-center gap-2.5 text-xs text-[#F5EDD8]/70">
              <input
                type="checkbox"
                checked={publishSellerName}
                onChange={(e) => setPublishSellerName(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#D4AF37]"
              />
              Explicitly whitelist seller entity name for publication on buyer PDF
              (off by default; phone, email &amp; address remain strictly private)
            </label>
          </div>

          {/* Description, Terms & Documentation */}
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#E6C888]">
                Consignment Overview / Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe origin licensing, bar specifications, logistics cadence..."
                className="faber-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#E6C888]">
                Commercial Terms &amp; Transaction Procedures{" "}
                {isPublishing ? "*" : ""}
              </label>
              <textarea
                rows={4}
                required={isPublishing}
                value={termsAndConditions}
                onChange={(e) => setTermsAndConditions(e.target.value)}
                placeholder="Detail step-by-step assay, export, financial instrument, and settlement procedures..."
                className="faber-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            {/* Procedure PDF Attachment */}
            <div className="rounded-xl border border-[#C5A059]/30 bg-[#081326]/75 p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="procedure-pdf-upload"
                  className="font-label flex items-center gap-1.5 text-[10px] text-[#E6C888]"
                >
                  <FileText className="h-3.5 w-3.5 text-[#D4AF37]" />
                  Procedure PDF to Follow (Optional Attachment)
                </label>
                <span className="text-[11px] text-[#F5EDD8]/55">
                  PDF only &middot; Max 5 MB
                </span>
              </div>
              <p className="mb-3 text-xs text-[#F5EDD8]/65">
                Upload a procedure PDF for this offer. A clickable download link to this
                procedure PDF will automatically appear inside the buyer&rsquo;s downloaded
                Offer PDF and on the matched offer summary.
              </p>

              {/* Current uploaded PDF (when editing) */}
              {offer?.procedurePdfFilename && !removeProcedurePdf && !selectedProcedureFile && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/35 bg-emerald-950/25 px-3.5 py-2.5 text-xs">
                  <div className="flex min-w-0 items-center gap-2 text-emerald-200">
                    <FileText className="h-4 w-4 shrink-0 text-emerald-300" />
                    <span className="truncate font-medium">
                      {offer.procedurePdfFilename}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <a
                      href={`/api/offers/${offer.id}/procedure-pdf?preview=1`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded border border-emerald-400/40 px-2.5 py-1 text-[11px] text-emerald-200 hover:border-emerald-300"
                    >
                      Preview PDF
                    </a>
                    <button
                      type="button"
                      onClick={() => setRemoveProcedurePdf(true)}
                      className="inline-flex items-center gap-1 rounded border border-red-500/40 bg-red-950/30 px-2.5 py-1 text-[11px] text-red-200 hover:border-red-400"
                    >
                      <Trash2 className="h-3 w-3" />
                      Remove
                    </button>
                  </div>
                </div>
              )}

              {removeProcedurePdf && !selectedProcedureFile && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-400/40 bg-amber-950/25 px-3.5 py-2 text-xs text-amber-200">
                  <span>
                    Existing procedure PDF will be removed when you save.
                  </span>
                  <button
                    type="button"
                    onClick={() => setRemoveProcedurePdf(false)}
                    className="underline hover:text-[#FFD700]"
                  >
                    Undo
                  </button>
                </div>
              )}

              {/* Newly selected file ready to upload on save */}
              {selectedProcedureFile && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#C5A059]/15 px-3.5 py-2.5 text-xs">
                  <div className="flex min-w-0 items-center gap-2 text-[#FFF7E4]">
                    <FileText className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                    <span className="truncate font-medium">
                      {selectedProcedureFile.name}
                    </span>
                    <span className="shrink-0 text-[11px] text-[#E6C888]">
                      ({(selectedProcedureFile.size / 1024).toFixed(0)} KB &middot; uploads on save)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedProcedureFile(null)}
                    className="rounded border border-[#C5A059]/40 px-2 py-0.5 text-[11px] text-[#E6C888] hover:border-[#D4AF37]"
                  >
                    Clear
                  </button>
                </div>
              )}

              <label
                htmlFor="procedure-pdf-upload"
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#C5A059]/55 bg-[#0A1628] px-4 py-2.5 text-xs font-medium text-[#E6C888] transition-colors hover:border-[#D4AF37] hover:bg-[#0E2240]"
              >
                <Upload className="h-3.5 w-3.5 text-[#D4AF37]" />
                {selectedProcedureFile ||
                (offer?.procedurePdfFilename && !removeProcedurePdf)
                  ? "Replace Procedure PDF"
                  : "Upload Procedure PDF"}
                <input
                  id="procedure-pdf-upload"
                  type="file"
                  accept="application/pdf,.pdf"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (
                      file.type !== "application/pdf" &&
                      !file.name.toLowerCase().endsWith(".pdf")
                    ) {
                      setError("Please select a valid PDF (.pdf) file.");
                      e.target.value = "";
                      return;
                    }
                    if (file.size > 5 * 1024 * 1024) {
                      setError("Procedure PDF must be 5 MB or smaller.");
                      e.target.value = "";
                      return;
                    }
                    setError(null);
                    setRemoveProcedurePdf(false);
                    setSelectedProcedureFile(file);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>

            <div>
              <label className="font-label mb-2 block text-[10px] text-[#C5A059]">
                Documentation Available
              </label>
              <div className="flex flex-wrap gap-2">
                {DOCUMENTATION_OPTIONS.map((doc) => {
                  const selected = documentation.includes(doc);
                  return (
                    <button
                      key={doc}
                      type="button"
                      onClick={() =>
                        toggleInList(documentation, setDocumentation, doc)
                      }
                      className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
                        selected
                          ? "border-[#D4AF37] bg-[#C5A059]/25 text-[#FFF7E4]"
                          : "border-[#C5A059]/25 bg-[#0A1628] text-[#F5EDD8]/70 hover:border-[#C5A059]/60"
                      }`}
                    >
                      {doc}
                    </button>
                  );
                })}
                {documentation
                  .filter(
                    (d) =>
                      !(DOCUMENTATION_OPTIONS as readonly string[]).includes(d)
                  )
                  .map((customDoc) => (
                    <button
                      key={customDoc}
                      type="button"
                      onClick={() =>
                        setDocumentation(
                          documentation.filter((d) => d !== customDoc)
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-[#D4AF37] bg-[#C5A059]/25 px-2.5 py-1.5 text-xs text-[#FFF7E4]"
                    >
                      {customDoc}
                      <X className="h-3 w-3" />
                    </button>
                  ))}
              </div>
              <div className="mt-2.5 flex gap-2">
                <input
                  type="text"
                  value={customDocInput}
                  onChange={(e) => setCustomDocInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustomDoc();
                    }
                  }}
                  placeholder="Add custom document (e.g., Kimberley/Mining Certificate)..."
                  className="faber-input flex-1 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={addCustomDoc}
                  className="btn-gold-outline inline-flex items-center gap-1 rounded-md px-3 py-2 text-[11px]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex items-center justify-end gap-3 border-t border-[#C5A059]/25 pt-5">
            <button
              type="button"
              onClick={onClose}
              className="btn-gold-outline rounded-lg px-5 py-2.5 text-xs"
            >
              Cancel
            </button>
            <button
              id="save-offer-submit-btn"
              type="submit"
              disabled={saving}
              className="btn-gold-primary inline-flex items-center gap-2 rounded-lg px-6 py-2.5 text-xs"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {status === "DRAFT"
                ? "Save Draft"
                : status === "PUBLISHED"
                  ? isEditing
                    ? "Save & Publish"
                    : "Publish Offer"
                  : "Save Archived Offer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
