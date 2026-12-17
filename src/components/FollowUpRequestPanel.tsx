"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  FileSignature,
  Loader2,
  Send,
  X,
} from "lucide-react";
import { CUSTOM_FINANCIER_NOTE } from "@/lib/constants";

export interface QuoteTargetOffer {
  id: string;
  referenceCode: string;
  originCountry: string;
}

interface FollowUpRequestPanelProps {
  mode: "QUOTE" | "TAILORED_OFFER";
  leadId: string;
  offer?: QuoteTargetOffer | null;
  bookingUrl?: string;
  defaultQuantityKg?: string;
  defaultPricing?: string;
  defaultTimeline?: string;
  onClose?: () => void;
}

interface QuoteRequestApiResponse {
  id: string;
  referenceCode: string;
  requestType: "QUOTE" | "TAILORED_OFFER";
  offerReferenceCode?: string | null;
  createdAt: string;
  error?: string;
  issues?: Array<{ path: string; message: string }>;
}

export function FollowUpRequestPanel({
  mode,
  leadId,
  offer,
  bookingUrl,
  defaultQuantityKg = "",
  defaultPricing = "",
  defaultTimeline = "",
  onClose,
}: FollowUpRequestPanelProps) {
  const [targetQuantityKg, setTargetQuantityKg] = useState(defaultQuantityKg);
  const [targetPricing, setTargetPricing] = useState(defaultPricing);
  const [deliveryTimeline, setDeliveryTimeline] = useState(defaultTimeline);
  const [preferredTerms, setPreferredTerms] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<QuoteRequestApiResponse | null>(
    null
  );

  const isTailored = mode === "TAILORED_OFFER";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (preferredTerms.trim().length < 5) {
      setError(
        isTailored
          ? "Please enter your preferences so we can tailor an offer for you."
          : "Please enter your quote preferences or requested terms."
      );
      return;
    }

    if (targetQuantityKg.trim() !== "") {
      const q = Number(targetQuantityKg);
      if (!Number.isFinite(q) || q <= 0 || q > 100000) {
        setError("Target quantity must be a positive number up to 100,000 kg.");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/quote-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId,
          offerId: offer?.id ?? null,
          requestType: mode,
          preferredTerms: preferredTerms.trim(),
          targetQuantityKg: targetQuantityKg.trim()
            ? Number(targetQuantityKg)
            : null,
          targetPricing: targetPricing.trim() || null,
          deliveryTimeline: deliveryTimeline.trim() || null,
        }),
      });

      const data = (await res.json()) as QuoteRequestApiResponse;
      if (!res.ok) {
        setError(
          data.issues?.[0]?.message ||
            data.error ||
            "Unable to submit your request right now."
        );
        return;
      }

      setSubmitted(data);
    } catch {
      setError("Network error while submitting your request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div
        id={isTailored ? "tailored-offer-confirmed" : "quote-request-confirmed"}
        className="animate-step-reveal rounded-xl border border-emerald-400/45 bg-emerald-950/35 p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/60 bg-emerald-500/20 text-emerald-300">
              <CheckCircle2 className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="font-label text-[10px] text-emerald-300">
                {isTailored
                  ? "Tailored Offer Request Recorded"
                  : "Formal Quote Request Recorded"}
              </p>
              <h3 className="font-heading mt-0.5 text-lg font-bold text-[#F5EDD8]">
                {isTailored
                  ? "Your tailored offer request has been submitted."
                  : `Quote request received${
                      offer ? ` for ${offer.referenceCode}` : ""
                    }.`}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#F5EDD8]/80">
                Reference{" "}
                <span className="font-semibold text-[#E6C888]">
                  {submitted.referenceCode}
                </span>{" "}
                has been logged and sent to our desk. We will review your
                preferences and follow up directly with a tailored commercial
                proposal.
              </p>
              {isTailored && bookingUrl && (
                <div className="mt-3">
                  <a
                    href={bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-gold-primary inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs"
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    Book a Consultation Call
                  </a>
                </div>
              )}
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close confirmation"
              className="rounded-md p-1 text-[#F5EDD8]/60 hover:text-[#E6C888]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      id={isTailored ? "tailored-offer-panel" : "quote-request-panel"}
      className="animate-step-reveal rounded-xl border border-[#D4AF37]/45 bg-[#081326]/95 p-5 sm:p-6"
    >
      <div className="mb-4 flex items-start justify-between gap-3 border-b border-[#C5A059]/25 pb-3.5">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#D4AF37]/50 bg-[#0A192F] text-[#E6C888]">
            <FileSignature className="h-4.5 w-4.5" />
          </div>
          <div>
            <p className="font-label text-[10px] text-[#C5A059]">
              {isTailored ? "Bespoke Sourcing Desk" : "Formal Commercial Quote"}
            </p>
            <h3 className="font-heading mt-0.5 text-xl font-bold text-[#F5EDD8]">
              {isTailored
                ? "Request a Tailored Offer"
                : offer
                  ? `Request a Quote — ${offer.referenceCode}`
                  : "Request a Formal Quote"}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#F5EDD8]/70">
              {isTailored
                ? `Enter your preferences below and we will structure a Gold Doré offer tailored to your desk. ${CUSTOM_FINANCIER_NOTE}`
                : `Specify your desired volume, pricing expectations, or special terms to receive a formal commercial quote${
                    offer ? ` for ${offer.originCountry} (${offer.referenceCode})` : ""
                  }. ${CUSTOM_FINANCIER_NOTE}`}
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quote request form"
            className="rounded-md border border-[#C5A059]/30 p-1.5 text-[#F5EDD8]/70 hover:border-[#D4AF37] hover:text-[#E6C888]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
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

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label
              htmlFor={`${mode.toLowerCase()}-qty`}
              className="mb-1 block text-xs font-medium text-[#E6C888]"
            >
              Target Quantity (kg)
            </label>
            <input
              id={`${mode.toLowerCase()}-qty`}
              type="number"
              min="1"
              max="100000"
              step="any"
              value={targetQuantityKg}
              onChange={(e) => setTargetQuantityKg(e.target.value)}
              placeholder="e.g., 50 trial / 200 monthly"
              className="faber-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor={`${mode.toLowerCase()}-pricing`}
              className="mb-1 block text-xs font-medium text-[#E6C888]"
            >
              Target Price / Discount Basis
            </label>
            <input
              id={`${mode.toLowerCase()}-pricing`}
              type="text"
              maxLength={200}
              value={targetPricing}
              onChange={(e) => setTargetPricing(e.target.value)}
              placeholder="e.g., LBMA minus 6% Net"
              className="faber-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor={`${mode.toLowerCase()}-timeline`}
              className="mb-1 block text-xs font-medium text-[#E6C888]"
            >
              Target Delivery Timeline
            </label>
            <input
              id={`${mode.toLowerCase()}-timeline`}
              type="text"
              maxLength={150}
              value={deliveryTimeline}
              onChange={(e) => setDeliveryTimeline(e.target.value)}
              placeholder="e.g., Immediate trial, 12-month R&E"
              className="faber-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor={`${mode.toLowerCase()}-terms`}
            className="mb-1 block text-xs font-medium text-[#E6C888]"
          >
            {isTailored
              ? "Your Tailored Offer Preferences & Requirements *"
              : "Quote Preferences & Special Terms *"}
          </label>
          <textarea
            id={`${mode.toLowerCase()}-terms`}
            rows={3}
            required
            maxLength={2000}
            value={preferredTerms}
            onChange={(e) => setPreferredTerms(e.target.value)}
            placeholder={
              isTailored
                ? "Tell us your flexible origin/destination options, preferred procedure or custom financier structure, trial lot terms, or refinery preferences..."
                : "Share your preferred trial quantity, contract schedule, refinery/assay instructions, or custom financier procedure requests..."
            }
            className="faber-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="btn-gold-outline rounded-lg px-4 py-2.5 text-xs"
            >
              Cancel
            </button>
          )}
          <button
            id={
              isTailored
                ? "submit-tailored-offer-btn"
                : "submit-quote-request-btn"
            }
            type="submit"
            disabled={isSubmitting}
            className="btn-gold-primary inline-flex items-center gap-2 rounded-lg px-5 py-3 text-xs"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                {isTailored ? "Request Tailored Offer" : "Submit Quote Request"}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
