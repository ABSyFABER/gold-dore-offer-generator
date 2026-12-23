import { describe, expect, it } from "vitest";
import {
  NEWSLETTER_CONTACT_NOTE,
  buildContactEmails,
  buildNewsletterContactPayload,
  formatContactFirstName,
  pushNewsletterContactsToGoogle,
  resolveContactLastName,
  verifyContactsSyncBearerToken,
} from "./contactsSync";

describe("Google Contacts newsletter formatting & sync", () => {
  it("formats firstName as full name + canonical country without duplication", () => {
    expect(formatContactFirstName("Edna De Abreu", "South Africa", "Port Elizabeth")).toBe(
      "Edna De Abreu South Africa"
    );
    expect(formatContactFirstName("Alex   Vance", "UAE", "Dubai")).toBe(
      "Alex Vance United Arab Emirates"
    );
    expect(formatContactFirstName("Jacques Huts Belgium", "Belgium")).toBe(
      "Jacques Huts Belgium"
    );
  });

  it("maps roles strictly to Gold Buyer or Gold Facilitator", () => {
    expect(resolveContactLastName("Buyer")).toBe("Gold Buyer");
    expect(resolveContactLastName("Facilitator")).toBe("Gold Facilitator");
    expect(resolveContactLastName("Mandate")).toBe("Gold Facilitator");
    expect(resolveContactLastName(null)).toBe("Gold Buyer");
  });

  it("separates corporate email (Work) and Gmail address (Gmail)", () => {
    const dual = buildContactEmails(
      "elena@helvetia-bullion.ch",
      "elena.rostova@gmail.com"
    );
    expect(dual.workEmail).toBe("elena@helvetia-bullion.ch");
    expect(dual.gmailEmail).toBe("elena.rostova@gmail.com");
    expect(dual.emails).toEqual([
      { value: "elena@helvetia-bullion.ch", type: "Work" },
      { value: "elena.rostova@gmail.com", type: "Gmail" },
    ]);

    const gmailOnly = buildContactEmails("saintsgoldandall@gmail.com", null);
    expect(gmailOnly.workEmail).toBeNull();
    expect(gmailOnly.gmailEmail).toBe("saintsgoldandall@gmail.com");
    expect(gmailOnly.emails).toEqual([
      { value: "saintsgoldandall@gmail.com", type: "Gmail" },
    ]);

    const workOnly = buildContactEmails("desk@bullion.ae", null);
    expect(workOnly.workEmail).toBe("desk@bullion.ae");
    expect(workOnly.gmailEmail).toBeNull();
    expect(workOnly.emails).toEqual([
      { value: "desk@bullion.ae", type: "Work" },
    ]);

    const duplicateGmail = buildContactEmails(
      "person@gmail.com",
      "PERSON@GMAIL.COM"
    );
    expect(duplicateGmail.workEmail).toBeNull();
    expect(duplicateGmail.gmailEmail).toBe("person@gmail.com");
    expect(duplicateGmail.emails).toEqual([
      { value: "person@gmail.com", type: "Gmail" },
    ]);
  });

  it("builds complete newsletter contact payload with required note", () => {
    const payload = buildNewsletterContactPayload({
      id: "user-1",
      name: "Elena Rostova",
      email: "elena@helvetia-bullion.ch",
      gmailAddress: "elena.rostova@gmail.com",
      company: "Helvetia Bullion AG",
      location: "Switzerland",
      city: "Zurich",
      whatsappNumber: "+41 79 123 45 67",
      transactionRole: "Buyer",
      newsletterOptIn: true,
      newsletterOptInAt: "2026-12-23T10:00:00.000Z",
      googleContactResourceName: null,
    });

    expect(payload).toEqual({
      userId: "user-1",
      firstName: "Elena Rostova Switzerland",
      lastName: "Gold Buyer",
      workEmail: "elena@helvetia-bullion.ch",
      gmailEmail: "elena.rostova@gmail.com",
      emails: [
        { value: "elena@helvetia-bullion.ch", type: "Work" },
        { value: "elena.rostova@gmail.com", type: "Gmail" },
      ],
      whatsapp: "+41 79 123 45 67",
      company: "Helvetia Bullion AG",
      country: "Switzerland",
      city: "Zurich",
      role: "Buyer",
      notes: NEWSLETTER_CONTACT_NOTE,
      optedInAt: "2026-12-23T10:00:00.000Z",
      resourceName: null,
    });
  });

  it("skips cleanly when webhook URL is not configured", async () => {
    const payload = buildNewsletterContactPayload({
      id: "user-2",
      name: "Edna De Abreu",
      email: "saintsgoldandall@gmail.com",
      location: "South Africa",
      whatsappNumber: "+27769235921",
      transactionRole: "Facilitator",
      newsletterOptIn: true,
    });

    const result = await pushNewsletterContactsToGoogle([payload], {
      webhookUrl: "",
      webhookSecret: "",
    });
    expect(result.status).toBe("skipped");
  });

  it("posts formatted payload to Google Apps Script webhook and parses resourceName", async () => {
    const payload = buildNewsletterContactPayload({
      id: "user-3",
      name: "Edna De Abreu",
      email: "edna@saintsgold.co.za",
      gmailAddress: "saintsgoldandall@gmail.com",
      company: "Saints Gold and All Pty Ltd",
      location: "South Africa",
      city: "Port Elizabeth",
      whatsappNumber: "+27769235921",
      transactionRole: "Facilitator",
      newsletterOptIn: true,
    });

    let capturedBody: Record<string, unknown> | null = null;
    const mockFetch: typeof fetch = async (_url, init) => {
      capturedBody = JSON.parse(String(init?.body ?? "{}"));
      return new Response(
        JSON.stringify({
          ok: true,
          results: [
            {
              userId: "user-3",
              status: "SYNCED",
              action: "created",
              resourceName: "people/c999999999",
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    };

    const result = await pushNewsletterContactsToGoogle([payload], {
      webhookUrl: "https://script.google.com/macros/s/test/exec",
      webhookSecret: "top-secret-key",
      fetchImpl: mockFetch,
    });

    expect(result.status).toBe("synced");
    if (result.status === "synced") {
      expect(result.syncedCount).toBe(1);
      expect(result.failedCount).toBe(0);
      expect(result.results[0]?.resourceName).toBe("people/c999999999");
    }
    expect(capturedBody).not.toBeNull();
    expect((capturedBody as unknown as { secret: string }).secret).toBe(
      "top-secret-key"
    );
  });

  it("verifies bearer and query secrets using constant-time comparison", () => {
    expect(
      verifyContactsSyncBearerToken("Bearer my-secret-123", null, "my-secret-123")
    ).toBe(true);
    expect(
      verifyContactsSyncBearerToken(null, "my-secret-123", "my-secret-123")
    ).toBe(true);
    expect(
      verifyContactsSyncBearerToken("Bearer wrong", null, "my-secret-123")
    ).toBe(false);
    expect(verifyContactsSyncBearerToken("Bearer any", null, "")).toBe(false);
  });
});
