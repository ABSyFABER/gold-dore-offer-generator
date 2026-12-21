import { describe, expect, it } from "vitest";
import {
  buildDefaultAlertLabel,
  doesOfferMatchAlertPreference,
  evaluateOfferForSubscriber,
  type AlertMatchOffer,
  type OfferAlertPreferenceDTO,
  type SubscriberNotificationCandidate,
} from "./alerts";
import {
  offerAlertPreferenceSchema,
  userRegistrationSchema,
} from "./validation";

function makeOffer(overrides: Partial<AlertMatchOffer> = {}): AlertMatchOffer {
  return {
    id: "offer-new-1",
    referenceCode: "GPT-OFFER-2026-101",
    title: "Ghana CIF Dubai Supply",
    publicationDate: "2026-12-17T12:00:00Z",
    originCountry: "Ghana",
    destinations: ["UAE", "EU"],
    customDestination: null,
    incoterms: ["CIF", "FOB"],
    fcaRefineries: [],
    cifProcedures: ["SBLC_DLC_BLOCKED_FUNDS", "ESCROW"],
    fobExwPaymentTerms: "TT / MT103 Wire after Final Assay",
    quantityMinKg: 50,
    quantityMaxKg: 300,
    status: "PUBLISHED",
    ...overrides,
  };
}

function makeAlert(
  overrides: Partial<OfferAlertPreferenceDTO> = {}
): OfferAlertPreferenceDTO {
  return {
    id: "alert-1",
    userAccountId: "user-1",
    label: "Ghana CIF UAE",
    incoterms: ["CIF"],
    originCountries: ["Ghana"],
    destinations: ["UAE"],
    cifProcedures: ["SBLC_DLC_BLOCKED_FUNDS"],
    fcaRefineries: [],
    minQuantityKg: 100,
    maxQuantityKg: 500,
    isActive: true,
    createdAt: "2026-12-17T00:00:00Z",
    updatedAt: "2026-12-17T00:00:00Z",
    ...overrides,
  };
}

describe("Offer Alert Preferences & Subscriber Matching", () => {
  it("matches an offer when all configured alert dimensions align and quantities overlap", () => {
    const res = doesOfferMatchAlertPreference(makeOffer(), makeAlert());
    expect(res.matched).toBe(true);
    expect(res.reasons.join(" ")).toContain("Incoterm: CIF");
    expect(res.reasons.join(" ")).toContain("Origin: Ghana");
    expect(res.reasons.join(" ")).toContain("Destination: UAE");
  });

  it("rejects paused alerts or non-overlapping origin, procedure, or quantity", () => {
    expect(
      doesOfferMatchAlertPreference(makeOffer(), makeAlert({ isActive: false }))
        .matched
    ).toBe(false);

    expect(
      doesOfferMatchAlertPreference(
        makeOffer({ originCountry: "Mali" }),
        makeAlert({ originCountries: ["Ghana", "Uganda"] })
      ).matched
    ).toBe(false);

    expect(
      doesOfferMatchAlertPreference(
        makeOffer({ quantityMinKg: 10, quantityMaxKg: 40 }),
        makeAlert({ minQuantityKg: 100, maxQuantityKg: 250 })
      ).matched
    ).toBe(false);

    expect(
      doesOfferMatchAlertPreference(
        makeOffer({ cifProcedures: ["POF"] }),
        makeAlert({ cifProcedures: ["ESCROW"] })
      ).matched
    ).toBe(false);
  });

  it("treats empty alert filters as unrestricted (matches any offer)", () => {
    const anyAlert = makeAlert({
      label: "All New Published Offers",
      incoterms: [],
      originCountries: [],
      destinations: [],
      cifProcedures: [],
      fcaRefineries: [],
      minQuantityKg: null,
      maxQuantityKg: null,
    });
    const res = doesOfferMatchAlertPreference(makeOffer(), anyAlert);
    expect(res.matched).toBe(true);
    expect(buildDefaultAlertLabel({})).toBe("All New Published Offers");
  });

  it("consolidates unmatched-requirement matches and alert-preference matches per subscriber", () => {
    const subscriber: SubscriberNotificationCandidate = {
      userId: "user-1",
      email: "buyer@helvetia.ch",
      name: "Jane Doe",
      company: "Helvetia Bullion",
      location: "Zurich, Switzerland",
      whatsappNumber: "+41 44 555 0199",
      notifyOnUnmatchedRequirements: true,
      unmatchedLeads: [
        {
          id: "lead-unmatched-1",
          transactionRole: "Buyer",
          buyerName: "Jane Doe",
          buyerCompany: "Helvetia Bullion",
          buyerEmail: "buyer@helvetia.ch",
          originCountry: "Ghana",
          destination: "UAE",
          customDestination: null,
          incoterm: "CIF",
          fcaRefinery: null,
          cifProcedure: "SBLC_DLC_BLOCKED_FUNDS",
          fobExwPaymentPref: null,
          quantityKg: 100,
          bestMatchScore: 40,
          isUnmatched: true,
          createdAt: "2026-12-16T00:00:00Z",
        },
      ],
      alertPreferences: [makeAlert()],
    };

    const both = evaluateOfferForSubscriber(makeOffer(), subscriber);
    expect(both.matched).toBe(true);
    expect(both.matchSource).toBe("BOTH");
    expect(both.matchedLeads).toHaveLength(1);
    expect(both.matchedLeads[0].score).toBe(100);
    expect(both.matchedAlerts).toHaveLength(1);
    expect(both.primaryLeadId).toBe("lead-unmatched-1");

    // Respects notifyOnUnmatchedRequirements = false
    const alertsOnly = evaluateOfferForSubscriber(makeOffer(), {
      ...subscriber,
      notifyOnUnmatchedRequirements: false,
    });
    expect(alertsOnly.matched).toBe(true);
    expect(alertsOnly.matchSource).toBe("ALERT_PREFERENCE");
    expect(alertsOnly.matchedLeads).toHaveLength(0);

    // Ignores DRAFT offers
    const draft = evaluateOfferForSubscriber(
      makeOffer({ status: "DRAFT" }),
      subscriber
    );
    expect(draft.matched).toBe(false);
  });

  it("validates user registration (name, email, country, city, WhatsApp, password) and alert ranges", () => {
    const ok = userRegistrationSchema.safeParse({
      name: "Alexander Vance",
      email: "Alex@BullionDesk.AE",
      location: "United Arab Emirates",
      city: "Dubai",
      whatsappNumber: "+971 50 123 4567",
      password: "strong-password-123",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.email).toBe("alex@bulliondesk.ae");
      expect(ok.data.location).toBe("United Arab Emirates");
      expect(ok.data.city).toBe("Dubai");
      expect(ok.data.newsletterOptIn).toBe(false);
    }

    const withNewsletter = userRegistrationSchema.safeParse({
      name: "Alexander Vance",
      email: "alex@bulliondesk.ae",
      location: "Dubai, UAE",
      city: "Dubai",
      whatsappNumber: "+971 50 123 4567",
      password: "strong-password-123",
      newsletterOptIn: true,
    });
    expect(withNewsletter.success).toBe(true);
    if (withNewsletter.success) {
      expect(withNewsletter.data.newsletterOptIn).toBe(true);
    }

    const missingLocation = userRegistrationSchema.safeParse({
      name: "Alexander Vance",
      email: "alex@bulliondesk.ae",
      location: "",
      city: "Dubai",
      whatsappNumber: "+971 50 123 4567",
      password: "strong-password-123",
    });
    expect(missingLocation.success).toBe(false);

    const missingCity = userRegistrationSchema.safeParse({
      name: "Alexander Vance",
      email: "alex@bulliondesk.ae",
      location: "United Arab Emirates",
      city: "",
      whatsappNumber: "+971 50 123 4567",
      password: "strong-password-123",
    });
    expect(missingCity.success).toBe(false);

    const badWhatsapp = userRegistrationSchema.safeParse({
      name: "Alexander Vance",
      email: "alex@bulliondesk.ae",
      location: "United Arab Emirates",
      city: "Dubai",
      whatsappNumber: "not-a-phone",
      password: "strong-password-123",
    });
    expect(badWhatsapp.success).toBe(false);

    const invertedQty = offerAlertPreferenceSchema.safeParse({
      incoterms: ["CIF"],
      minQuantityKg: 500,
      maxQuantityKg: 100,
    });
    expect(invertedQty.success).toBe(false);
  });
});
