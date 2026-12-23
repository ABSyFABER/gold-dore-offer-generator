"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileCheck2,
  FileSignature,
  Globe2,
  Loader2,
  Lock,
  MapPin,
  RotateCcw,
  Scale,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  CIF_PROCEDURES,
  CUSTOM_FINANCIER_NOTE,
  DEFAULT_BOOKING_URL,
  DESTINATIONS,
  FOB_EXW_PAYMENT_OPTIONS,
  FOB_T1_NOTE,
  INCOTERMS,
  ORIGIN_COUNTRIES,
  TRANSACTION_ROLE_OPTIONS,
  formatSwiftInstruments,
  getCifProcedureShortLabel,
  getIncotermLabel,
  getQuantityScheduleSummary,
} from "@/lib/constants";
import type { ScoreBreakdown } from "@/lib/matching";
import type { PublicOfferDTO } from "@/lib/offers";
import { AccountPromptCard } from "./AccountPromptCard";
import {
  FollowUpRequestPanel,
  type QuoteTargetOffer,
} from "./FollowUpRequestPanel";

export interface RefineryOption {
  id: string;
  name: string;
  country: string;
}

interface MatchResponseItem {
  offer: PublicOfferDTO;
  breakdown: ScoreBreakdown;
}

interface MatchApiResponse {
  leadId: string;
  isMatched: boolean;
  bestScore: number;
  bookingUrl: string;
  bestMatch: MatchResponseItem | null;
  alternatives: MatchResponseItem[];
  error?: string;
  issues?: Array<{ path: string; message: string }>;
}

interface BuyerWizardProps {
  refineries: RefineryOption[];
}

interface WizardFormState {
  destination: string;
  customDestination: string;
  originCountry: string;
  incoterm: string;
  fcaRefinerySelect: string;
  fcaRefineryCustom: string;
  cifProcedure: string;
  customCifProcedure: string;
  fobExwPaymentPref: string;
  fobExwPaymentCustom: string;
  quantityKg: string;
  priceBasisNote: string;
  purityExpectation: string;
  timeline: string;
  remarks: string;
  transactionRole: string;
  buyerName: string;
  buyerCompany: string;
  buyerEmail: string;
  buyerGmail: string;
  buyerPhone: string;
}

const INITIAL_STATE: WizardFormState = {
  destination: "",
  customDestination: "",
  originCountry: "",
  incoterm: "",
  fcaRefinerySelect: "",
  fcaRefineryCustom: "",
  cifProcedure: "",
  customCifProcedure: "",
  fobExwPaymentPref: FOB_EXW_PAYMENT_OPTIONS[0],
  fobExwPaymentCustom: "",
  quantityKg: "",
  priceBasisNote: "",
  purityExpectation: "",
  timeline: "",
  remarks: "",
  transactionRole: "",
  buyerName: "",
  buyerCompany: "",
  buyerEmail: "",
  buyerGmail: "",
  buyerPhone: "",
};

const DESTINATION_NOTES: Record<string, string> = {
  UAE: "Dubai (DMCC / DXB)",
  EU: "Switzerland / European Hubs",
  "Hong Kong": "HKG Bullion Hub",
  Singapore: "SIN FreePort",
  USA: "North American Refineries",
  Other: "Specify Custom Hub",
};

export function BuyerWizard({ refineries }: BuyerWizardProps) {
  const [step, setStep] = useState<number>(1);
  const [form, setForm] = useState<WizardFormState>(INITIAL_STATE);
  const [stepError, setStepError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<MatchApiResponse | null>(null);
  const [showScoreDetails, setShowScoreDetails] = useState(false);
  const [quoteTargetOffer, setQuoteTargetOffer] =
    useState<QuoteTargetOffer | null>(null);

  const isLocalTerm =
    form.incoterm === "FCA" ||
    form.incoterm === "EXW" ||
    form.incoterm === "FOB";

  const step4Title = useMemo(() => {
    if (form.incoterm === "FCA") return "Refinery";
    if (form.incoterm === "CIF") return "Procedure";
    if (form.incoterm === "FOB" || form.incoterm === "EXW") return "Terms";
    return "Procedure";
  }, [form.incoterm]);

  const stepSequence = useMemo<
    Array<"incoterm" | "destination" | "origin" | "procedure" | "contact">
  >(() => {
    if (form.incoterm === "CIF") {
      return ["incoterm", "destination", "origin", "procedure", "contact"];
    }
    // FOB (incl. T1 Transfer in Transit Markets), FCA, EXW: 4 streamlined steps — Destination is not applicable
    return ["incoterm", "origin", "procedure", "contact"];
  }, [form.incoterm]);

  const totalSteps = stepSequence.length;
  const currentStepKind = stepSequence[step - 1] ?? "incoterm";

  const stepsMeta = useMemo(() => {
    return stepSequence.map((kind, idx) => {
      let label = "";
      if (kind === "incoterm") label = "Incoterm";
      else if (kind === "destination") label = "Destination";
      else if (kind === "origin")
        label = form.incoterm ? "Origin (Africa)" : "Market";
      else if (kind === "procedure") label = step4Title;
      else label = "Details & Contact";
      return { num: idx + 1, label };
    });
  }, [stepSequence, form.incoterm, step4Title]);

  const updateField = <K extends keyof WizardFormState>(
    key: K,
    value: WizardFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (stepError) setStepError(null);
  };

  const resolvedFcaRefinery =
    form.fcaRefinerySelect === "__CUSTOM__"
      ? form.fcaRefineryCustom.trim()
      : form.fcaRefinerySelect.trim();

  const resolvedFobExwPaymentPref =
    form.fobExwPaymentPref === "__CUSTOM__"
      ? form.fobExwPaymentCustom.trim()
      : form.fobExwPaymentPref;

  const validateCurrentStep = (): boolean => {
    setStepError(null);
    if (currentStepKind === "incoterm") {
      if (!form.incoterm) {
        setStepError("Please select the incoterm you are looking for.");
        return false;
      }
    } else if (currentStepKind === "destination") {
      if (!form.destination) {
        setStepError("Please select your destination market.");
        return false;
      }
      if (form.destination === "Other" && form.customDestination.trim().length < 2) {
        setStepError("Please specify your target destination market.");
        return false;
      }
    } else if (currentStepKind === "origin") {
      if (!form.originCountry) {
        setStepError("Please select the African origin market.");
        return false;
      }
    } else if (currentStepKind === "procedure") {
      if (form.incoterm === "FCA" && !resolvedFcaRefinery) {
        setStepError("Please choose a refinery or specify your refinery of choice.");
        return false;
      }
      if (form.incoterm === "CIF" && !form.cifProcedure) {
        setStepError("Please select your preferred CIF financial procedure.");
        return false;
      }
      if (
        form.incoterm === "CIF" &&
        form.cifProcedure === "CUSTOM" &&
        form.customCifProcedure.trim().length < 3
      ) {
        setStepError("Please enter your custom procedure preference.");
        return false;
      }
      if (
        (form.incoterm === "FOB" || form.incoterm === "EXW") &&
        form.fobExwPaymentPref === "__CUSTOM__" &&
        form.fobExwPaymentCustom.trim().length < 3
      ) {
        setStepError("Please enter your custom procedure or payment preference.");
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setStep((s) => Math.min(totalSteps, s + 1));
  };

  const handleBack = () => {
    setStepError(null);
    setStep((s) => Math.max(1, s - 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStepError(null);

    if (!form.transactionRole) {
      setStepError(
        "Please select your role in the transaction (Buyer, Mandate, or Facilitator)."
      );
      return;
    }
    if (form.buyerName.trim().length < 2) {
      setStepError("Please enter your full name.");
      return;
    }
    if (form.buyerCompany.trim().length < 2) {
      setStepError("Please enter your company or entity name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.buyerEmail.trim())) {
      setStepError("Please enter a valid corporate email address.");
      return;
    }
    if (
      form.buyerGmail.trim() !== "" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.buyerGmail.trim())
    ) {
      setStepError("Please enter a valid Gmail address (or leave it blank).");
      return;
    }
    if (!/^[+\d\s().-]{6,40}$/.test(form.buyerPhone.trim())) {
      setStepError("Please enter a valid phone or WhatsApp number.");
      return;
    }
    if (form.quantityKg.trim() !== "") {
      const q = Number(form.quantityKg);
      if (!Number.isFinite(q) || q <= 0 || q > 100000) {
        setStepError("Quantity must be a positive number up to 100,000 kg.");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const payload = {
        destination: isLocalTerm ? null : form.destination,
        customDestination:
          !isLocalTerm && form.destination === "Other"
            ? form.customDestination.trim()
            : null,
        originCountry: form.originCountry,
        incoterm: form.incoterm,
        fcaRefinery: form.incoterm === "FCA" ? resolvedFcaRefinery : null,
        cifProcedure: form.incoterm === "CIF" ? form.cifProcedure : null,
        customCifProcedure:
          form.incoterm === "CIF" && form.cifProcedure === "CUSTOM"
            ? form.customCifProcedure.trim()
            : null,
        fobExwPaymentPref:
          form.incoterm === "FOB" || form.incoterm === "EXW"
            ? resolvedFobExwPaymentPref
            : null,
        quantityKg: form.quantityKg.trim() ? Number(form.quantityKg) : null,
        priceBasisNote: form.priceBasisNote.trim() || null,
        purityExpectation: form.purityExpectation.trim() || null,
        timeline: form.timeline.trim() || null,
        remarks: form.remarks.trim() || null,
        transactionRole: form.transactionRole,
        buyerName: form.buyerName.trim(),
        buyerCompany: form.buyerCompany.trim(),
        buyerEmail: form.buyerEmail.trim(),
        buyerGmail: form.buyerGmail.trim() || null,
        buyerPhone: form.buyerPhone.trim(),
      };

      const res = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as MatchApiResponse;
      if (!res.ok) {
        const firstIssue = data.issues?.[0]?.message;
        setStepError(
          firstIssue || data.error || "Unable to evaluate your requirements."
        );
        return;
      }

      setResult(data);
      setShowScoreDetails(false);
      setQuoteTargetOffer(null);
    } catch {
      setStepError(
        "Network error while matching offers. Please try again momentarily."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetWizard = () => {
    setResult(null);
    setStep(1);
    setForm(INITIAL_STATE);
    setStepError(null);
    setQuoteTargetOffer(null);
  };

  // ---------------- RESULTS VIEW ----------------
  if (result) {
    const bookingUrl = result.bookingUrl || DEFAULT_BOOKING_URL;

    if (result.isMatched && result.bestMatch) {
      const { offer, breakdown } = result.bestMatch;
      const pdfDownloadUrl = `/api/offers/${offer.id}/pdf?leadId=${encodeURIComponent(
        result.leadId
      )}`;

      return (
        <div
          id="match-results"
          className="faber-panel animate-step-reveal rounded-2xl p-4 sm:p-8 lg:p-10"
        >
          {/* Green/Gold Success Banner */}
          <div className="mb-6 flex flex-col justify-between gap-4 rounded-xl border border-emerald-400/40 bg-emerald-950/35 p-4 sm:mb-8 sm:flex-row sm:items-center sm:p-5">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/60 bg-emerald-500/20 text-[#E6C888]">
                <CheckCircle2 className="h-5 w-5 text-emerald-300" />
              </div>
              <div className="min-w-0">
                <p className="font-label text-[11px] text-emerald-300">
                  Verified Supply Match Found
                </p>
                <h2 className="font-heading mt-1 text-xl font-bold text-[#F5EDD8] sm:text-3xl">
                  We found a matching offer for you.
                </h2>
                <p className="mt-1 text-sm text-[#F5EDD8]/75">
                  Reference{" "}
                  <span className="font-semibold text-[#E6C888]">
                    {offer.referenceCode}
                  </span>{" "}
                  scored{" "}
                  <span className="font-semibold text-emerald-300">
                    {breakdown.score}% compatibility
                  </span>{" "}
                  against your submitted purchase criteria.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-start sm:items-end">
              <div className="rounded-lg border border-[#D4AF37]/70 bg-[#0A1628] px-4 py-2 text-center">
                <p className="font-label text-[9px] text-[#C5A059]">
                  Match Fit Score
                </p>
                <p className="font-heading text-2xl font-bold text-[#E6C888]">
                  {breakdown.score}%
                </p>
              </div>
            </div>
          </div>

          {/* Primary Offer Summary Card (Confidentiality Preserved) */}
          <div className="rounded-xl border border-[#C5A059]/45 bg-[#081326]/90 p-4 sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#C5A059]/25 pb-4">
              <div>
                <p className="font-label text-[10px] text-[#C5A059]">
                  Gold Doré Supply Introduction
                </p>
                <h3 className="font-heading mt-1 text-xl font-bold text-[#F5EDD8]">
                  {offer.originCountry || "African"} Gold Doré &mdash;{" "}
                  {offer.referenceCode}
                </h3>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C5A059]/40 bg-[#0A192F] px-3 py-1 text-xs text-[#E6C888]">
                <Lock className="h-3.5 w-3.5 text-[#C5A059]" />
                Seller Identity Protected
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <SummaryCell
                label="Origin Country"
                value={offer.originCountry || "Disclosed upon consultation"}
              />
              <SummaryCell
                label="Approved Destinations"
                value={
                  offer.destinations.length > 0
                    ? offer.destinations
                        .map((d) =>
                          d === "Other" && offer.customDestination
                            ? `Other (${offer.customDestination})`
                            : d
                        )
                        .join(", ")
                    : "N/A (Origin / Local Settlement)"
                }
              />
              <SummaryCell
                label="Supported Incoterms"
                value={
                  offer.incoterms.length > 0
                    ? offer.incoterms.join(" / ")
                    : "Confirmed upon consultation"
                }
              />
              <SummaryCell
                label="Quantity Range"
                value={
                  offer.quantityMinKg > 0 && offer.quantityMaxKg > 0
                    ? `${offer.quantityMinKg.toLocaleString()} kg – ${offer.quantityMaxKg.toLocaleString()} kg`
                    : offer.quantityMinKg > 0
                      ? `Min ${offer.quantityMinKg.toLocaleString()} kg`
                      : offer.quantityMaxKg > 0
                        ? `Up to ${offer.quantityMaxKg.toLocaleString()} kg`
                        : "On request"
                }
              />
              <SummaryCell
                label="Fineness / Purity"
                value={offer.purityRange || "Upon assay"}
              />
              <SummaryCell
                label="Pricing Basis"
                value={
                  offer.showPriceToBuyer && offer.pricingBasis
                    ? offer.pricingBasis
                    : "Confidential — disclosed upon consultation"
                }
              />
            </div>

            {/* Procedures & Refineries Row */}
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              {offer.fcaRefineries.length > 0 && (
                <SummaryCell
                  label="Accepted FCA Refineries"
                  value={offer.fcaRefineries.join(", ")}
                />
              )}
              {offer.cifProcedures.length > 0 && (
                <SummaryCell
                  label="Supported CIF Procedures"
                  value={offer.cifProcedures
                    .map(getCifProcedureShortLabel)
                    .join(" · ")}
                />
              )}
              {offer.cifProcedures.includes("SBLC_DLC_BLOCKED_FUNDS") &&
                offer.swiftInstruments &&
                offer.swiftInstruments.length > 0 && (
                  <SummaryCell
                    label="Acceptable SWIFT Message Transfers"
                    value={formatSwiftInstruments(offer.swiftInstruments)}
                  />
                )}
              {offer.fobExwPaymentTerms && (
                <SummaryCell
                  label="FOB / EXW Payment Terms"
                  value={offer.fobExwPaymentTerms}
                />
              )}
              <SummaryCell label="Offer Validity" value={offer.validityText} />
            </div>

            {/* 12-Month Delivery Schedule */}
            {(() => {
              const sched = getQuantityScheduleSummary({
                trialQuantityKg: offer.trialQuantityKg,
                monthlyQuantityKg: offer.monthlyQuantityKg,
                quantitySchedule: offer.quantitySchedule,
              });
              if (!sched.hasAnySchedule) return null;
              return (
                <div className="mt-4 rounded-lg border border-[#C5A059]/30 bg-[#081326]/75 p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="font-label text-[10px] text-[#C5A059]">
                      12-Month Delivery Schedule
                    </p>
                    <span className="rounded bg-[#0A192F] px-2 py-0.5 text-[11px] font-medium text-[#E6C888]">
                      Total: {sched.totalVolumeKg.toLocaleString("en-US")} kg
                      {sched.totalMonths > 0
                        ? ` · ${sched.totalMonths} ${sched.totalMonths === 1 ? "month" : "months"}`
                        : ""}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {sched.lines.map((line) => (
                      <span
                        key={line}
                        className="rounded-md border border-[#C5A059]/25 bg-[#0A192F] px-2.5 py-1 text-xs text-[#F5EDD8]/90"
                      >
                        {line}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Documentation Pills */}
            {offer.documentation.length > 0 && (
              <div className="mt-5 border-t border-[#C5A059]/20 pt-4">
                <p className="font-label mb-2.5 text-[10px] text-[#C5A059]">
                  Verified Documentation Available
                </p>
                <div className="flex flex-wrap gap-2">
                  {offer.documentation.map((doc) => (
                    <span
                      key={doc}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#C5A059]/30 bg-[#0A192F] px-2.5 py-1 text-xs text-[#F5EDD8]/85"
                    >
                      <FileCheck2 className="h-3.5 w-3.5 text-[#C5A059]" />
                      {doc}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Expandable transparent scoring breakdown */}
            <div className="mt-5 border-t border-[#C5A059]/20 pt-4">
              <button
                type="button"
                onClick={() => setShowScoreDetails((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E6C888] hover:text-[#FFD700]"
              >
                {showScoreDetails ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
                {showScoreDetails
                  ? "Hide transparent scoring breakdown"
                  : "View transparent scoring breakdown"}
              </button>

              {showScoreDetails && (
                <div className="mt-3 rounded-lg border border-[#C5A059]/25 bg-[#0A1628]/80 p-4 text-xs">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    <ScorePill
                      label="Origin"
                      value={`${breakdown.originScore}/${breakdown.originMax}`}
                    />
                    <ScorePill
                      label="Destination"
                      value={
                        breakdown.destinationApplicable
                          ? `${breakdown.destinationScore}/${breakdown.destinationMax}`
                          : "N/A"
                      }
                    />
                    <ScorePill
                      label="Incoterm"
                      value={`${breakdown.incotermScore}/${breakdown.incotermMax}`}
                    />
                    <ScorePill
                      label="Procedure"
                      value={`${breakdown.procedureScore}/${breakdown.procedureMax}`}
                    />
                    <ScorePill
                      label="Qty Bonus"
                      value={`+${breakdown.quantityBonus}`}
                    />
                  </div>
                  <ul className="mt-3 space-y-1 text-[#F5EDD8]/75">
                    {breakdown.reasons.map((r, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C5A059]" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Primary & Secondary Action CTAs */}
            <div className="mt-7 flex flex-col gap-3">
              <a
                id="download-offer-pdf-btn"
                href={pdfDownloadUrl}
                className="btn-gold-primary flex w-full items-center justify-center gap-2.5 rounded-lg px-6 py-4 text-xs sm:text-sm"
              >
                <Download className="h-4 w-4" />
                Download Offer PDF ({offer.referenceCode})
              </a>

              {offer.procedurePdfFilename && (
                <a
                  id="download-procedure-pdf-btn"
                  href={`/api/offers/${offer.id}/procedure-pdf`}
                  className="btn-gold-outline flex w-full items-center justify-center gap-2.5 rounded-lg px-6 py-3.5 text-xs sm:text-sm"
                >
                  <FileCheck2 className="h-4 w-4 text-[#D4AF37]" />
                  <span className="truncate">
                    Download Procedure PDF ({offer.procedurePdfFilename})
                  </span>
                </a>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  id="request-quote-matched-btn"
                  type="button"
                  onClick={() =>
                    setQuoteTargetOffer({
                      id: offer.id,
                      referenceCode: offer.referenceCode,
                      originCountry: offer.originCountry,
                    })
                  }
                  className="btn-gold-outline flex w-full items-center justify-center gap-2.5 rounded-lg px-5 py-3.5 text-xs sm:text-sm"
                >
                  <FileSignature className="h-4 w-4 text-[#D4AF37]" />
                  Request a Formal Quote
                </button>

                <a
                  id="book-call-matched-btn"
                  href={bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold-outline flex w-full items-center justify-center gap-2.5 rounded-lg px-5 py-3.5 text-xs sm:text-sm"
                >
                  <Calendar className="h-4 w-4 text-[#D4AF37]" />
                  Book a call to discuss this offer
                </a>
              </div>
            </div>
          </div>

          {/* Inline Quote Request Panel (when buyer clicks Request a Quote on primary or alternative offer) */}
          {quoteTargetOffer && (
            <div className="mt-6">
              <FollowUpRequestPanel
                key={quoteTargetOffer.id}
                mode="QUOTE"
                leadId={result.leadId}
                offer={quoteTargetOffer}
                defaultQuantityKg={form.quantityKg}
                defaultPricing={form.priceBasisNote}
                defaultTimeline={form.timeline}
                onClose={() => setQuoteTargetOffer(null)}
              />
            </div>
          )}

          {/* Alternative Qualifying Matches (Top 1–3 >= 75%) */}
          {result.alternatives.length > 0 && (
            <div className="mt-8">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="font-label text-[10px] text-[#C5A059]">
                    Additional Qualifying Supply
                  </p>
                  <h3 className="font-heading mt-0.5 text-xl font-bold text-[#F5EDD8]">
                    Alternative Matches (&ge; 75% Fit)
                  </h3>
                </div>
                <span className="font-label text-[10px] text-[#E6C888]">
                  {result.alternatives.length}{" "}
                  {result.alternatives.length === 1 ? "Option" : "Options"}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {result.alternatives.map(({ offer: alt, breakdown: altBreak }) => (
                  <div
                    key={alt.id}
                    className="faber-card flex flex-col justify-between rounded-xl p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-[10px] text-[#C5A059]">
                          {alt.referenceCode}
                        </span>
                        <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                          {altBreak.score}% Match
                        </span>
                      </div>
                      <h4 className="font-heading mt-2 text-lg font-semibold text-[#F5EDD8]">
                        {alt.originCountry || "African Supply"}
                        {alt.destinations.length > 0 ? (
                          <> &rarr; {alt.destinations.join(", ")}</>
                        ) : (
                          " (Origin / Local)"
                        )}
                      </h4>
                      <dl className="mt-3 space-y-1.5 text-xs text-[#F5EDD8]/75">
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#F5EDD8]/55">Incoterms:</dt>
                          <dd className="font-medium text-[#E6C888]">
                            {alt.incoterms.length > 0
                              ? alt.incoterms.join(", ")
                              : "On request"}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#F5EDD8]/55">Quantity:</dt>
                          <dd>
                            {alt.quantityMinKg > 0 && alt.quantityMaxKg > 0
                              ? `${alt.quantityMinKg}–${alt.quantityMaxKg} kg`
                              : alt.quantityMinKg > 0
                                ? `Min ${alt.quantityMinKg} kg`
                                : alt.quantityMaxKg > 0
                                  ? `Up to ${alt.quantityMaxKg} kg`
                                  : "On request"}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#F5EDD8]/55">Purity:</dt>
                          <dd>{alt.purityRange || "Upon assay"}</dd>
                        </div>
                      </dl>
                    </div>

                    <div className="mt-5 flex flex-col gap-2">
                      <a
                        href={`/api/offers/${alt.id}/pdf?leadId=${encodeURIComponent(
                          result.leadId
                        )}`}
                        className="btn-gold-outline inline-flex w-full items-center justify-center gap-2 rounded-md px-3 py-2.5 text-[11px]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download PDF
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          setQuoteTargetOffer({
                            id: alt.id,
                            referenceCode: alt.referenceCode,
                            originCountry: alt.originCountry,
                          })
                        }
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-[#C5A059]/30 bg-[#0A1628]/80 px-3 py-2 text-[11px] font-medium text-[#E6C888] transition-colors hover:border-[#D4AF37] hover:bg-[#C5A059]/15"
                      >
                        <FileSignature className="h-3.5 w-3.5 text-[#D4AF37]" />
                        Request Quote
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Account creation prompt for ongoing offer alerts (triggered when matched too) */}
          <div className="mt-8">
            <AccountPromptCard
              isMatched={true}
              leadId={result.leadId}
              defaultName={form.buyerName}
              defaultEmail={form.buyerEmail}
              defaultGmail={form.buyerGmail}
              defaultRole={form.transactionRole}
              defaultCompany={form.buyerCompany}
              defaultWhatsapp={form.buyerPhone}
              defaultIncoterm={form.incoterm}
              defaultOriginCountry={form.originCountry}
              defaultDestination={isLocalTerm ? undefined : form.destination}
            />
          </div>

          <div className="mt-8 flex justify-end border-t border-[#C5A059]/20 pt-5">
            <button
              type="button"
              onClick={resetWizard}
              className="inline-flex items-center gap-2 text-xs font-medium text-[#F5EDD8]/70 transition-colors hover:text-[#E6C888]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Submit Another Requirement
            </button>
          </div>
        </div>
      );
    }

    // ---------------- UNMATCHED (< 75%) BOOK-A-CALL STATE ----------------
    return (
      <div
        id="unmatched-results"
        className="faber-panel animate-step-reveal space-y-6 rounded-2xl p-4 sm:p-8 lg:p-10"
      >
        <div className="rounded-xl border border-[#D4AF37]/55 bg-gradient-to-br from-[#0D213F]/95 via-[#0A192F]/95 to-[#1B170A]/80 p-4 sm:p-7">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#E6C888] sm:h-12 sm:w-12">
              <Calendar className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-label text-[10px] text-amber-300 sm:text-[11px]">
                No Immediate Match Found &middot; Sourcing Desk Notified
              </p>
              <h2 className="font-heading mt-1 text-xl font-bold text-[#F5EDD8] sm:text-3xl">
                Please book a call with our desk.
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#F5EDD8]/85">
                None of our currently published consignments reached the 75%
                compatibility threshold for your exact criteria, and our team has
                been notified of your requirement. Book a private consultation
                call so we can structure or source a matching Gold Doré
                consignment directly through our vetted African supply network.
              </p>
            </div>
          </div>

          {/* Primary Book a Call Prompt */}
          <div className="mt-6 rounded-xl border border-[#D4AF37]/45 bg-[#081326]/90 p-4 sm:p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="font-label text-[10px] text-[#E6C888]">
                  Recommended Next Step
                </p>
                <p className="mt-1 text-sm font-medium text-[#F5EDD8]">
                  Schedule a 1-on-1 sourcing call with A-B-Sy FABER Consulting
                </p>
                <p className="mt-0.5 text-xs text-[#F5EDD8]/65">
                  Direct off-market sourcing review &middot; Instant calendar
                  confirmation
                </p>
              </div>
              <a
                id="book-call-unmatched-btn"
                href={bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-gold-primary inline-flex w-full shrink-0 items-center justify-center gap-2.5 rounded-lg px-6 py-4 text-xs sm:w-auto sm:text-sm"
              >
                <Calendar className="h-4 w-4 shrink-0" />
                Book a Consultation Call
                <ArrowRight className="h-4 w-4 shrink-0" />
              </a>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 rounded-lg border border-[#C5A059]/25 bg-[#0A1628]/80 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCell label="Incoterm" value={form.incoterm} />
            <SummaryCell label="Origin Market" value={form.originCountry} />
            <SummaryCell
              label="Destination Market"
              value={
                isLocalTerm
                  ? form.incoterm === "FOB"
                    ? "N/A (FOB / T1 Transit)"
                    : "N/A (Local Settlement)"
                  : form.destination === "Other"
                    ? `Other (${form.customDestination})`
                    : form.destination
              }
            />
            <SummaryCell
              label="Best Current Fit"
              value={`${result.bestScore}% (Threshold: 75%)`}
            />
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={resetWizard}
              className="btn-gold-outline inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:w-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Adjust Search Criteria
            </button>
          </div>
        </div>

        {/* Account creation prompt for automatic notifications when matching offers arrive */}
        <AccountPromptCard
          isMatched={false}
          leadId={result.leadId}
          defaultName={form.buyerName}
          defaultEmail={form.buyerEmail}
          defaultGmail={form.buyerGmail}
          defaultRole={form.transactionRole}
          defaultCompany={form.buyerCompany}
          defaultWhatsapp={form.buyerPhone}
          defaultIncoterm={form.incoterm}
          defaultOriginCountry={form.originCountry}
          defaultDestination={isLocalTerm ? undefined : form.destination}
        />

        <div className="flex items-center gap-3 pt-1">
          <div className="h-px flex-1 bg-[#C5A059]/25" />
          <span className="font-label text-center text-[10px] text-[#C5A059]">
            Or Share Additional Specifications Below
          </span>
          <div className="h-px flex-1 bg-[#C5A059]/25" />
        </div>

        {/* Inline Tailored Offer Request Form */}
        <FollowUpRequestPanel
          mode="TAILORED_OFFER"
          leadId={result.leadId}
          bookingUrl={bookingUrl}
          defaultQuantityKg={form.quantityKg}
          defaultPricing={form.priceBasisNote}
          defaultTimeline={form.timeline}
        />
      </div>
    );
  }

  // ---------------- WIZARD FORM VIEW ----------------
  return (
    <div
      id="requirement-wizard"
      className="faber-panel scroll-mt-24 rounded-2xl p-4 sm:p-8 lg:p-9"
    >
      {/* Progress Bar */}
      <div className="mb-6 sm:mb-8">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="font-label text-[10px] text-[#C5A059] sm:text-[11px]">
            Buyer Requirement Wizard
          </span>
          <span className="font-label shrink-0 whitespace-nowrap text-[10px] text-[#E6C888] sm:text-[11px]">
            Step {step} of {totalSteps}
          </span>
        </div>

        <ol
          className={`grid gap-2 ${
            totalSteps === 4 ? "grid-cols-4" : "grid-cols-5"
          }`}
        >
          {stepsMeta.map((s) => {
            const isActive = s.num === step;
            const isComplete = s.num < step;
            return (
              <li key={s.num} className="flex flex-col gap-1.5">
                <button
                  type="button"
                  disabled={s.num > step}
                  onClick={() => s.num < step && setStep(s.num)}
                  className={`h-1.5 w-full rounded-full transition-all ${
                    isComplete
                      ? "bg-[#D4AF37] cursor-pointer"
                      : isActive
                        ? "bg-gradient-to-r from-[#C5A059] to-[#FFD700]"
                        : "bg-[#C5A059]/20 cursor-default"
                  }`}
                  aria-label={`Step ${s.num}: ${s.label}`}
                />
                <span
                  className={`hidden text-[10px] font-label truncate sm:block ${
                    isActive
                      ? "text-[#E6C888]"
                      : isComplete
                        ? "text-[#C5A059]/90"
                        : "text-[#F5EDD8]/40"
                  }`}
                >
                  {s.num}. {s.label}
                </span>
              </li>
            );
          })}
        </ol>

        <p className="font-label mt-2 text-[10px] text-[#E6C888] sm:hidden">
          {stepsMeta[step - 1]?.num}. {stepsMeta[step - 1]?.label}
        </p>
      </div>

      {/* Inline Validation Error */}
      {stepError && (
        <div
          role="alert"
          className="mb-6 flex items-center gap-2.5 rounded-lg border border-amber-400/50 bg-amber-950/40 px-4 py-3 text-sm text-amber-200"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
          <span>{stepError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        {/* STEP 1: PREFERRED INCOTERM */}
        {currentStepKind === "incoterm" && (
          <div key="step-incoterm" className="animate-step-reveal">
            <div className="mb-5 sm:mb-6">
              <p className="font-label text-[10px] text-[#C5A059]">
                Step 1 &middot; Trade Structure (
                {form.incoterm === "CIF"
                  ? "25"
                  : form.incoterm === "FCA"
                    ? "35"
                    : "40"}{" "}
                pts weight)
              </p>
              <h2 className="font-heading mt-1 text-xl font-bold leading-snug text-[#F5EDD8] sm:text-3xl">
                Which incoterms are you looking for?
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#F5EDD8]/70 sm:text-sm">
                CIF asks for your destination market first and keeps the African
                origin market for export procedures. FOB (including T1 Transfer in
                Transit Markets), FCA, and EXW focus directly on the African origin
                market &mdash; no destination market required.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {INCOTERMS.map((term) => {
                const selected = form.incoterm === term.code;
                return (
                  <button
                    key={term.code}
                    id={`incoterm-${term.code.toLowerCase()}`}
                    type="button"
                    onClick={() => {
                      updateField("incoterm", term.code);
                      // Clear irrelevant conditional fields on switch
                      if (term.code !== "FCA") {
                        updateField("fcaRefinerySelect", "");
                        updateField("fcaRefineryCustom", "");
                      }
                      if (term.code !== "CIF") {
                        updateField("cifProcedure", "");
                        updateField("customCifProcedure", "");
                        updateField("destination", "");
                        updateField("customDestination", "");
                      }
                      if (term.code !== "FOB" && term.code !== "EXW") {
                        updateField("fobExwPaymentCustom", "");
                      }
                    }}
                    className={`faber-card flex flex-col justify-between rounded-xl p-5 text-left ${
                      selected ? "faber-card-selected" : ""
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center rounded border border-[#C5A059]/50 bg-[#0A1628] px-2.5 py-1 font-label text-xs text-[#E6C888]">
                          {term.code}
                        </span>
                        {selected && (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#D4AF37] text-[#0A1628]">
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          </span>
                        )}
                      </div>
                      <h3 className="font-heading mt-3 text-lg font-semibold text-[#F5EDD8]">
                        {term.shortLabel}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#F5EDD8]/70">
                        {term.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* DESTINATION MARKET (Step 2 for CIF) */}
        {currentStepKind === "destination" && (
          <div key={`step-destination-${step}`} className="animate-step-reveal">
            <div className="mb-6">
              <p className="font-label text-[10px] text-[#C5A059]">
                Step {step} &middot; Destination Market (30 pts weight)
              </p>
              <h2 className="font-heading mt-1 text-2xl font-bold text-[#F5EDD8] sm:text-3xl">
                Select your destination market
              </h2>
              <p className="mt-1.5 text-sm text-[#F5EDD8]/70">
                Select the jurisdiction where you intend to import, clear, or settle
                the Gold Doré consignment.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {DESTINATIONS.map((dest) => {
                const selected = form.destination === dest;
                return (
                  <button
                    key={dest}
                    id={`dest-${dest.toLowerCase().replace(/\s+/g, "-")}`}
                    type="button"
                    onClick={() => updateField("destination", dest)}
                    className={`faber-card flex items-center justify-between rounded-xl p-4 text-left ${
                      selected ? "faber-card-selected" : ""
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                          selected
                            ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#FFD700]"
                            : "border-[#C5A059]/30 bg-[#0A1628] text-[#C5A059]"
                        }`}
                      >
                        <Globe2 className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="font-heading text-base font-semibold text-[#F5EDD8]">
                          {dest}
                        </p>
                        <p className="text-xs text-[#F5EDD8]/55">
                          {DESTINATION_NOTES[dest]}
                        </p>
                      </div>
                    </div>
                    {selected && (
                      <Check className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                    )}
                  </button>
                );
              })}
            </div>

            {form.destination === "Other" && (
              <div className="animate-step-reveal mt-5">
                <label
                  htmlFor="custom-destination-input"
                  className="font-label mb-2 block text-[11px] text-[#E6C888]"
                >
                  Specify Destination Market *
                </label>
                <input
                  id="custom-destination-input"
                  type="text"
                  value={form.customDestination}
                  onChange={(e) =>
                    updateField("customDestination", e.target.value)
                  }
                  placeholder="e.g., Switzerland, Turkey, India, South Africa..."
                  className="faber-input w-full px-4 py-3 text-sm"
                />
              </div>
            )}
          </div>
        )}

        {/* ORIGIN MARKET — AFRICAN MARKETS (Step 2 for FCA/EXW/FOB, Step 3 for CIF) */}
        {currentStepKind === "origin" && (
          <div key={`step-origin-${step}`} className="animate-step-reveal">
            <div className="mb-6">
              <p className="font-label text-[10px] text-[#C5A059]">
                Step {step} &middot; Origin Market &mdash; African Markets (
                {form.incoterm === "CIF"
                  ? "15"
                  : form.incoterm === "FCA"
                    ? "35"
                    : "45"}{" "}
                pts weight)
              </p>
              <h2 className="font-heading mt-1 text-2xl font-bold text-[#F5EDD8] sm:text-3xl">
                Select your preferred origin market (African Markets)
              </h2>
              <p className="mt-1.5 text-sm text-[#F5EDD8]/70">
                {form.incoterm === "CIF"
                  ? "Origin preference helps rank CIF offers once your destination and procedure match."
                  : "Choose the African sourcing origin covered by the Gold Processing Taskforce supply corridor."}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
              {ORIGIN_COUNTRIES.map((country) => {
                const selected = form.originCountry === country;
                return (
                  <button
                    key={country}
                    id={`origin-${country.toLowerCase().replace(/\s+/g, "-")}`}
                    type="button"
                    onClick={() => updateField("originCountry", country)}
                    className={`faber-card flex flex-col justify-between rounded-xl p-3.5 text-left sm:p-4 ${
                      selected ? "faber-card-selected" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <MapPin
                        className={`h-4 w-4 ${
                          selected ? "text-[#FFD700]" : "text-[#C5A059]/80"
                        }`}
                      />
                      {selected && <Check className="h-4 w-4 text-[#D4AF37]" />}
                    </div>
                    <p className="font-heading mt-2.5 text-sm font-semibold text-[#F5EDD8] sm:mt-3 sm:text-base">
                      {country}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* CONDITIONAL PROCEDURE / REFINERY (Step 3 for FCA/EXW/FOB, Step 4 for CIF) */}
        {currentStepKind === "procedure" && (
          <div
            key={`step-proc-${step}-${form.incoterm}`}
            className="animate-step-reveal"
          >
            {form.incoterm === "FCA" && (
              <div>
                <div className="mb-6">
                  <p className="font-label text-[10px] text-[#C5A059]">
                    Step {step} &middot; FCA Cash &amp; Carry Detail (30 pts weight)
                  </p>
                  <h2 className="font-heading mt-1 text-2xl font-bold text-[#F5EDD8] sm:text-3xl">
                    Select your Refinery of Choice
                  </h2>
                  <p className="mt-1.5 text-sm text-[#F5EDD8]/70">
                    Choose an accredited refinery where final fire assay and
                    settlement will take place, or specify another licensed facility.
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="fca-refinery-select"
                      className="font-label mb-2 block text-[11px] text-[#E6C888]"
                    >
                      Refinery of Choice *
                    </label>
                    <select
                      id="fca-refinery-select"
                      value={form.fcaRefinerySelect}
                      onChange={(e) =>
                        updateField("fcaRefinerySelect", e.target.value)
                      }
                      className="faber-input w-full px-4 py-3.5 text-sm"
                    >
                      <option value="">-- Select a refinery --</option>
                      {refineries.map((ref) => (
                        <option key={ref.id} value={ref.name}>
                          {ref.name} ({ref.country})
                        </option>
                      ))}
                      <option value="__CUSTOM__">
                        Other Refinery (Specify manually)
                      </option>
                    </select>
                  </div>

                  {/* Quick-pick chips for top UAE/Ghana refineries */}
                  <div>
                    <p className="mb-2 text-xs text-[#F5EDD8]/55">
                      Quick select frequent Taskforce refineries:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {refineries.slice(0, 6).map((ref) => {
                        const active = form.fcaRefinerySelect === ref.name;
                        return (
                          <button
                            key={ref.id}
                            type="button"
                            onClick={() =>
                              updateField("fcaRefinerySelect", ref.name)
                            }
                            className={`rounded-md border px-3 py-1.5 text-xs transition-colors ${
                              active
                                ? "border-[#D4AF37] bg-[#C5A059]/25 text-[#FFF7E4]"
                                : "border-[#C5A059]/30 bg-[#0A1628] text-[#F5EDD8]/75 hover:border-[#C5A059]/65"
                            }`}
                          >
                            {ref.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {form.fcaRefinerySelect === "__CUSTOM__" && (
                    <div className="animate-step-reveal pt-2">
                      <label
                        htmlFor="fca-refinery-custom"
                        className="font-label mb-2 block text-[11px] text-[#E6C888]"
                      >
                        Specify Refinery Name &amp; City *
                      </label>
                      <input
                        id="fca-refinery-custom"
                        type="text"
                        value={form.fcaRefineryCustom}
                        onChange={(e) =>
                          updateField("fcaRefineryCustom", e.target.value)
                        }
                        placeholder="e.g., Istanbul Gold Refinery, MKS PAMP..."
                        className="faber-input w-full px-4 py-3 text-sm"
                      />
                    </div>
                  )}

                  <div className="rounded-lg border border-[#C5A059]/30 bg-[#081326]/75 px-4 py-3 text-xs text-[#F5EDD8]/80">
                    <span className="font-semibold text-[#E6C888]">
                      Note:
                    </span>{" "}
                    {CUSTOM_FINANCIER_NOTE}
                  </div>
                </div>
              </div>
            )}

            {form.incoterm === "CIF" && (
              <div>
                <div className="mb-6">
                  <p className="font-label text-[10px] text-[#C5A059]">
                    Step {step} &middot; CIF Financial Procedure (30 pts weight)
                  </p>
                  <h2 className="font-heading mt-1 text-2xl font-bold text-[#F5EDD8] sm:text-3xl">
                    Select your Procedure of Choice
                  </h2>
                  <p className="mt-1.5 text-sm text-[#F5EDD8]/70">
                    Choose the CIF security &amp; settlement structure your desk is
                    prepared to execute, or enter a custom procedure preference below.
                  </p>
                </div>

                <div className="space-y-3.5">
                  {CIF_PROCEDURES.map((proc, index) => {
                    const selected = form.cifProcedure === proc.code;
                    return (
                      <button
                        key={proc.code}
                        id={`cif-${proc.code.toLowerCase()}`}
                        type="button"
                        onClick={() => updateField("cifProcedure", proc.code)}
                        className={`faber-card flex w-full items-start justify-between gap-4 rounded-xl p-5 text-left ${
                          selected ? "faber-card-selected" : ""
                        }`}
                      >
                        <div className="flex items-start gap-3.5">
                          <span
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-label text-xs ${
                              selected
                                ? "border-[#D4AF37] bg-[#D4AF37] text-[#0A1628]"
                                : "border-[#C5A059]/45 bg-[#0A1628] text-[#C5A059]"
                            }`}
                          >
                            {index + 1}
                          </span>
                          <div>
                            <h3 className="font-heading text-lg font-semibold text-[#F5EDD8]">
                              {proc.label}
                            </h3>
                            <p className="mt-1 text-xs leading-relaxed text-[#F5EDD8]/75">
                              {proc.description}
                            </p>
                          </div>
                        </div>
                        {selected && (
                          <Check className="mt-1 h-5 w-5 shrink-0 text-[#D4AF37]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {form.cifProcedure === "CUSTOM" && (
                  <div className="animate-step-reveal mt-5 rounded-xl border border-[#D4AF37]/45 bg-[#081326]/90 p-5">
                    <label
                      htmlFor="custom-cif-procedure-input"
                      className="font-label mb-2 block text-[11px] text-[#E6C888]"
                    >
                      Specify Your Custom Procedure Preference *
                    </label>
                    <textarea
                      id="custom-cif-procedure-input"
                      rows={3}
                      maxLength={300}
                      value={form.customCifProcedure}
                      onChange={(e) =>
                        updateField("customCifProcedure", e.target.value)
                      }
                      placeholder="e.g., Financier-backed trade credit, escrowed MT103 after final refinery assay, bank-to-bank DLC with specific terms..."
                      className="faber-input w-full px-4 py-3 text-sm"
                    />
                    <p className="mt-1.5 text-xs text-[#F5EDD8]/60">
                      Describe your preferred settlement, banking, or financier structure
                      (max 300 characters).
                    </p>
                  </div>
                )}

                <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#C5A059]/40 bg-[#081326]/85 p-4">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#D4AF37]" />
                  <div className="text-xs leading-relaxed text-[#F5EDD8]/80">
                    <p className="font-semibold text-[#E6C888]">
                      {CUSTOM_FINANCIER_NOTE}
                    </p>
                    <p className="mt-0.5 text-[#F5EDD8]/65">
                      If you require a tailored trade-finance or financier-backed CIF
                      arrangement, select &ldquo;Custom Procedure Preference&rdquo; above
                      or discuss your structure directly on a scheduled consultation call.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {(form.incoterm === "FOB" || form.incoterm === "EXW") && (
              <div>
                <div className="mb-6">
                  <p className="font-label text-[10px] text-[#C5A059]">
                    Step {step} &middot; {form.incoterm} Settlement Compatibility
                    (15 pts weight)
                  </p>
                  <h2 className="font-heading mt-1 text-2xl font-bold text-[#F5EDD8] sm:text-3xl">
                    No conditional procedure required for {form.incoterm}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#F5EDD8]/70">
                    {getIncotermLabel(form.incoterm)} consignments are matched
                    against each offer&apos;s stated export and assay payment terms.
                  </p>
                </div>

                {form.incoterm === "FOB" && (
                  <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#D4AF37]/45 bg-[#081326]/90 p-4">
                    <Globe2 className="mt-0.5 h-5 w-5 shrink-0 text-[#D4AF37]" />
                    <div className="text-xs leading-relaxed text-[#F5EDD8]/85">
                      <p className="font-semibold text-[#E6C888]">
                        FOB &mdash; T1 Transfer in Transit Markets
                      </p>
                      <p className="mt-0.5 text-[#F5EDD8]/70">
                        {FOB_T1_NOTE}
                      </p>
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-[#C5A059]/35 bg-[#081326]/90 p-5">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#D4AF37]" />
                    <div className="text-sm text-[#F5EDD8]/80">
                      <p className="font-medium text-[#E6C888]">
                        Standard Assay &amp; Settlement Verification
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#F5EDD8]/70">
                        You may leave the settlement preference on Standard to match
                        all compatible seller terms, or specify a custom procedure
                        preference below.{" "}
                        <span className="font-medium text-[#E6C888]">
                          {CUSTOM_FINANCIER_NOTE}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <label
                      htmlFor="fob-exw-payment-pref"
                      className="font-label mb-2 block text-[11px] text-[#E6C888]"
                    >
                      Optional Procedure / Payment Terms Preference
                    </label>
                    <select
                      id="fob-exw-payment-pref"
                      value={form.fobExwPaymentPref}
                      onChange={(e) =>
                        updateField("fobExwPaymentPref", e.target.value)
                      }
                      className="faber-input w-full px-4 py-3 text-sm"
                    >
                      {FOB_EXW_PAYMENT_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                      <option value="__CUSTOM__">
                        Custom Procedure / Payment Preference (Specify manually)
                      </option>
                    </select>
                  </div>

                  {form.fobExwPaymentPref === "__CUSTOM__" && (
                    <div className="animate-step-reveal mt-4">
                      <label
                        htmlFor="fob-exw-payment-custom"
                        className="font-label mb-2 block text-[11px] text-[#E6C888]"
                      >
                        Specify Custom Procedure / Payment Preference *
                      </label>
                      <input
                        id="fob-exw-payment-custom"
                        type="text"
                        maxLength={300}
                        value={form.fobExwPaymentCustom}
                        onChange={(e) =>
                          updateField("fobExwPaymentCustom", e.target.value)
                        }
                        placeholder="e.g., Custom financier-backed escrow, staged assay settlement..."
                        className="faber-input w-full px-4 py-3 text-sm"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* FINAL STEP: OPTIONAL CONTEXT & LEAD CAPTURE */}
        {currentStepKind === "contact" && (
          <div key="step-contact" className="animate-step-reveal space-y-8">
            <div>
              <p className="font-label text-[10px] text-[#C5A059]">
                Step {step} &middot; Final Details &amp; Offer Generation
              </p>
              <h2 className="font-heading mt-1 text-2xl font-bold text-[#F5EDD8] sm:text-3xl">
                Optional specifications &amp; your contact details
              </h2>
              <p className="mt-1.5 text-sm text-[#F5EDD8]/70">
                Quantity helps break ties across multiple matching offers. Enter your
                contact details to generate and download your branded offer PDF.
              </p>
            </div>

            {/* Summary strip of choices so far */}
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#C5A059]/25 bg-[#081326]/70 px-4 py-3 text-xs text-[#F5EDD8]/80">
              <span className="font-label text-[10px] text-[#C5A059]">
                Selected:
              </span>
              <span className="rounded bg-[#0A192F] px-2 py-0.5 text-[#E6C888]">
                {form.incoterm}
              </span>
              <span className="rounded bg-[#0A192F] px-2 py-0.5 text-[#E6C888]">
                {isLocalTerm ? (
                  <>Origin: {form.originCountry}</>
                ) : (
                  <>
                    {form.originCountry} &rarr;{" "}
                    {form.destination === "Other"
                      ? form.customDestination
                      : form.destination}
                  </>
                )}
              </span>
              {form.incoterm === "FCA" && resolvedFcaRefinery && (
                <span className="rounded bg-[#0A192F] px-2 py-0.5 text-[#E6C888]">
                  {resolvedFcaRefinery}
                </span>
              )}
              {form.incoterm === "CIF" && form.cifProcedure && (
                <span className="rounded bg-[#0A192F] px-2 py-0.5 text-[#E6C888]">
                  {form.cifProcedure === "CUSTOM" && form.customCifProcedure.trim()
                    ? `Custom: ${form.customCifProcedure.trim()}`
                    : getCifProcedureShortLabel(form.cifProcedure)}
                </span>
              )}
              {(form.incoterm === "FOB" || form.incoterm === "EXW") &&
                form.fobExwPaymentPref === "__CUSTOM__" &&
                form.fobExwPaymentCustom.trim() && (
                  <span className="rounded bg-[#0A192F] px-2 py-0.5 text-[#E6C888]">
                    Custom: {form.fobExwPaymentCustom.trim()}
                  </span>
                )}
            </div>

            {/* Optional Filters Section */}
            <div className="rounded-xl border border-[#C5A059]/25 bg-[#081326]/65 p-5">
              <h3 className="font-label mb-4 flex items-center gap-2 text-[11px] text-[#C5A059]">
                <Scale className="h-3.5 w-3.5" />
                Optional Consignment Filters &amp; Notes
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="quantity-kg-input"
                    className="mb-1.5 block text-xs font-medium text-[#F5EDD8]/80"
                  >
                    Quantity Desired (kg)
                  </label>
                  <input
                    id="quantity-kg-input"
                    type="number"
                    min="1"
                    max="100000"
                    step="any"
                    value={form.quantityKg}
                    onChange={(e) => updateField("quantityKg", e.target.value)}
                    placeholder="e.g., 50 or 200"
                    className="faber-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="purity-input"
                    className="mb-1.5 block text-xs font-medium text-[#F5EDD8]/80"
                  >
                    Purity / Fineness Expectation
                  </label>
                  <input
                    id="purity-input"
                    type="text"
                    value={form.purityExpectation}
                    onChange={(e) =>
                      updateField("purityExpectation", e.target.value)
                    }
                    placeholder="e.g., 94%+ (22K+)"
                    className="faber-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="price-basis-input"
                    className="mb-1.5 block text-xs font-medium text-[#F5EDD8]/80"
                  >
                    Price Basis Note
                  </label>
                  <input
                    id="price-basis-input"
                    type="text"
                    value={form.priceBasisNote}
                    onChange={(e) =>
                      updateField("priceBasisNote", e.target.value)
                    }
                    placeholder="e.g., LBMA minus 6% Net"
                    className="faber-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="timeline-input"
                    className="mb-1.5 block text-xs font-medium text-[#F5EDD8]/80"
                  >
                    Target Timeline
                  </label>
                  <input
                    id="timeline-input"
                    type="text"
                    value={form.timeline}
                    onChange={(e) => updateField("timeline", e.target.value)}
                    placeholder="e.g., Immediate trial, monthly contract"
                    className="faber-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
              <div className="mt-4">
                <label
                  htmlFor="remarks-input"
                  className="mb-1.5 block text-xs font-medium text-[#F5EDD8]/80"
                >
                  Additional Remarks
                </label>
                <textarea
                  id="remarks-input"
                  rows={2}
                  value={form.remarks}
                  onChange={(e) => updateField("remarks", e.target.value)}
                  placeholder="Any specific compliance, assay, or logistics requirements..."
                  className="faber-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            {/* Required Contact Details Section */}
            <div className="rounded-xl border border-[#C5A059]/45 bg-[#081326]/90 p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-label flex items-center gap-2 text-[11px] text-[#E6C888]">
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                  Contact Details (Required)
                </h3>
                <span className="text-[11px] text-[#F5EDD8]/55">
                  Strictly confidential
                </span>
              </div>

              {/* Role in the Transaction */}
              <div className="mb-5">
                <p className="mb-2 block text-xs font-medium text-[#F5EDD8]/85">
                  Your Role in the Transaction *
                </p>
                <div
                  role="radiogroup"
                  aria-label="Your role in the transaction"
                  className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
                >
                  {TRANSACTION_ROLE_OPTIONS.map((role) => {
                    const selected = form.transactionRole === role.value;
                    return (
                      <button
                        key={role.value}
                        id={`role-${role.value.toLowerCase()}`}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => updateField("transactionRole", role.value)}
                        className={`faber-card flex items-center justify-between rounded-lg px-3.5 py-3 text-left transition-all ${
                          selected ? "faber-card-selected" : ""
                        }`}
                      >
                        <div>
                          <p className="font-heading text-sm font-semibold text-[#F5EDD8]">
                            {role.label}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#F5EDD8]/60">
                            {role.subtitle}
                          </p>
                        </div>
                        {selected && (
                          <Check className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="buyer-name-input"
                    className="mb-1.5 block text-xs font-medium text-[#F5EDD8]/85"
                  >
                    Full Name *
                  </label>
                  <input
                    id="buyer-name-input"
                    type="text"
                    required
                    value={form.buyerName}
                    onChange={(e) => updateField("buyerName", e.target.value)}
                    placeholder="e.g., Elena Rostova"
                    className="faber-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="buyer-company-input"
                    className="mb-1.5 block text-xs font-medium text-[#F5EDD8]/85"
                  >
                    Company / Trading Desk *
                  </label>
                  <input
                    id="buyer-company-input"
                    type="text"
                    required
                    value={form.buyerCompany}
                    onChange={(e) =>
                      updateField("buyerCompany", e.target.value)
                    }
                    placeholder="e.g., Helvetia Bullion AG"
                    className="faber-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="buyer-email-input"
                    className="mb-1.5 block text-xs font-medium text-[#F5EDD8]/85"
                  >
                    Corporate / Business Email *
                  </label>
                  <input
                    id="buyer-email-input"
                    type="email"
                    required
                    value={form.buyerEmail}
                    onChange={(e) => updateField("buyerEmail", e.target.value)}
                    placeholder="name@company.com"
                    className="faber-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="buyer-phone-input"
                    className="mb-1.5 block text-xs font-medium text-[#F5EDD8]/85"
                  >
                    Phone / WhatsApp *
                  </label>
                  <input
                    id="buyer-phone-input"
                    type="tel"
                    required
                    value={form.buyerPhone}
                    onChange={(e) => updateField("buyerPhone", e.target.value)}
                    placeholder="+971 50 123 4567"
                    className="faber-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="buyer-gmail-input"
                    className="mb-1.5 block text-xs font-medium text-[#E6C888]"
                  >
                    Gmail Address (Optional)
                  </label>
                  <input
                    id="buyer-gmail-input"
                    type="email"
                    value={form.buyerGmail}
                    onChange={(e) => updateField("buyerGmail", e.target.value)}
                    placeholder="yourname@gmail.com"
                    className="faber-input w-full px-3.5 py-2.5 text-sm"
                  />
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#F5EDD8]/70">
                    We use your Gmail address to schedule Google Meets and share
                    Google Sheets and Google Docs.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Wizard Footer Navigation */}
        <div className="mt-8 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[#C5A059]/25 pt-6 sm:flex-row sm:items-center sm:gap-4">
          {step > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              className="btn-gold-outline inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-3 text-xs sm:w-auto"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              Back
            </button>
          ) : (
            <div className="text-center text-xs text-[#F5EDD8]/55 sm:text-left">
              Instant evaluation across all published offers
            </div>
          )}

          {step < totalSteps ? (
            <button
              key="wizard-next"
              id="wizard-next-btn"
              type="button"
              onClick={handleNext}
              className="btn-gold-primary inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg px-6 py-3.5 text-xs sm:w-auto sm:py-3"
            >
              Continue
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
          ) : (
            <button
              key="wizard-submit"
              id="wizard-submit-btn"
              type="submit"
              disabled={isSubmitting}
              className="btn-gold-primary inline-flex w-full items-center justify-center gap-2.5 whitespace-nowrap rounded-lg px-7 py-3.5 text-xs sm:w-auto sm:text-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                  Scoring Offers...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 shrink-0" />
                  Find Matching Offer
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

function SummaryCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[#C5A059]/25 bg-[#0A192F]/90 p-3.5">
      <p className="font-label text-[9px] text-[#C5A059]">{label}</p>
      <p className="mt-1 text-sm font-medium text-[#F5EDD8]">{value}</p>
    </div>
  );
}

function ScorePill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-[#C5A059]/25 bg-[#0A192F] px-2.5 py-2 text-center">
      <p className="font-label text-[9px] text-[#C5A059]">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-[#E6C888]">{value}</p>
    </div>
  );
}
