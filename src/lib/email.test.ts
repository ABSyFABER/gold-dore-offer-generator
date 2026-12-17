import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_BOOKING_URL,
  DEFAULT_NOTIFICATION_EMAIL,
  DEFAULT_NOTIFICATION_FROM_EMAIL,
} from "./constants";
import {
  RESEND_API_URL,
  buildAccountVerificationEmail,
  buildMatchingOfferAlertEmail,
  buildTailoredOfferEmail,
  buildUnmatchedLeadEmail,
  sendAccountVerificationEmail,
  sendMatchingOfferAlertEmail,
  sendResendEmail,
  sendTailoredOfferNotification,
  sendUnmatchedLeadNotification,
  type TailoredOfferNotificationInput,
  type UnmatchedLeadNotificationInput,
} from "./email";

function makeUnmatchedInput(
  overrides: Partial<UnmatchedLeadNotificationInput> = {}
): UnmatchedLeadNotificationInput {
  return {
    leadId: "lead-12345678",
    createdAt: "2026-12-17T16:30:00.000Z",
    transactionRole: "Buyer",
    buyerName: "Jane Doe",
    buyerCompany: "Helvetia Bullion AG",
    buyerEmail: "jane@helvetiabullion.ch",
    buyerPhone: "+41 44 555 0199",
    incoterm: "CIF",
    originCountry: "Mali",
    destination: "Other",
    customDestination: "Zurich, Switzerland",
    fcaRefinery: null,
    cifProcedure: "SBLC_DLC_BLOCKED_FUNDS",
    fobExwPaymentPref: null,
    quantityKg: 150,
    priceBasisNote: "LBMA minus 7% Net",
    purityExpectation: "96%+",
    timeline: "Immediate trial + 12 months",
    remarks: "Looking for direct refinery delivery.",
    bestScore: 55,
    closestOfferRef: "GPT-OFFER-2026-004 (55%)",
    bookingUrl: DEFAULT_BOOKING_URL,
    adminUrl: "https://gold.absyfaberconsulting.de/admin",
    ...overrides,
  };
}

function makeTailoredInput(
  overrides: Partial<TailoredOfferNotificationInput> = {}
): TailoredOfferNotificationInput {
  return {
    quoteRequestId: "qr-98765432",
    referenceCode: "QR-98765432",
    leadId: "lead-12345678",
    createdAt: "2026-12-17T16:35:00.000Z",
    transactionRole: "Mandate",
    buyerName: "Marcus Vance",
    buyerCompany: "Vance Capital DMCC",
    buyerEmail: "mvance@vancecapital.ae",
    buyerPhone: "+971 50 555 0101",
    incoterm: "FCA",
    originCountry: "Tanzania",
    destination: null,
    customDestination: null,
    bestMatchScore: 40,
    targetQuantityKg: 200,
    targetPricing: "LBMA -6% Net",
    deliveryTimeline: "Q1 2027",
    preferredTerms: "Prefer Emirates Gold assay with T+1 MT103 settlement.",
    adminUrl: "https://gold.absyfaberconsulting.de/admin",
    ...overrides,
  };
}

describe("Resend Email Notifications", () => {
  it("renders unmatched lead notice with complete details, replyTo, and HTML escaping", () => {
    const email = buildUnmatchedLeadEmail(
      makeUnmatchedInput({
        buyerName: 'Jane <script>alert("xss")</script>',
        buyerCompany: "A & B Bullion",
        remarks: "Notes with <b>tags</b> & 'quotes'",
      })
    );

    expect(email.subject).toBe(
      "[Unmatched Lead] A & B Bullion — Mali (CIF) | 55% Fit"
    );
    expect(email.replyTo).toBe("jane@helvetiabullion.ch");
    expect(email.html).toContain(
      "Jane &lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;"
    );
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("Other (Zurich, Switzerland)");
    expect(email.html).toContain("SBLC / DLC / Blocked Funds / Admin Hold");
    expect(email.html).toContain("GPT-OFFER-2026-004 (55%)");
    expect(email.html).toContain("https://gold.absyfaberconsulting.de/admin");
    expect(email.text).toContain("UNMATCHED BUYER REQUIREMENT");
    expect(email.text).toContain("Best Current Fit: 55% (Qualification threshold: 75%)");
  });

  it("renders tailored offer request notice with reference code and specifications", () => {
    const email = buildTailoredOfferEmail(makeTailoredInput());

    expect(email.subject).toBe(
      "[Tailored Offer Request QR-98765432] Vance Capital DMCC — Tanzania (FCA)"
    );
    expect(email.replyTo).toBe("mvance@vancecapital.ae");
    expect(email.html).toContain("QR-98765432");
    expect(email.html).toContain("N/A (Origin / Local Settlement)");
    expect(email.html).toContain(
      "Prefer Emirates Gold assay with T+1 MT103 settlement."
    );
    expect(email.text).toContain("TAILORED OFFER REQUEST (QR-98765432)");
    expect(email.text).toContain("Target Quantity: 200 kg");
  });

  it("skips delivery gracefully when RESEND_API_KEY is missing", async () => {
    const fetchMock = vi.fn();
    const result = await sendUnmatchedLeadNotification(makeUnmatchedInput(), {
      apiKey: "",
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(result).toEqual({
      status: "skipped",
      reason: "RESEND_API_KEY is not configured.",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends unmatched lead notice to gold@absyfaberconsulting.de via Resend HTTP API", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "email_abc123" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const result = await sendUnmatchedLeadNotification(makeUnmatchedInput(), {
      apiKey: "re_test_key_123",
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(result).toEqual({
      status: "sent",
      id: "email_abc123",
      to: DEFAULT_NOTIFICATION_EMAIL,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(RESEND_API_URL);
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({
      Authorization: "Bearer re_test_key_123",
      "Content-Type": "application/json",
    });

    const parsedBody = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(parsedBody.to).toEqual(["gold@absyfaberconsulting.de"]);
    expect(parsedBody.from).toBe(DEFAULT_NOTIFICATION_FROM_EMAIL);
    expect(parsedBody.reply_to).toBe("jane@helvetiabullion.ch");
    expect(parsedBody.subject).toContain("[Unmatched Lead]");
  });

  it("returns failed result without throwing on Resend HTTP errors or network errors", async () => {
    const errorFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ message: "Domain is not verified" }),
        { status: 403, statusText: "Forbidden" }
      )
    );

    const httpFail = await sendTailoredOfferNotification(makeTailoredInput(), {
      apiKey: "re_test_key_123",
      fetchImpl: errorFetch as unknown as typeof fetch,
    });

    expect(httpFail.status).toBe("failed");
    if (httpFail.status === "failed") {
      expect(httpFail.httpStatus).toBe(403);
      expect(httpFail.error).toContain("Domain is not verified");
    }

    const networkFetch = vi
      .fn()
      .mockRejectedValue(new Error("connect ETIMEDOUT"));

    const networkFail = await sendResendEmail(
      { subject: "Test", html: "<p>Test</p>", text: "Test" },
      {
        apiKey: "re_test_key_123",
        fetchImpl: networkFetch as unknown as typeof fetch,
      }
    );

    expect(networkFail).toEqual({
      status: "failed",
      error: "connect ETIMEDOUT",
    });
  });

  it("renders and sends account confirmation email to the user's address", async () => {
    const verificationUrl =
      "https://gold.absyfaberconsulting.de/api/account/verify?token=abc123token";
    const built = buildAccountVerificationEmail({
      recipientName: "Alexander Vance",
      recipientEmail: "alex@bulliondesk.ae",
      verificationUrl,
    });

    expect(built.subject).toContain("Confirm your Gold Offer Generator account");
    expect(built.html).toContain(verificationUrl);
    expect(built.text).toContain(verificationUrl);
    expect(built.replyTo).toBe(DEFAULT_NOTIFICATION_EMAIL);

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "email_verify_1" }), { status: 200 })
    );
    const res = await sendAccountVerificationEmail(
      {
        recipientName: "Alexander Vance",
        recipientEmail: "alex@bulliondesk.ae",
        verificationUrl,
      },
      {
        apiKey: "re_test_key_123",
        fetchImpl: fetchMock as unknown as typeof fetch,
      }
    );

    expect(res).toEqual({
      status: "sent",
      id: "email_verify_1",
      to: "alex@bulliondesk.ae",
    });
    const parsedBody = JSON.parse(
      String((fetchMock.mock.calls[0][1] as RequestInit).body)
    ) as Record<string, unknown>;
    expect(parsedBody.to).toEqual(["alex@bulliondesk.ae"]);
  });

  it("renders and sends matching offer alert email respecting pricing confidentiality", async () => {
    const built = buildMatchingOfferAlertEmail({
      recipientName: "Jane Doe",
      recipientEmail: "jane@helvetiabullion.ch",
      offerReferenceCode: "GPT-OFFER-2026-205",
      offerOriginCountry: "Ghana",
      offerDestinations: ["UAE"],
      offerIncoterms: ["CIF"],
      offerQuantityMinKg: 50,
      offerQuantityMaxKg: 300,
      offerPurityRange: "96%+",
      offerPricingBasis: "LBMA -7% Gross / -5% Net",
      offerShowPriceToBuyer: false,
      offerValidityText: "14 days",
      matchSummaryLines: [
        "Your unmatched CIF requirement (Ghana → UAE) now matches at 100% fit",
      ],
      offerPdfUrl: "https://gold.absyfaberconsulting.de/api/offers/offer-205/pdf",
      accountUrl: "https://gold.absyfaberconsulting.de/account",
    });

    expect(built.subject).toContain("GPT-OFFER-2026-205");
    expect(built.html).toContain("Confidential — disclosed upon consultation");
    expect(built.html).not.toContain("LBMA -7% Gross");
    expect(built.html).toContain("/api/offers/offer-205/pdf");

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "email_alert_1" }), { status: 200 })
    );
    const res = await sendMatchingOfferAlertEmail(
      {
        recipientName: "Jane Doe",
        recipientEmail: "jane@helvetiabullion.ch",
        offerReferenceCode: "GPT-OFFER-2026-205",
        offerOriginCountry: "Ghana",
        offerDestinations: ["UAE"],
        offerIncoterms: ["CIF"],
        offerQuantityMinKg: 50,
        offerQuantityMaxKg: 300,
        offerPurityRange: "96%+",
        offerPricingBasis: "LBMA -7% Gross / -5% Net",
        offerShowPriceToBuyer: false,
        offerValidityText: "14 days",
        matchSummaryLines: ["Saved alert match"],
        offerPdfUrl: "https://gold.absyfaberconsulting.de/api/offers/offer-205/pdf",
      },
      {
        apiKey: "re_test_key_123",
        fetchImpl: fetchMock as unknown as typeof fetch,
      }
    );

    expect(res).toEqual({
      status: "sent",
      id: "email_alert_1",
      to: "jane@helvetiabullion.ch",
    });
  });
});
