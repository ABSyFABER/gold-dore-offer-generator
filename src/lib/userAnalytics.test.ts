import { describe, expect, it } from "vitest";
import {
  MAJOR_CITIES_BY_COUNTRY_CODE,
  filterMajorCities,
  getMajorCitiesForCountry,
} from "./cities";
import {
  COUNTRIES,
  filterCountries,
  getCountryFlag,
  isCanonicalCountryName,
  parseUserLocation,
  resolveCountry,
} from "./countries";
import {
  UNCLASSIFIED_COUNTRY_LABEL,
  UNCLASSIFIED_REGION_LABEL,
  analyzeUserLocations,
  type AnalyzableUserAccount,
} from "./userAnalytics";
import { userProfileUpdateSchema, userRegistrationSchema } from "./validation";

describe("Country & Major Cities Catalog", () => {
  it("contains canonical ISO countries with unique codes, names, and major cities coverage", () => {
    expect(COUNTRIES.length).toBeGreaterThanOrEqual(190);
    const codes = new Set(COUNTRIES.map((c) => c.code));
    const names = new Set(COUNTRIES.map((c) => c.name));
    expect(codes.size).toBe(COUNTRIES.length);
    expect(names.size).toBe(COUNTRIES.length);

    // Every country in the catalog should have at least 1 major city listed
    for (const c of COUNTRIES) {
      const cities = getMajorCitiesForCountry(c.code);
      expect(cities.length, `Missing major cities for ${c.name} (${c.code})`).toBeGreaterThan(0);
    }
    expect(Object.keys(MAJOR_CITIES_BY_COUNTRY_CODE).length).toBeGreaterThanOrEqual(
      COUNTRIES.length
    );

    expect(isCanonicalCountryName("Senegal")).toBe(true);
    expect(isCanonicalCountryName("United Arab Emirates")).toBe(true);
    expect(isCanonicalCountryName("Atlantis")).toBe(false);
  });

  it("resolves canonical names, ISO codes, aliases, and legacy city/country strings", () => {
    expect(resolveCountry("Switzerland")?.code).toBe("CH");
    expect(resolveCountry("AE")?.name).toBe("United Arab Emirates");
    expect(resolveCountry("UAE")?.name).toBe("United Arab Emirates");
    expect(resolveCountry("Dubai, UAE")?.name).toBe("United Arab Emirates");
    expect(resolveCountry("Zurich, Switzerland")?.name).toBe("Switzerland");
    expect(resolveCountry("Dakar / Senegal")?.name).toBe("Senegal");
    expect(resolveCountry("Ivory Coast")?.name).toBe("Côte d'Ivoire");
    expect(resolveCountry("DR Congo")?.name).toBe(
      "Democratic Republic of the Congo"
    );
    expect(resolveCountry("UK")?.name).toBe("United Kingdom");
    expect(resolveCountry("USA")?.name).toBe("United States");
    expect(resolveCountry("Unknown Planet 99")).toBeNull();
    expect(resolveCountry("")).toBeNull();
  });

  it("parses legacy user locations (e.g. 'Dubai' or 'Zurich, Switzerland') into canonical country + city", () => {
    const legacyDubai = parseUserLocation("Dubai", "");
    expect(legacyDubai.country?.name).toBe("United Arab Emirates");
    expect(legacyDubai.city).toBe("Dubai");
    expect(legacyDubai.formatted).toBe("Dubai, United Arab Emirates");
    expect(legacyDubai.needsLocationUpdate).toBe(true);

    const structuredDubai = parseUserLocation("United Arab Emirates", "Dubai");
    expect(structuredDubai.country?.name).toBe("United Arab Emirates");
    expect(structuredDubai.city).toBe("Dubai");
    expect(structuredDubai.needsLocationUpdate).toBe(false);

    const smallerCustomCity = parseUserLocation("Senegal", "Saly");
    expect(smallerCustomCity.country?.name).toBe("Senegal");
    expect(smallerCustomCity.city).toBe("Saly");
    expect(smallerCustomCity.formatted).toBe("Saly, Senegal");
    expect(smallerCustomCity.needsLocationUpdate).toBe(false);

    const legacyCombo = parseUserLocation("Küssnacht, Switzerland", "");
    expect(legacyCombo.country?.name).toBe("Switzerland");
    expect(legacyCombo.city).toBe("Küssnacht");
  });

  it("filters countries and major cities cleanly and generates flag emojis", () => {
    expect(getCountryFlag("AE")).toBe("🇦🇪");
    expect(getCountryFlag("SN")).toBe("🇸🇳");
    expect(getCountryFlag(null)).toBe("🌐");

    expect(filterCountries("UAE")[0]?.name).toBe("United Arab Emirates");
    expect(filterCountries("seneg")[0]?.name).toBe("Senegal");

    expect(filterMajorCities("AE", "dub")).toContain("Dubai");
    expect(filterMajorCities("SN", "dak")).toContain("Dakar");
    expect(filterMajorCities("SN", "Saly")).toEqual([]);
  });

  it("validates country + major or custom smaller city in registration and profile schemas", () => {
    const regCustomCity = userRegistrationSchema.safeParse({
      name: "Awa Diallo",
      email: "awa@golddesk.sn",
      location: "Senegal",
      city: "Saly",
      whatsappNumber: "+221 77 123 4567",
      password: "secure-password-123",
    });
    expect(regCustomCity.success).toBe(true);
    if (regCustomCity.success) {
      expect(regCustomCity.data.location).toBe("Senegal");
      expect(regCustomCity.data.city).toBe("Saly");
    }

    const regLegacyAlias = userRegistrationSchema.safeParse({
      name: "Omar Al-Mansoor",
      email: "omar@bullion.ae",
      location: "Dubai, UAE",
      city: "Dubai",
      whatsappNumber: "+971 50 123 4567",
      password: "secure-password-123",
    });
    expect(regLegacyAlias.success).toBe(true);
    if (regLegacyAlias.success) {
      expect(regLegacyAlias.data.location).toBe("United Arab Emirates");
      expect(regLegacyAlias.data.city).toBe("Dubai");
    }

    const regInvalidCountry = userRegistrationSchema.safeParse({
      name: "Invalid User",
      email: "invalid@example.com",
      location: "Mars Colony 4",
      city: "Olympus",
      whatsappNumber: "+1 555 123 4567",
      password: "secure-password-123",
    });
    expect(regInvalidCountry.success).toBe(false);

    const profileOk = userProfileUpdateSchema.safeParse({
      name: "Awa Diallo",
      company: "Dakar Bullion",
      location: "CH",
      city: "Küssnacht",
      whatsappNumber: "+41 44 555 0100",
    });
    expect(profileOk.success).toBe(true);
    if (profileOk.success) {
      expect(profileOk.data.location).toBe("Switzerland");
      expect(profileOk.data.city).toBe("Küssnacht");
    }
  });
});

describe("Admin User Location Analytics", () => {
  it("handles empty user lists cleanly", () => {
    const result = analyzeUserLocations([], Date.parse("2026-12-21T12:00:00Z"));
    expect(result.totalUsers).toBe(0);
    expect(result.uniqueCountries).toBe(0);
    expect(result.uniqueCities).toBe(0);
    expect(result.uniqueRegions).toBe(0);
    expect(result.topCountry).toBeNull();
    expect(result.topRegion).toBeNull();
    expect(result.byCountry).toEqual([]);
    expect(result.byCity).toEqual([]);
    expect(result.byRegion).toEqual([]);
  });

  it("aggregates users by country, city, and region, normalizing legacy locations", () => {
    const now = Date.parse("2026-12-21T12:00:00Z");
    const users: AnalyzableUserAccount[] = [
      {
        id: "u1",
        location: "United Arab Emirates",
        city: "Dubai",
        emailVerified: true,
        newsletterOptIn: true,
        activeAlertCount: 2,
        leadCount: 3,
        createdAt: "2026-12-20T10:00:00Z",
      },
      {
        id: "u2",
        location: "Dubai", // legacy single-city entry -> UAE + Dubai
        city: "",
        emailVerified: true,
        newsletterOptIn: false,
        activeAlertCount: 1,
        leadCount: 1,
        createdAt: "2026-12-18T10:00:00Z",
      },
      {
        id: "u3",
        location: "Senegal",
        city: "Saly", // custom smaller city
        emailVerified: false,
        newsletterOptIn: true,
        activeAlertCount: 0,
        leadCount: 2,
        createdAt: "2026-12-15T10:00:00Z",
      },
      {
        id: "u4",
        location: "Switzerland",
        city: "Zurich",
        emailVerified: true,
        newsletterOptIn: true,
        activeAlertCount: 1,
        leadCount: 0,
        createdAt: "2026-10-01T10:00:00Z",
      },
      {
        id: "u5",
        location: "Narnia",
        city: "",
        emailVerified: false,
        newsletterOptIn: false,
        activeAlertCount: 0,
        leadCount: 0,
        createdAt: "2026-12-19T10:00:00Z",
      },
    ];

    const result = analyzeUserLocations(users, now);

    expect(result.totalUsers).toBe(5);
    expect(result.verifiedUsers).toBe(3);
    expect(result.verifiedRatePct).toBe(60);
    expect(result.newsletterOptInUsers).toBe(3);
    expect(result.uniqueCountries).toBe(3);
    expect(result.uniqueCities).toBe(3); // Dubai, Saly, Zurich
    expect(result.uniqueRegions).toBe(3);
    expect(result.unclassifiedUsers).toBe(1);
    expect(result.recent30dUsers).toBe(4);

    expect(result.topCountry?.country).toBe("United Arab Emirates");
    expect(result.topCountry?.count).toBe(2);
    expect(result.topCountry?.topCities).toEqual([{ city: "Dubai", count: 2 }]);
    expect(result.byCity[0]?.city).toBe("Dubai");
    expect(result.byCity[0]?.count).toBe(2);

    const unclassifiedCountry = result.byCountry.find(
      (c) => c.country === UNCLASSIFIED_COUNTRY_LABEL
    );
    expect(unclassifiedCountry?.count).toBe(1);
    expect(unclassifiedCountry?.isUnclassified).toBe(true);
    expect(unclassifiedCountry?.region).toBe(UNCLASSIFIED_REGION_LABEL);
  });
});
