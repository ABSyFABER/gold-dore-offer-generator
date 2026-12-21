import {
  parseUserLocation,
  type CountryRegion,
} from "./countries";

export interface AnalyzableUserAccount {
  id: string;
  location: string;
  city?: string | null;
  emailVerified: boolean;
  newsletterOptIn: boolean;
  activeAlertCount: number;
  leadCount: number;
  createdAt: string;
}

export type AnalyticsRegionLabel = CountryRegion | "Other / Unclassified";

export interface CityCountStat {
  city: string;
  country: string;
  countryCode: string | null;
  count: number;
  sharePct: number;
}

export interface CountryUserStat {
  country: string;
  code: string | null;
  region: AnalyticsRegionLabel;
  count: number;
  sharePct: number;
  verifiedCount: number;
  newsletterCount: number;
  totalLeads: number;
  activeAlertUsers: number;
  latestSignupAt: string;
  isUnclassified: boolean;
  topCities: Array<{ city: string; count: number }>;
}

export interface RegionUserStat {
  region: AnalyticsRegionLabel;
  count: number;
  sharePct: number;
  countryCount: number;
  verifiedCount: number;
  newsletterCount: number;
  topCountries: Array<{
    country: string;
    code: string | null;
    count: number;
  }>;
}

export interface UserLocationAnalysis {
  totalUsers: number;
  verifiedUsers: number;
  verifiedRatePct: number;
  newsletterOptInUsers: number;
  uniqueCountries: number;
  uniqueCities: number;
  uniqueRegions: number;
  unclassifiedUsers: number;
  recent30dUsers: number;
  topCountry: CountryUserStat | null;
  topRegion: RegionUserStat | null;
  byCountry: CountryUserStat[];
  byCity: CityCountStat[];
  byRegion: RegionUserStat[];
}

export const UNCLASSIFIED_COUNTRY_LABEL = "Unspecified / Legacy";
export const UNCLASSIFIED_REGION_LABEL: AnalyticsRegionLabel =
  "Other / Unclassified";

function roundPct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}

export function resolveUserGeography(
  rawLocation: string,
  rawCity?: string | null
): {
  country: string;
  city: string;
  code: string | null;
  region: AnalyticsRegionLabel;
  isUnclassified: boolean;
} {
  const parsed = parseUserLocation(rawLocation, rawCity);
  if (parsed.country) {
    return {
      country: parsed.country.name,
      city: parsed.city,
      code: parsed.country.code,
      region: parsed.country.region,
      isUnclassified: false,
    };
  }
  return {
    country: UNCLASSIFIED_COUNTRY_LABEL,
    city: parsed.city,
    code: null,
    region: UNCLASSIFIED_REGION_LABEL,
    isUnclassified: true,
  };
}

export function analyzeUserLocations(
  users: readonly AnalyzableUserAccount[],
  nowMs: number = Date.now()
): UserLocationAnalysis {
  const totalUsers = users.length;
  let verifiedUsers = 0;
  let newsletterOptInUsers = 0;
  let unclassifiedUsers = 0;
  let recent30dUsers = 0;

  const thirtyDaysAgoMs = nowMs - 30 * 24 * 60 * 60 * 1000;

  const countryMap = new Map<
    string,
    {
      country: string;
      code: string | null;
      region: AnalyticsRegionLabel;
      count: number;
      verifiedCount: number;
      newsletterCount: number;
      totalLeads: number;
      activeAlertUsers: number;
      latestSignupAt: string;
      isUnclassified: boolean;
      cityCounts: Map<string, { label: string; count: number }>;
    }
  >();

  const globalCityMap = new Map<
    string,
    {
      city: string;
      country: string;
      countryCode: string | null;
      count: number;
    }
  >();

  for (const user of users) {
    if (user.emailVerified) verifiedUsers += 1;
    if (user.newsletterOptIn) newsletterOptInUsers += 1;

    const createdMs = Date.parse(user.createdAt);
    if (Number.isFinite(createdMs) && createdMs >= thirtyDaysAgoMs) {
      recent30dUsers += 1;
    }

    const geo = resolveUserGeography(user.location, user.city);
    if (geo.isUnclassified) unclassifiedUsers += 1;

    const key = geo.code ?? "__UNCLASSIFIED__";
    let countryEntry = countryMap.get(key);
    if (!countryEntry) {
      countryEntry = {
        country: geo.country,
        code: geo.code,
        region: geo.region,
        count: 0,
        verifiedCount: 0,
        newsletterCount: 0,
        totalLeads: 0,
        activeAlertUsers: 0,
        latestSignupAt: user.createdAt,
        isUnclassified: geo.isUnclassified,
        cityCounts: new Map(),
      };
      countryMap.set(key, countryEntry);
    }

    countryEntry.count += 1;
    if (user.emailVerified) countryEntry.verifiedCount += 1;
    if (user.newsletterOptIn) countryEntry.newsletterCount += 1;
    countryEntry.totalLeads += user.leadCount;
    if (user.activeAlertCount > 0) countryEntry.activeAlertUsers += 1;
    if (user.createdAt > countryEntry.latestSignupAt) {
      countryEntry.latestSignupAt = user.createdAt;
    }

    if (geo.city) {
      const normCity = geo.city.trim().toLowerCase();
      const existingCity = countryEntry.cityCounts.get(normCity);
      if (existingCity) {
        existingCity.count += 1;
      } else {
        countryEntry.cityCounts.set(normCity, { label: geo.city, count: 1 });
      }

      const globalCityKey = `${key}::${normCity}`;
      const existingGlobal = globalCityMap.get(globalCityKey);
      if (existingGlobal) {
        existingGlobal.count += 1;
      } else {
        globalCityMap.set(globalCityKey, {
          city: geo.city,
          country: geo.country,
          countryCode: geo.code,
          count: 1,
        });
      }
    }
  }

  const byCountry: CountryUserStat[] = Array.from(countryMap.values())
    .map((entry) => ({
      country: entry.country,
      code: entry.code,
      region: entry.region,
      count: entry.count,
      sharePct: roundPct(entry.count, totalUsers),
      verifiedCount: entry.verifiedCount,
      newsletterCount: entry.newsletterCount,
      totalLeads: entry.totalLeads,
      activeAlertUsers: entry.activeAlertUsers,
      latestSignupAt: entry.latestSignupAt,
      isUnclassified: entry.isUnclassified,
      topCities: Array.from(entry.cityCounts.values())
        .map((c) => ({ city: c.label, count: c.count }))
        .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city))
        .slice(0, 5),
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      if (a.isUnclassified !== b.isUnclassified) {
        return a.isUnclassified ? 1 : -1;
      }
      return a.country.localeCompare(b.country);
    });

  const byCity: CityCountStat[] = Array.from(globalCityMap.values())
    .map((c) => ({
      ...c,
      sharePct: roundPct(c.count, totalUsers),
    }))
    .sort(
      (a, b) =>
        b.count - a.count ||
        a.city.localeCompare(b.city) ||
        a.country.localeCompare(b.country)
    );

  const regionMap = new Map<
    AnalyticsRegionLabel,
    {
      region: AnalyticsRegionLabel;
      count: number;
      countryCount: number;
      verifiedCount: number;
      newsletterCount: number;
      countries: Array<{ country: string; code: string | null; count: number }>;
    }
  >();

  for (const c of byCountry) {
    const existing = regionMap.get(c.region);
    if (!existing) {
      regionMap.set(c.region, {
        region: c.region,
        count: c.count,
        countryCount: c.isUnclassified ? 0 : 1,
        verifiedCount: c.verifiedCount,
        newsletterCount: c.newsletterCount,
        countries: c.isUnclassified
          ? []
          : [{ country: c.country, code: c.code, count: c.count }],
      });
    } else {
      existing.count += c.count;
      if (!c.isUnclassified) {
        existing.countryCount += 1;
        existing.countries.push({
          country: c.country,
          code: c.code,
          count: c.count,
        });
      }
      existing.verifiedCount += c.verifiedCount;
      existing.newsletterCount += c.newsletterCount;
    }
  }

  const byRegion: RegionUserStat[] = Array.from(regionMap.values())
    .map((r) => ({
      region: r.region,
      count: r.count,
      sharePct: roundPct(r.count, totalUsers),
      countryCount: r.countryCount,
      verifiedCount: r.verifiedCount,
      newsletterCount: r.newsletterCount,
      topCountries: r.countries
        .sort((a, b) => b.count - a.count || a.country.localeCompare(b.country))
        .slice(0, 3),
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      if (a.region === UNCLASSIFIED_REGION_LABEL) return 1;
      if (b.region === UNCLASSIFIED_REGION_LABEL) return -1;
      return a.region.localeCompare(b.region);
    });

  const classifiedCountries = byCountry.filter((c) => !c.isUnclassified);
  const classifiedRegions = byRegion.filter(
    (r) => r.region !== UNCLASSIFIED_REGION_LABEL
  );

  return {
    totalUsers,
    verifiedUsers,
    verifiedRatePct: roundPct(verifiedUsers, totalUsers),
    newsletterOptInUsers,
    uniqueCountries: classifiedCountries.length,
    uniqueCities: byCity.length,
    uniqueRegions: classifiedRegions.length,
    unclassifiedUsers,
    recent30dUsers,
    topCountry: classifiedCountries[0] ?? byCountry[0] ?? null,
    topRegion: classifiedRegions[0] ?? byRegion[0] ?? null,
    byCountry,
    byCity,
    byRegion,
  };
}
