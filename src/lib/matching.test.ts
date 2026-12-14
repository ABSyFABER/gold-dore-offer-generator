import { describe, expect, it } from "vitest";
import {
  evaluateBuyerRequirements,
  scoreOffer,
  type BuyerRequirement,
  type MatchableOffer,
} from "./matching";
import { toPublicOffer, type AdminOfferDTO } from "./offers";
import { generateOfferPdf } from "./pdf";
import {
  buyerSubmissionSchema,
  quoteRequestSchema,
  sanitizeText,
} from "./validation";

function makeOffer(overrides: Partial<MatchableOffer> = {}): MatchableOffer {
  return {
    id: "offer-1",
    referenceCode: "GPT-OFFER-2026-001",
    title: "Ghana FCA/FOB Supply",
    publicationDate: new Date("2026-12-01T00:00:00Z"),
    originCountry: "Ghana",
    destinations: ["UAE", "EU"],
    customDestination: null,
    incoterms: ["FCA", "FOB"],
    fcaRefineries: ["Emirates Gold", "Kaloti Precious Metals"],
    cifProcedures: [],
    fobExwPaymentTerms: "TT / MT103 Wire after Final Assay",
    quantityMinKg: 25,
    quantityMaxKg: 250,
    status: "PUBLISHED",
    ...overrides,
  };
}

describe("Offer Matching Engine", () => {
  it("scores a perfect 100% match for FCA with matching refinery", () => {
    const offer = makeOffer();
    const req: BuyerRequirement = {
      destination: "UAE",
      originCountry: "Ghana",
      incoterm: "FCA",
      fcaRefinery: "Emirates Gold",
    };

    const result = scoreOffer(req, offer);
    expect(result.originScore).toBe(25);
    expect(result.destinationScore).toBe(25);
    expect(result.incotermScore).toBe(30);
    expect(result.procedureScore).toBe(20);
    expect(result.score).toBe(100);
    expect(result.isMatch).toBe(true);
  });

  it("caps total score at 100 even when quantity tiebreaker bonus applies", () => {
    const offer = makeOffer({ quantityMinKg: 50, quantityMaxKg: 300 });
    const req: BuyerRequirement = {
      destination: "UAE",
      originCountry: "Ghana",
      incoterm: "FCA",
      fcaRefinery: "Emirates Gold",
      quantityKg: 100,
    };

    const result = scoreOffer(req, offer);
    expect(result.baseScore).toBe(100);
    expect(result.inQuantityRange).toBe(true);
    expect(result.quantityBonus).toBe(3);
    expect(result.score).toBe(100);
  });

  it("matches exact 75% threshold (25 origin + 0 dest + 30 incoterm + 20 procedure = 75)", () => {
    const offer = makeOffer({ destinations: ["EU"] });
    const req: BuyerRequirement = {
      destination: "Singapore",
      originCountry: "Ghana",
      incoterm: "FCA",
      fcaRefinery: "Kaloti Precious Metals",
    };

    const result = scoreOffer(req, offer);
    expect(result.originScore).toBe(25);
    expect(result.destinationScore).toBe(0);
    expect(result.incotermScore).toBe(30);
    expect(result.procedureScore).toBe(20);
    expect(result.score).toBe(75);
    expect(result.isMatch).toBe(true);
  });

  it("rejects offers below the 75% threshold even with partial incoterm and quantity bonus", () => {
    // Origin (25) + Dest (25) + Partial Incoterm (FCA->EXW = 15) + Procedure (0) = 65; +3 qty = 68 < 75
    const offer = makeOffer({
      incoterms: ["EXW"],
      fcaRefineries: [],
      quantityMinKg: 10,
      quantityMaxKg: 100,
    });
    const req: BuyerRequirement = {
      destination: "UAE",
      originCountry: "Ghana",
      incoterm: "FCA",
      fcaRefinery: "Emirates Gold",
      quantityKg: 50,
    };

    const result = scoreOffer(req, offer);
    expect(result.baseScore).toBe(65);
    expect(result.quantityBonus).toBe(3);
    expect(result.score).toBe(68);
    expect(result.isMatch).toBe(false);
  });

  it("supports multi-incoterm offers and scores exact CIF procedures accurately", () => {
    const cifOffer = makeOffer({
      id: "offer-cif",
      originCountry: "Uganda",
      destinations: ["UAE", "Hong Kong"],
      incoterms: ["CIF", "FCA"],
      fcaRefineries: ["African Gold Refinery (AGR)"],
      cifProcedures: ["TEN_NINETY", "COLLATERAL"],
    });

    const matchedCif = scoreOffer(
      {
        destination: "Hong Kong",
        originCountry: "Uganda",
        incoterm: "CIF",
        cifProcedure: "TEN_NINETY",
      },
      cifOffer
    );
    expect(matchedCif.score).toBe(100);
    expect(matchedCif.isMatch).toBe(true);

    const wrongProcedureCif = scoreOffer(
      {
        destination: "Hong Kong",
        originCountry: "Uganda",
        incoterm: "CIF",
        cifProcedure: "SBLC_DLC_BLOCKED_FUNDS",
      },
      cifOffer
    );
    // 25 origin + 25 dest + 30 incoterm + 0 procedure = 80
    expect(wrongProcedureCif.procedureScore).toBe(0);
    expect(wrongProcedureCif.score).toBe(80);
    expect(wrongProcedureCif.isMatch).toBe(true);

    // Partial match when buyer wants FOB on a CIF/FCA offer -> closest compatible is CIF (15 pts)
    const partialFob = scoreOffer(
      {
        destination: "Hong Kong",
        originCountry: "Uganda",
        incoterm: "FOB",
      },
      cifOffer
    );
    expect(partialFob.incotermScore).toBe(15);
    expect(partialFob.matchedIncoterm).toBe("CIF");
    expect(partialFob.score).toBe(65);
    expect(partialFob.isMatch).toBe(false);
  });

  it("uses quantity fit as tiebreaker between otherwise identical offers", () => {
    const offerSmall = makeOffer({
      id: "offer-small",
      referenceCode: "GPT-OFFER-2026-A",
      quantityMinKg: 5,
      quantityMaxKg: 40,
      publicationDate: new Date("2026-12-10T00:00:00Z"),
    });
    const offerLarge = makeOffer({
      id: "offer-large",
      referenceCode: "GPT-OFFER-2026-B",
      quantityMinKg: 50,
      quantityMaxKg: 300,
      publicationDate: new Date("2026-12-01T00:00:00Z"),
    });

    const summary = evaluateBuyerRequirements(
      {
        destination: "UAE",
        originCountry: "Ghana",
        incoterm: "FCA",
        fcaRefinery: "Emirates Gold",
        quantityKg: 120,
      },
      [offerSmall, offerLarge]
    );

    expect(summary.isMatched).toBe(true);
    expect(summary.bestMatch?.offer.id).toBe("offer-large");
    expect(summary.alternatives).toHaveLength(1);
    expect(summary.alternatives[0].offer.id).toBe("offer-small");
  });

  it("ignores DRAFT and ARCHIVED offers and caps alternatives at 3", () => {
    const offers: MatchableOffer[] = [
      makeOffer({ id: "pub-1", referenceCode: "REF-1", status: "PUBLISHED" }),
      makeOffer({ id: "pub-2", referenceCode: "REF-2", status: "PUBLISHED" }),
      makeOffer({ id: "pub-3", referenceCode: "REF-3", status: "PUBLISHED" }),
      makeOffer({ id: "pub-4", referenceCode: "REF-4", status: "PUBLISHED" }),
      makeOffer({ id: "pub-5", referenceCode: "REF-5", status: "PUBLISHED" }),
      makeOffer({ id: "draft-1", referenceCode: "REF-D", status: "DRAFT" }),
      makeOffer({ id: "arch-1", referenceCode: "REF-A", status: "ARCHIVED" }),
    ];

    const summary = evaluateBuyerRequirements(
      {
        destination: "UAE",
        originCountry: "Ghana",
        incoterm: "FCA",
        fcaRefinery: "Emirates Gold",
      },
      offers
    );

    expect(summary.allScores).toHaveLength(5);
    expect(summary.qualifiedMatches).toHaveLength(5);
    expect(summary.alternatives).toHaveLength(3);
  });

  it("matches FOB and EXW offers against compatible payment terms", () => {
    const exwOffer = makeOffer({
      id: "offer-exw",
      originCountry: "Kenya",
      destinations: ["UAE"],
      incoterms: ["EXW", "FOB"],
      fobExwPaymentTerms: "Cash / Instant Wire or USDT after Assay",
    });

    const exact = scoreOffer(
      {
        destination: "UAE",
        originCountry: "Kenya",
        incoterm: "EXW",
        fobExwPaymentPref: "USDT / Escrow Settlement after Assay",
      },
      exwOffer
    );
    expect(exact.procedureScore).toBe(20);
    expect(exact.score).toBe(100);
  });

  it("redistributes weights cleanly (35 Origin / 40 Incoterm / 25 Procedure) when FCA or EXW omits destination", () => {
    const fcaOffer = makeOffer({
      originCountry: "Ghana",
      destinations: ["EU"], // irrelevant for local FCA
      incoterms: ["FCA"],
      fcaRefineries: ["Emirates Gold", "Gold Coast Refinery"],
    });

    // Exact origin + exact FCA + exact refinery = 100%
    const perfectFca = scoreOffer(
      {
        destination: null,
        originCountry: "Ghana",
        incoterm: "FCA",
        fcaRefinery: "Gold Coast Refinery",
      },
      fcaOffer
    );
    expect(perfectFca.destinationApplicable).toBe(false);
    expect(perfectFca.originScore).toBe(35);
    expect(perfectFca.incotermScore).toBe(40);
    expect(perfectFca.procedureScore).toBe(25);
    expect(perfectFca.score).toBe(100);
    expect(perfectFca.isMatch).toBe(true);

    // Exact origin + exact FCA + different refinery = 75% (threshold)
    const diffRefinery = scoreOffer(
      {
        originCountry: "Ghana",
        incoterm: "FCA",
        fcaRefinery: "Rand Refinery",
      },
      fcaOffer
    );
    expect(diffRefinery.score).toBe(75);
    expect(diffRefinery.isMatch).toBe(true);

    // Wrong origin + exact FCA + exact refinery = 65% (< 75%, rejected)
    const wrongOrigin = scoreOffer(
      {
        originCountry: "Kenya",
        incoterm: "FCA",
        fcaRefinery: "Gold Coast Refinery",
      },
      fcaOffer
    );
    expect(wrongOrigin.score).toBe(65);
    expect(wrongOrigin.isMatch).toBe(false);

    // EXW without destination: exact origin + EXW + compatible terms = 100%
    const exwOffer = makeOffer({
      originCountry: "Kenya",
      incoterms: ["EXW"],
      fobExwPaymentTerms: "Cash / Wire after Assay",
    });
    const perfectExw = scoreOffer(
      {
        originCountry: "Kenya",
        incoterm: "EXW",
      },
      exwOffer
    );
    expect(perfectExw.destinationApplicable).toBe(false);
    expect(perfectExw.score).toBe(100);
    expect(perfectExw.isMatch).toBe(true);
  });
});

describe("Confidentiality, Sanitization & PDF Generation", () => {
  it("strips seller details and hides pricing unless showPriceToBuyer is true", () => {
    const adminOffer: AdminOfferDTO = {
      ...makeOffer(),
      validityText: "14 days",
      purityRange: "94–96%",
      pricingBasis: "LBMA minus 7% Secret",
      showPriceToBuyer: false,
      sellerName: "TOP SECRET EXPORTER LLC",
      sellerContactName: "John Secret",
      sellerPhone: "+233 55 999 8888",
      sellerEmail: "secret@exporter.gh",
      sellerAddress: "123 Vault Lane, Accra",
      sellerNotes: "Private WhatsApp contact",
      publishSellerName: false,
      description: "Verified Ghanaian gold doré lot.",
      termsAndConditions: "Standard FCA Dubai terms.",
      documentation: ["Certificate of Origin", "Export Permit"],
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    };

    const pub = toPublicOffer(adminOffer);
    expect(pub.pricingBasis).toBeNull();
    expect(pub.whitelistedSellerName).toBeNull();
    expect(JSON.stringify(pub)).not.toContain("TOP SECRET EXPORTER");
    expect(JSON.stringify(pub)).not.toContain("+233 55 999 8888");
    expect(JSON.stringify(pub)).not.toContain("secret@exporter.gh");
  });

  it("generates a valid A4 PDF buffer with zero seller identity leakage", async () => {
    const adminOffer: AdminOfferDTO = {
      ...makeOffer(),
      validityText: "14 days from issue",
      purityRange: "94–97%",
      pricingBasis: "LBMA minus 6% Net",
      showPriceToBuyer: true,
      sellerName: "CONFIDENTIAL_SELLER_XYZ",
      sellerContactName: "Private Contact",
      sellerPhone: "+256 77 123 4567",
      sellerEmail: "hidden@seller.ug",
      sellerAddress: "Vault 9",
      sellerNotes: "Internal note",
      publishSellerName: false,
      description: "High-purity African Gold Doré consignment.",
      termsAndConditions: "1. Refinery assay.\n2. MT103 wire settlement.",
      documentation: ["Certificate of Origin", "Independent Assay Report"],
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    };

    const pdfBytes = await generateOfferPdf({
      offer: toPublicOffer(adminOffer),
      buyerCompany: "Helvetia Bullion AG",
      matchScore: 100,
    });

    const header = Buffer.from(pdfBytes.slice(0, 5)).toString("ascii");
    expect(header).toBe("%PDF-");
    expect(pdfBytes.byteLength).toBeGreaterThan(2000);
    const fullText = Buffer.from(pdfBytes).toString("latin1");
    expect(fullText).not.toContain("CONFIDENTIAL_SELLER_XYZ");
    expect(fullText).not.toContain("hidden@seller.ug");
  });

  it("sanitizes HTML tags and validates conditional wizard rules", () => {
    expect(sanitizeText("<b>Hello</b> <script>alert(1)</script> Gold")).toBe(
      "Hello alert(1) Gold"
    );

    const fcaWithoutDest = buyerSubmissionSchema.safeParse({
      destination: null,
      originCountry: "Ghana",
      incoterm: "FCA",
      fcaRefinery: "Emirates Gold",
      buyerName: "Jane Buyer",
      buyerCompany: "Bullion Desk",
      buyerEmail: "jane@bullion.com",
      buyerPhone: "+971 50 111 2222",
    });
    expect(fcaWithoutDest.success).toBe(true);

    const exwWithoutDest = buyerSubmissionSchema.safeParse({
      originCountry: "Kenya",
      incoterm: "EXW",
      buyerName: "Jane Buyer",
      buyerCompany: "Bullion Desk",
      buyerEmail: "jane@bullion.com",
      buyerPhone: "+971 50 111 2222",
    });
    expect(exwWithoutDest.success).toBe(true);

    const cifWithoutDest = buyerSubmissionSchema.safeParse({
      originCountry: "Uganda",
      incoterm: "CIF",
      cifProcedure: "TEN_NINETY",
      buyerName: "Jane Buyer",
      buyerCompany: "Bullion Desk",
      buyerEmail: "jane@bullion.com",
      buyerPhone: "+971 50 111 2222",
    });
    expect(cifWithoutDest.success).toBe(false);

    const missingRefinery = buyerSubmissionSchema.safeParse({
      originCountry: "Ghana",
      incoterm: "FCA",
      fcaRefinery: "",
      buyerName: "Jane Buyer",
      buyerCompany: "Bullion Desk",
      buyerEmail: "jane@bullion.com",
      buyerPhone: "+971 50 111 2222",
    });
    expect(missingRefinery.success).toBe(false);

    const missingCifProc = buyerSubmissionSchema.safeParse({
      destination: "UAE",
      originCountry: "Uganda",
      incoterm: "CIF",
      buyerName: "Jane Buyer",
      buyerCompany: "Bullion Desk",
      buyerEmail: "jane@bullion.com",
      buyerPhone: "+971 50 111 2222",
    });
    expect(missingCifProc.success).toBe(false);

    const customCifMissingText = buyerSubmissionSchema.safeParse({
      destination: "UAE",
      originCountry: "Uganda",
      incoterm: "CIF",
      cifProcedure: "CUSTOM",
      customCifProcedure: "  ",
      buyerName: "Jane Buyer",
      buyerCompany: "Bullion Desk",
      buyerEmail: "jane@bullion.com",
      buyerPhone: "+971 50 111 2222",
    });
    expect(customCifMissingText.success).toBe(false);

    const customCifValid = buyerSubmissionSchema.safeParse({
      destination: "UAE",
      originCountry: "Uganda",
      incoterm: "CIF",
      cifProcedure: "CUSTOM",
      customCifProcedure: "Financier-backed escrowed MT103",
      buyerName: "Jane Buyer",
      buyerCompany: "Bullion Desk",
      buyerEmail: "jane@bullion.com",
      buyerPhone: "+971 50 111 2222",
    });
    expect(customCifValid.success).toBe(true);
  });

  it("scores custom CIF procedures properly against CUSTOM-enabled and standard CIF offers", () => {
    const customSupportedOffer = makeOffer({
      id: "offer-cif-custom",
      originCountry: "Uganda",
      destinations: ["UAE"],
      incoterms: ["CIF"],
      cifProcedures: ["TEN_NINETY", "CUSTOM"],
    });

    const standardOnlyOffer = makeOffer({
      id: "offer-cif-std",
      originCountry: "Uganda",
      destinations: ["UAE"],
      incoterms: ["CIF"],
      cifProcedures: ["SBLC_DLC_BLOCKED_FUNDS"],
    });

    const matchedCustom = scoreOffer(
      {
        destination: "UAE",
        originCountry: "Uganda",
        incoterm: "CIF",
        cifProcedure: "CUSTOM: Financier-backed trade credit",
      },
      customSupportedOffer
    );
    expect(matchedCustom.procedureScore).toBe(20);
    expect(matchedCustom.score).toBe(100);
    expect(matchedCustom.isMatch).toBe(true);

    const fallbackStandard = scoreOffer(
      {
        destination: "UAE",
        originCountry: "Uganda",
        incoterm: "CIF",
        cifProcedure: "CUSTOM: Financier-backed trade credit",
      },
      standardOnlyOffer
    );
    expect(fallbackStandard.procedureScore).toBe(0);
    expect(fallbackStandard.score).toBe(80);
    expect(fallbackStandard.isMatch).toBe(true);
    expect(fallbackStandard.reasons.join(" ")).toContain(
      "custom financier procedures available upon request"
    );
  });

  it("validates tailored offer requests and formal quote requests cleanly", () => {
    const validTailored = quoteRequestSchema.safeParse({
      leadId: "lead-12345",
      requestType: "TAILORED_OFFER",
      preferredTerms: "<b>Open to Ghana or Uganda</b>, 100kg monthly, custom financier terms",
      targetQuantityKg: "100",
      targetPricing: "LBMA minus 6%",
      deliveryTimeline: "Immediate trial",
    });
    expect(validTailored.success).toBe(true);
    if (validTailored.success) {
      expect(validTailored.data.preferredTerms).toBe(
        "Open to Ghana or Uganda, 100kg monthly, custom financier terms"
      );
      expect(validTailored.data.targetQuantityKg).toBe(100);
    }

    const validQuote = quoteRequestSchema.safeParse({
      leadId: "lead-12345",
      offerId: "offer-999",
      requestType: "QUOTE",
      preferredTerms: "Requesting formal quote for 50 kg trial lot at Emirates Gold.",
    });
    expect(validQuote.success).toBe(true);

    const tooShort = quoteRequestSchema.safeParse({
      leadId: "lead-12345",
      requestType: "TAILORED_OFFER",
      preferredTerms: "hi",
    });
    expect(tooShort.success).toBe(false);
  });

  it("accepts Buyer, Mandate, and Facilitator transaction roles and rejects unknown roles", () => {
    for (const role of ["Buyer", "Mandate", "Facilitator"] as const) {
      const res = buyerSubmissionSchema.safeParse({
        originCountry: "Ghana",
        incoterm: "EXW",
        transactionRole: role,
        buyerName: "Jane Doe",
        buyerCompany: "Bullion Desk",
        buyerEmail: "jane@bullion.com",
        buyerPhone: "+971 50 111 2222",
      });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.transactionRole).toBe(role);
      }
    }

    const invalidRole = buyerSubmissionSchema.safeParse({
      originCountry: "Ghana",
      incoterm: "EXW",
      transactionRole: "RandomRole",
      buyerName: "Jane Doe",
      buyerCompany: "Bullion Desk",
      buyerEmail: "jane@bullion.com",
      buyerPhone: "+971 50 111 2222",
    });
    expect(invalidRole.success).toBe(false);
  });

  it("allows FOB without destination and redistributes weights (35 Origin / 40 Incoterm / 25 Procedure)", () => {
    const fobNoDest = buyerSubmissionSchema.safeParse({
      destination: null,
      originCountry: "Ghana",
      incoterm: "FOB",
      transactionRole: "Buyer",
      buyerName: "Jane Doe",
      buyerCompany: "Bullion Desk",
      buyerEmail: "jane@bullion.com",
      buyerPhone: "+971 50 111 2222",
    });
    expect(fobNoDest.success).toBe(true);

    const fobOffer = makeOffer({
      originCountry: "Ghana",
      destinations: ["EU"],
      incoterms: ["FOB"],
      fobExwPaymentTerms: "T1 Transfer / MT103 Wire after Final Assay",
    });

    const perfectFob = scoreOffer(
      {
        destination: null,
        originCountry: "Ghana",
        incoterm: "FOB",
      },
      fobOffer
    );
    expect(perfectFob.destinationApplicable).toBe(false);
    expect(perfectFob.originScore).toBe(35);
    expect(perfectFob.incotermScore).toBe(40);
    expect(perfectFob.procedureScore).toBe(25);
    expect(perfectFob.score).toBe(100);
    expect(perfectFob.isMatch).toBe(true);
    expect(perfectFob.reasons.join(" ")).toContain(
      "T1 Transfer in Transit Markets"
    );

    const wrongOriginFob = scoreOffer(
      {
        destination: null,
        originCountry: "Kenya",
        incoterm: "FOB",
      },
      fobOffer
    );
    expect(wrongOriginFob.score).toBe(65);
    expect(wrongOriginFob.isMatch).toBe(false);
  });
});
