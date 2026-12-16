import { describe, expect, it } from "vitest";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFString } from "pdf-lib";
import {
  evaluateBuyerRequirements,
  scoreOffer,
  type BuyerRequirement,
  type MatchableOffer,
} from "./matching";
import {
  DOCUMENTATION_OPTIONS,
  formatSwiftInstruments,
  getCifProcedureLabel,
  getQuantityScheduleSummary,
} from "./constants";
import {
  normalizePublicTaskforceLink,
  toPublicOffer,
  type AdminOfferDTO,
} from "./offers";
import { generateOfferPdf } from "./pdf";
import {
  buyerSubmissionSchema,
  offerFormSchema,
  quoteRequestSchema,
  sanitizeText,
  sellerFormSchema,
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
  it("FCA: matches when origin market and refinery match, and rejects if either differs", () => {
    const fcaOffer = makeOffer({
      originCountry: "Ghana",
      destinations: ["EU"], // irrelevant for FCA
      incoterms: ["FCA"],
      fcaRefineries: ["Emirates Gold", "Gold Coast Refinery"],
    });

    // Exact origin + FCA + exact refinery = 100% (Match)
    const perfectFca = scoreOffer(
      {
        originCountry: "Ghana",
        incoterm: "FCA",
        fcaRefinery: "Emirates Gold",
      },
      fcaOffer
    );
    expect(perfectFca.destinationApplicable).toBe(false);
    expect(perfectFca.originScore).toBe(35);
    expect(perfectFca.incotermScore).toBe(35);
    expect(perfectFca.procedureScore).toBe(30);
    expect(perfectFca.score).toBe(100);
    expect(perfectFca.isMatch).toBe(true);

    // Exact origin + FCA + different refinery = 70% (+3 qty = 73%) -> NOT a match
    const wrongRefinery = scoreOffer(
      {
        originCountry: "Ghana",
        incoterm: "FCA",
        fcaRefinery: "Rand Refinery",
        quantityKg: 50,
      },
      fcaOffer
    );
    expect(wrongRefinery.procedureScore).toBe(0);
    expect(wrongRefinery.score).toBe(73);
    expect(wrongRefinery.isMatch).toBe(false);

    // Wrong origin + FCA + matching refinery = 65% (+3 qty = 68%) -> NOT a match
    const wrongOrigin = scoreOffer(
      {
        originCountry: "Kenya",
        incoterm: "FCA",
        fcaRefinery: "Emirates Gold",
        quantityKg: 50,
      },
      fcaOffer
    );
    expect(wrongOrigin.originScore).toBe(0);
    expect(wrongOrigin.score).toBe(68);
    expect(wrongOrigin.isMatch).toBe(false);
  });

  it("caps total score at 100 even when quantity tiebreaker bonus applies", () => {
    const offer = makeOffer({ quantityMinKg: 50, quantityMaxKg: 300 });
    const req: BuyerRequirement = {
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

  it("rejects offers with mismatched incoterm even with partial incoterm and quantity bonus", () => {
    const offer = makeOffer({
      incoterms: ["EXW"],
      fcaRefineries: [],
      quantityMinKg: 10,
      quantityMaxKg: 100,
    });
    const req: BuyerRequirement = {
      originCountry: "Ghana",
      incoterm: "FCA",
      fcaRefinery: "Emirates Gold",
      quantityKg: 50,
    };

    const result = scoreOffer(req, offer);
    // Origin (35) + Partial Incoterm (FCA->EXW = 15) + Procedure (0) = 50; +3 qty = 53 < 75
    expect(result.baseScore).toBe(50);
    expect(result.quantityBonus).toBe(3);
    expect(result.score).toBe(53);
    expect(result.isMatch).toBe(false);
  });

  it("CIF: matches when final destination and procedure match (even if origin differs), and rejects if either differs", () => {
    const cifOffer = makeOffer({
      id: "offer-cif",
      originCountry: "Uganda",
      destinations: ["UAE", "Hong Kong"],
      incoterms: ["CIF", "FCA"],
      fcaRefineries: ["African Gold Refinery (AGR)"],
      cifProcedures: ["TEN_NINETY", "COLLATERAL"],
    });

    // Exact origin + dest + CIF + procedure = 100%
    const exactAll = scoreOffer(
      {
        destination: "Hong Kong",
        originCountry: "Uganda",
        incoterm: "CIF",
        cifProcedure: "TEN_NINETY",
      },
      cifOffer
    );
    expect(exactAll.score).toBe(100);
    expect(exactAll.isMatch).toBe(true);

    // Different origin + matching dest + CIF + matching procedure = 85% -> MATCH!
    const diffOriginStillMatches = scoreOffer(
      {
        destination: "Hong Kong",
        originCountry: "Ghana",
        incoterm: "CIF",
        cifProcedure: "TEN_NINETY",
      },
      cifOffer
    );
    expect(diffOriginStillMatches.originScore).toBe(0);
    expect(diffOriginStillMatches.destinationScore).toBe(30);
    expect(diffOriginStillMatches.incotermScore).toBe(25);
    expect(diffOriginStillMatches.procedureScore).toBe(30);
    expect(diffOriginStillMatches.score).toBe(85);
    expect(diffOriginStillMatches.isMatch).toBe(true);

    // Exact origin + matching dest + CIF + WRONG procedure = 70% (+3 qty = 73%) -> NOT a match
    const wrongProcedureCif = scoreOffer(
      {
        destination: "Hong Kong",
        originCountry: "Uganda",
        incoterm: "CIF",
        cifProcedure: "SBLC_DLC_BLOCKED_FUNDS",
        quantityKg: 50,
      },
      cifOffer
    );
    expect(wrongProcedureCif.procedureScore).toBe(0);
    expect(wrongProcedureCif.score).toBe(73);
    expect(wrongProcedureCif.isMatch).toBe(false);

    // Exact origin + WRONG dest + CIF + matching procedure = 70% (+3 qty = 73%) -> NOT a match
    const wrongDestinationCif = scoreOffer(
      {
        destination: "Singapore",
        originCountry: "Uganda",
        incoterm: "CIF",
        cifProcedure: "TEN_NINETY",
        quantityKg: 50,
      },
      cifOffer
    );
    expect(wrongDestinationCif.destinationScore).toBe(0);
    expect(wrongDestinationCif.score).toBe(73);
    expect(wrongDestinationCif.isMatch).toBe(false);

    // Partial incoterm (FOB requested on CIF/FCA offer) -> NOT a match
    const partialFob = scoreOffer(
      {
        originCountry: "Uganda",
        incoterm: "FOB",
      },
      cifOffer
    );
    expect(partialFob.incotermScore).toBe(15);
    expect(partialFob.matchedIncoterm).toBe("CIF");
    expect(partialFob.score).toBe(60);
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

  it("EXW & FOB: matches whenever origin market matches (regardless of destination or custom terms), and rejects wrong origin", () => {
    const exwFobOffer = makeOffer({
      id: "offer-exw-fob",
      originCountry: "Kenya",
      destinations: ["EU"],
      incoterms: ["EXW", "FOB"],
      fobExwPaymentTerms: "Cash / Instant Wire after Assay",
    });

    // EXW with matching origin & compatible terms = 100%
    const exactExw = scoreOffer(
      {
        originCountry: "Kenya",
        incoterm: "EXW",
        fobExwPaymentPref: "Cash / Instant Wire at Refinery",
      },
      exwFobOffer
    );
    expect(exactExw.destinationApplicable).toBe(false);
    expect(exactExw.originScore).toBe(45);
    expect(exactExw.incotermScore).toBe(40);
    expect(exactExw.procedureScore).toBe(15);
    expect(exactExw.score).toBe(100);
    expect(exactExw.isMatch).toBe(true);

    // EXW with matching origin & completely different custom payment pref -> STILL matches (>= 85%)
    const exwDiffTerms = scoreOffer(
      {
        originCountry: "Kenya",
        incoterm: "EXW",
        fobExwPaymentPref: "Custom financier escrow arrangement",
      },
      exwFobOffer
    );
    expect(exwDiffTerms.score).toBeGreaterThanOrEqual(85);
    expect(exwDiffTerms.isMatch).toBe(true);

    // EXW with WRONG origin -> NOT a match
    const exwWrongOrigin = scoreOffer(
      {
        originCountry: "Uganda",
        incoterm: "EXW",
      },
      exwFobOffer
    );
    expect(exwWrongOrigin.score).toBe(55);
    expect(exwWrongOrigin.isMatch).toBe(false);

    // FOB with matching origin & different custom payment pref -> STILL matches (>= 85%)
    const fobDiffTerms = scoreOffer(
      {
        originCountry: "Kenya",
        incoterm: "FOB",
        fobExwPaymentPref: "Custom T1 transit settlement",
      },
      exwFobOffer
    );
    expect(fobDiffTerms.score).toBeGreaterThanOrEqual(85);
    expect(fobDiffTerms.isMatch).toBe(true);

    // FOB with WRONG origin -> NOT a match
    const fobWrongOrigin = scoreOffer(
      {
        originCountry: "Ghana",
        incoterm: "FOB",
      },
      exwFobOffer
    );
    expect(fobWrongOrigin.score).toBe(55);
    expect(fobWrongOrigin.isMatch).toBe(false);
  });
});

describe("Confidentiality, Sanitization & PDF Generation", () => {
  it("strips seller details and hides pricing unless showPriceToBuyer is true", () => {
    const adminOffer: AdminOfferDTO = {
      ...makeOffer(),
      swiftInstruments: [],
      trialQuantityKg: null,
      monthlyQuantityKg: null,
      quantitySchedule: [],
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
      procedurePdfFilename: null,
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    };

    const pub = toPublicOffer(adminOffer);
    expect(pub.pricingBasis).toBeNull();
    expect(pub.whitelistedSellerName).toBeNull();
    expect(pub.taskforceLink).toBeNull();
    expect(JSON.stringify(pub)).not.toContain("TOP SECRET EXPORTER");
    expect(JSON.stringify(pub)).not.toContain("+233 55 999 8888");
    expect(JSON.stringify(pub)).not.toContain("secret@exporter.gh");
    expect(JSON.stringify(pub)).not.toContain("Private WhatsApp contact");

    expect(
      normalizePublicTaskforceLink(
        "https://whatsapp.com/channel/0029Vb6W8BeGE56qMc1mJ21k/101"
      )
    ).toBe("https://whatsapp.com/channel/0029Vb6W8BeGE56qMc1mJ21k/101");
    expect(
      normalizePublicTaskforceLink(
        "whatsapp.com/channel/0029Vb6W8BeGE56qMc1mJ21k/102"
      )
    ).toBe("https://whatsapp.com/channel/0029Vb6W8BeGE56qMc1mJ21k/102");
    expect(normalizePublicTaskforceLink("javascript:alert(1)")).toBeNull();
    expect(
      normalizePublicTaskforceLink("Internal non-URL note #118")
    ).toBeNull();
  });

  it("generates a valid A4 PDF buffer with zero seller identity leakage and clickable procedure PDF + Taskforce links", async () => {
    const taskforceUrl =
      "https://whatsapp.com/channel/0029Vb6W8BeGE56qMc1mJ21k/101";
    const adminOffer: AdminOfferDTO = {
      ...makeOffer(),
      swiftInstruments: [],
      trialQuantityKg: 100,
      monthlyQuantityKg: null,
      quantitySchedule: [
        { quantityKg: 300, months: 3 },
        { quantityKg: 500, months: 8 },
      ],
      validityText: "14 days from issue",
      purityRange: "94–97%",
      pricingBasis: "LBMA minus 6% Net",
      showPriceToBuyer: true,
      sellerName: "CONFIDENTIAL_SELLER_XYZ",
      sellerContactName: "Private Contact",
      sellerPhone: "+256 77 123 4567",
      sellerEmail: "hidden@seller.ug",
      sellerAddress: "Vault 9",
      sellerNotes: taskforceUrl,
      publishSellerName: false,
      description: "High-purity African Gold Doré consignment.",
      termsAndConditions: "1. Refinery assay.\n2. MT103 wire settlement.",
      documentation: ["Certificate of Origin", "Independent Assay Report"],
      procedurePdfFilename: "Ghana_10_90_Procedure.pdf",
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    };

    const procUrl =
      "https://gold-dore-offer-generator.buildandprotect.workers.dev/api/offers/offer-1/procedure-pdf";
    const publicOffer = toPublicOffer(adminOffer);
    expect(publicOffer.taskforceLink).toBe(taskforceUrl);

    const pdfBytes = await generateOfferPdf({
      offer: publicOffer,
      buyerCompany: "Helvetia Bullion AG",
      matchScore: 100,
      procedurePdfUrl: procUrl,
    });

    const header = Buffer.from(pdfBytes.slice(0, 5)).toString("ascii");
    expect(header).toBe("%PDF-");
    expect(pdfBytes.byteLength).toBeGreaterThan(2000);
    const fullText = Buffer.from(pdfBytes).toString("latin1");
    expect(fullText).not.toContain("CONFIDENTIAL_SELLER_XYZ");
    expect(fullText).not.toContain("hidden@seller.ug");

    // Parse generated PDF to verify clickable URI link annotations for procedure PDF and Taskforce link
    const loadedPdf = await PDFDocument.load(pdfBytes);
    const uris: string[] = [];
    for (const page of loadedPdf.getPages()) {
      const annots = page.node.lookup(PDFName.of("Annots"));
      if (annots instanceof PDFArray) {
        for (let i = 0; i < annots.size(); i++) {
          const annot = loadedPdf.context.lookup(annots.get(i));
          if (annot instanceof PDFDict) {
            const action = annot.lookup(PDFName.of("A"));
            if (action instanceof PDFDict) {
              const uri = action.lookup(PDFName.of("URI"));
              if (uri instanceof PDFString) {
                uris.push(uri.decodeText());
              }
            }
          }
        }
      }
    }
    expect(uris).toContain(procUrl);
    expect(uris).toContain(taskforceUrl);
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
    expect(matchedCustom.procedureScore).toBe(30);
    expect(matchedCustom.score).toBe(100);
    expect(matchedCustom.isMatch).toBe(true);

    // Custom procedure against offer that does NOT support CUSTOM -> procedure mismatch -> NOT a match (70% < 75%)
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
    expect(fallbackStandard.score).toBe(70);
    expect(fallbackStandard.isMatch).toBe(false);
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

  it("allows FOB without destination and matches as long as origin matches (45 Origin / 40 Incoterm / 15 Terms)", () => {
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
    expect(perfectFob.originScore).toBe(45);
    expect(perfectFob.incotermScore).toBe(40);
    expect(perfectFob.procedureScore).toBe(15);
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
    expect(wrongOriginFob.score).toBe(55);
    expect(wrongOriginFob.isMatch).toBe(false);
  });

  it("allows Draft and Archived offers with zero mandatory fields, and enforces the 5 mandatory fields only when Publishing", () => {
    expect(DOCUMENTATION_OPTIONS).toContain("C17 Transit Declaration (T1)");
    expect(DOCUMENTATION_OPTIONS).toContain("Ownership Certificate");

    // Completely empty Draft succeeds with zero mandatory fields
    const emptyDraft = offerFormSchema.safeParse({ status: "DRAFT" });
    expect(emptyDraft.success).toBe(true);

    // Default status (DRAFT) with all fields blank succeeds
    const blankDraft = offerFormSchema.safeParse({
      title: "",
      sellerName: "",
      sellerContactName: "",
      sellerPhone: "",
      sellerNotes: "",
      termsAndConditions: "",
    });
    expect(blankDraft.success).toBe(true);

    // Archived with empty fields also succeeds
    const emptyArchived = offerFormSchema.safeParse({ status: "ARCHIVED" });
    expect(emptyArchived.success).toBe(true);

    const minimalPublishedOffer = {
      status: "PUBLISHED" as const,
      sellerName: "Ashanti Exports Ltd",
      sellerContactName: "Kwame Mensah",
      sellerPhone: "+233 55 123 4567",
      sellerNotes: "https://whatsapp.com/channel/0029Vb6W8BeGE56qMc1mJ21k/101",
      termsAndConditions: "Standard assay and settlement at licensed refinery.",
    };

    const minimalValid = offerFormSchema.safeParse(minimalPublishedOffer);
    expect(minimalValid.success).toBe(true);

    // EXW / FCA published offer with empty destinations succeeds cleanly
    const exwFcaNoDest = offerFormSchema.safeParse({
      ...minimalPublishedOffer,
      originCountry: "Ghana",
      incoterms: ["EXW", "FCA"],
      destinations: [],
      documentation: ["C17 Transit Declaration (T1)", "Ownership Certificate"],
    });
    expect(exwFcaNoDest.success).toBe(true);

    // When PUBLISHED, omitting any of the 5 mandatory fields fails
    for (const key of [
      "sellerName",
      "sellerContactName",
      "sellerPhone",
      "sellerNotes",
      "termsAndConditions",
    ] as const) {
      const missing = offerFormSchema.safeParse({
        ...minimalPublishedOffer,
        [key]: "",
      });
      expect(missing.success).toBe(false);
    }
  });

  it("validates Seller Portfolio inputs (seller profile fields only, excluding offer-specific Taskforce link)", () => {
    const fullSeller = sellerFormSchema.safeParse({
      sellerName: "<b>Ashanti Gold Exports Ltd</b>",
      sellerContactName: "Kwame Mensah",
      sellerPhone: "+233 55 123 4567",
      sellerEmail: "exports@ashantigold.gh",
      sellerAddress: "Plot 14, Airport City, Accra, Ghana",
      sellerNotes: "https://whatsapp.com/channel/should-not-be-stored-on-seller",
      publishSellerName: true,
    });
    expect(fullSeller.success).toBe(true);
    if (fullSeller.success) {
      expect(fullSeller.data.sellerName).toBe("Ashanti Gold Exports Ltd");
      expect(fullSeller.data.publishSellerName).toBe(true);
      expect("sellerNotes" in fullSeller.data).toBe(false);
    }

    const minimalSeller = sellerFormSchema.safeParse({
      sellerName: "Nile Minerals Trading",
      sellerContactName: "Samuel Okello",
      sellerPhone: "+256 77 987 6543",
    });
    expect(minimalSeller.success).toBe(true);
    if (minimalSeller.success) {
      expect(minimalSeller.data.publishSellerName).toBe(false);
    }

    for (const key of ["sellerName", "sellerContactName", "sellerPhone"] as const) {
      const invalid = sellerFormSchema.safeParse({
        sellerName: "Nile Minerals Trading",
        sellerContactName: "Samuel Okello",
        sellerPhone: "+256 77 987 6543",
        [key]: "",
      });
      expect(invalid.success).toBe(false);
    }
  });

  it("supports ESCROW procedure in buyer validation, admin offers, and CIF matching", () => {
    const buyerValid = buyerSubmissionSchema.safeParse({
      destination: "UAE",
      originCountry: "Ghana",
      incoterm: "CIF",
      cifProcedure: "ESCROW",
      transactionRole: "Buyer",
      buyerName: "Jane Doe",
      buyerCompany: "Bullion Desk",
      buyerEmail: "jane@bullion.com",
      buyerPhone: "+971 50 111 2222",
    });
    expect(buyerValid.success).toBe(true);

    const escrowOffer = makeOffer({
      id: "offer-cif-escrow",
      originCountry: "Uganda",
      destinations: ["UAE"],
      incoterms: ["CIF"],
      cifProcedures: ["ESCROW"],
    });

    const matchResult = scoreOffer(
      {
        destination: "UAE",
        originCountry: "Ghana",
        incoterm: "CIF",
        cifProcedure: "ESCROW",
      },
      escrowOffer
    );
    expect(matchResult.procedureScore).toBe(30);
    expect(matchResult.score).toBe(85);
    expect(matchResult.isMatch).toBe(true);
  });

  it("includes Admin Hold in SBLC/DLC/Blocked Funds procedure and validates/formats SWIFT message transfers", () => {
    expect(getCifProcedureLabel("SBLC_DLC_BLOCKED_FUNDS")).toContain("Admin Hold");
    expect(formatSwiftInstruments(["SBLC"])).toBe("SBLC Only");
    expect(formatSwiftInstruments(["SBLC", "DLC"])).toBe("SBLC, DLC");
    expect(formatSwiftInstruments(["SBLC", "DLC", "BLOCKED_FUNDS"])).toBe(
      "SBLC, DLC, Blocked Funds"
    );
    expect(
      formatSwiftInstruments(["SBLC", "DLC", "BLOCKED_FUNDS", "ADMIN_HOLD"])
    ).toBe("All (SBLC, DLC, Blocked Funds & Admin Hold)");

    const validSwiftOffer = offerFormSchema.safeParse({
      status: "PUBLISHED",
      incoterms: ["CIF"],
      cifProcedures: ["SBLC_DLC_BLOCKED_FUNDS"],
      swiftInstruments: ["SBLC", "DLC", "ADMIN_HOLD"],
      sellerName: "Ashanti Exports Ltd",
      sellerContactName: "Kwame Mensah",
      sellerPhone: "+233 55 123 4567",
      sellerNotes: "https://whatsapp.com/channel/0029Vb6W8BeGE56qMc1mJ21k/200",
      termsAndConditions: "Standard SWIFT MT760/MT700 settlement after assay.",
    });
    expect(validSwiftOffer.success).toBe(true);
    if (validSwiftOffer.success) {
      expect(validSwiftOffer.data.swiftInstruments).toEqual([
        "SBLC",
        "DLC",
        "ADMIN_HOLD",
      ]);
    }

    const invalidSwiftCode = offerFormSchema.safeParse({
      status: "DRAFT",
      swiftInstruments: ["INVALID_CODE"],
    });
    expect(invalidSwiftCode.success).toBe(false);
  });

  it("validates and summarizes trial, monthly, and varying 12-month delivery schedules (Trial = Month 1)", () => {
    // Exact example: Trial 100 kg (Mo 1), 300 kg/mo × 3 mos (Mos 2–4), 500 kg/mo × 8 mos (Mos 5–12)
    const summary = getQuantityScheduleSummary({
      trialQuantityKg: 100,
      monthlyQuantityKg: null,
      quantitySchedule: [
        { quantityKg: 300, months: 3 },
        { quantityKg: 500, months: 8 },
      ],
    });
    expect(summary.totalMonths).toBe(12);
    expect(summary.remainingMonths).toBe(0);
    expect(summary.totalVolumeKg).toBe(5000);
    expect(summary.lines).toEqual([
      "Month 1 (Trial): 100 kg",
      "Months 2–4 (3 mos): 300 kg/mo",
      "Months 5–12 (8 mos): 500 kg/mo",
    ]);

    // Steady monthly + trial automatically spans 12 months (1 trial + 11 monthly)
    const steadyWithTrial = getQuantityScheduleSummary({
      trialQuantityKg: 100,
      monthlyQuantityKg: 300,
      quantitySchedule: [],
    });
    expect(steadyWithTrial.totalMonths).toBe(12);
    expect(steadyWithTrial.totalVolumeKg).toBe(3400);

    const basePublished = {
      status: "PUBLISHED" as const,
      sellerName: "Ashanti Exports Ltd",
      sellerContactName: "Kwame Mensah",
      sellerPhone: "+233 55 123 4567",
      sellerNotes: "https://whatsapp.com/channel/0029Vb6W8BeGE56qMc1mJ21k/301",
      termsAndConditions: "Standard assay and settlement at licensed refinery.",
    };

    // Valid 12-month ramp-up schedule passes when PUBLISHED
    const valid12 = offerFormSchema.safeParse({
      ...basePublished,
      trialQuantityKg: 100,
      quantitySchedule: [
        { quantityKg: 300, months: 3 },
        { quantityKg: 500, months: 8 },
      ],
    });
    expect(valid12.success).toBe(true);

    // Incomplete schedule (1 + 3 + 6 = 10 months) fails when PUBLISHED
    const shortSchedule = offerFormSchema.safeParse({
      ...basePublished,
      trialQuantityKg: 100,
      quantitySchedule: [
        { quantityKg: 300, months: 3 },
        { quantityKg: 500, months: 6 },
      ],
    });
    expect(shortSchedule.success).toBe(false);

    // Schedule exceeding 12 months (1 + 5 + 8 = 14 months) fails even as DRAFT
    const overSchedule = offerFormSchema.safeParse({
      status: "DRAFT",
      trialQuantityKg: 100,
      quantitySchedule: [
        { quantityKg: 300, months: 5 },
        { quantityKg: 500, months: 8 },
      ],
    });
    expect(overSchedule.success).toBe(false);

    // Partial schedule under 12 months can still be saved as DRAFT
    const partialDraft = offerFormSchema.safeParse({
      status: "DRAFT",
      trialQuantityKg: 100,
      quantitySchedule: [{ quantityKg: 300, months: 3 }],
    });
    expect(partialDraft.success).toBe(true);
  });
});
