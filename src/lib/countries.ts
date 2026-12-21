import {
  findCountryCodeByMajorCity,
  findExactMajorCity,
} from "./cities";

export const COUNTRY_REGIONS = [
  "Africa",
  "Middle East",
  "Europe",
  "Asia-Pacific",
  "North America",
  "Latin America & Caribbean",
] as const;

export type CountryRegion = (typeof COUNTRY_REGIONS)[number];

export interface CountryOption {
  code: string;
  name: string;
  region: CountryRegion;
  aliases?: readonly string[];
}

/**
 * Comprehensive ISO 3166-1 country & major trading jurisdiction directory,
 * sorted alphabetically by canonical English name.
 */
export const COUNTRIES: readonly CountryOption[] = [
  { code: "AF", name: "Afghanistan", region: "Asia-Pacific" },
  { code: "AL", name: "Albania", region: "Europe" },
  { code: "DZ", name: "Algeria", region: "Africa" },
  { code: "AD", name: "Andorra", region: "Europe" },
  { code: "AO", name: "Angola", region: "Africa" },
  { code: "AG", name: "Antigua and Barbuda", region: "Latin America & Caribbean" },
  { code: "AR", name: "Argentina", region: "Latin America & Caribbean" },
  { code: "AM", name: "Armenia", region: "Asia-Pacific" },
  { code: "AU", name: "Australia", region: "Asia-Pacific", aliases: ["AUS", "Sydney", "Melbourne"] },
  { code: "AT", name: "Austria", region: "Europe", aliases: ["Vienna"] },
  { code: "AZ", name: "Azerbaijan", region: "Asia-Pacific" },
  { code: "BS", name: "Bahamas", region: "Latin America & Caribbean", aliases: ["The Bahamas"] },
  { code: "BH", name: "Bahrain", region: "Middle East", aliases: ["Manama"] },
  { code: "BD", name: "Bangladesh", region: "Asia-Pacific" },
  { code: "BB", name: "Barbados", region: "Latin America & Caribbean" },
  { code: "BY", name: "Belarus", region: "Europe" },
  { code: "BE", name: "Belgium", region: "Europe", aliases: ["Brussels", "Antwerp"] },
  { code: "BZ", name: "Belize", region: "Latin America & Caribbean" },
  { code: "BJ", name: "Benin", region: "Africa" },
  { code: "BT", name: "Bhutan", region: "Asia-Pacific" },
  { code: "BO", name: "Bolivia", region: "Latin America & Caribbean" },
  { code: "BA", name: "Bosnia and Herzegovina", region: "Europe" },
  { code: "BW", name: "Botswana", region: "Africa" },
  { code: "BR", name: "Brazil", region: "Latin America & Caribbean", aliases: ["Brasil", "Sao Paulo"] },
  { code: "BN", name: "Brunei", region: "Asia-Pacific", aliases: ["Brunei Darussalam"] },
  { code: "BG", name: "Bulgaria", region: "Europe" },
  { code: "BF", name: "Burkina Faso", region: "Africa" },
  { code: "BI", name: "Burundi", region: "Africa" },
  { code: "CV", name: "Cabo Verde", region: "Africa", aliases: ["Cape Verde"] },
  { code: "KH", name: "Cambodia", region: "Asia-Pacific" },
  { code: "CM", name: "Cameroon", region: "Africa", aliases: ["Cameroun"] },
  { code: "CA", name: "Canada", region: "North America", aliases: ["Toronto", "Vancouver", "Montreal"] },
  { code: "CF", name: "Central African Republic", region: "Africa", aliases: ["CAR"] },
  { code: "TD", name: "Chad", region: "Africa" },
  { code: "CL", name: "Chile", region: "Latin America & Caribbean" },
  { code: "CN", name: "China", region: "Asia-Pacific", aliases: ["PRC", "People's Republic of China", "Beijing", "Shanghai"] },
  { code: "CO", name: "Colombia", region: "Latin America & Caribbean" },
  { code: "KM", name: "Comoros", region: "Africa" },
  { code: "CG", name: "Congo (Republic of the)", region: "Africa", aliases: ["Republic of the Congo", "Congo-Brazzaville"] },
  { code: "CR", name: "Costa Rica", region: "Latin America & Caribbean" },
  { code: "CI", name: "Côte d'Ivoire", region: "Africa", aliases: ["Cote d'Ivoire", "Ivory Coast", "Abidjan"] },
  { code: "HR", name: "Croatia", region: "Europe" },
  { code: "CU", name: "Cuba", region: "Latin America & Caribbean" },
  { code: "CY", name: "Cyprus", region: "Europe" },
  { code: "CZ", name: "Czechia", region: "Europe", aliases: ["Czech Republic", "Prague"] },
  { code: "CD", name: "Democratic Republic of the Congo", region: "Africa", aliases: ["DR Congo", "DRC", "Congo-Kinshasa", "Kinshasa"] },
  { code: "DK", name: "Denmark", region: "Europe", aliases: ["Copenhagen"] },
  { code: "DJ", name: "Djibouti", region: "Africa" },
  { code: "DM", name: "Dominica", region: "Latin America & Caribbean" },
  { code: "DO", name: "Dominican Republic", region: "Latin America & Caribbean" },
  { code: "EC", name: "Ecuador", region: "Latin America & Caribbean" },
  { code: "EG", name: "Egypt", region: "Africa", aliases: ["Cairo"] },
  { code: "SV", name: "El Salvador", region: "Latin America & Caribbean" },
  { code: "GQ", name: "Equatorial Guinea", region: "Africa" },
  { code: "ER", name: "Eritrea", region: "Africa" },
  { code: "EE", name: "Estonia", region: "Europe" },
  { code: "SZ", name: "Eswatini", region: "Africa", aliases: ["Swaziland"] },
  { code: "ET", name: "Ethiopia", region: "Africa", aliases: ["Addis Ababa"] },
  { code: "FJ", name: "Fiji", region: "Asia-Pacific" },
  { code: "FI", name: "Finland", region: "Europe" },
  { code: "FR", name: "France", region: "Europe", aliases: ["Paris"] },
  { code: "GA", name: "Gabon", region: "Africa" },
  { code: "GM", name: "Gambia", region: "Africa", aliases: ["The Gambia"] },
  { code: "GE", name: "Georgia", region: "Europe" },
  { code: "DE", name: "Germany", region: "Europe", aliases: ["Deutschland", "Frankfurt", "Berlin", "Munich", "Hamburg"] },
  { code: "GH", name: "Ghana", region: "Africa", aliases: ["Accra"] },
  { code: "GR", name: "Greece", region: "Europe", aliases: ["Athens"] },
  { code: "GD", name: "Grenada", region: "Latin America & Caribbean" },
  { code: "GT", name: "Guatemala", region: "Latin America & Caribbean" },
  { code: "GN", name: "Guinea", region: "Africa", aliases: ["Conakry"] },
  { code: "GW", name: "Guinea-Bissau", region: "Africa" },
  { code: "GY", name: "Guyana", region: "Latin America & Caribbean" },
  { code: "HT", name: "Haiti", region: "Latin America & Caribbean" },
  { code: "HN", name: "Honduras", region: "Latin America & Caribbean" },
  { code: "HK", name: "Hong Kong", region: "Asia-Pacific", aliases: ["Hong Kong SAR", "HKG"] },
  { code: "HU", name: "Hungary", region: "Europe", aliases: ["Budapest"] },
  { code: "IS", name: "Iceland", region: "Europe" },
  { code: "IN", name: "India", region: "Asia-Pacific", aliases: ["Mumbai", "New Delhi", "Delhi"] },
  { code: "ID", name: "Indonesia", region: "Asia-Pacific", aliases: ["Jakarta"] },
  { code: "IR", name: "Iran", region: "Middle East" },
  { code: "IQ", name: "Iraq", region: "Middle East" },
  { code: "IE", name: "Ireland", region: "Europe", aliases: ["Dublin"] },
  { code: "IL", name: "Israel", region: "Middle East", aliases: ["Tel Aviv"] },
  { code: "IT", name: "Italy", region: "Europe", aliases: ["Italia", "Milan", "Rome"] },
  { code: "JM", name: "Jamaica", region: "Latin America & Caribbean" },
  { code: "JP", name: "Japan", region: "Asia-Pacific", aliases: ["Tokyo"] },
  { code: "JO", name: "Jordan", region: "Middle East", aliases: ["Amman"] },
  { code: "KZ", name: "Kazakhstan", region: "Asia-Pacific" },
  { code: "KE", name: "Kenya", region: "Africa", aliases: ["Nairobi"] },
  { code: "KI", name: "Kiribati", region: "Asia-Pacific" },
  { code: "KW", name: "Kuwait", region: "Middle East" },
  { code: "KG", name: "Kyrgyzstan", region: "Asia-Pacific" },
  { code: "LA", name: "Laos", region: "Asia-Pacific", aliases: ["Lao PDR"] },
  { code: "LV", name: "Latvia", region: "Europe" },
  { code: "LB", name: "Lebanon", region: "Middle East", aliases: ["Beirut"] },
  { code: "LS", name: "Lesotho", region: "Africa" },
  { code: "LR", name: "Liberia", region: "Africa", aliases: ["Monrovia"] },
  { code: "LY", name: "Libya", region: "Africa" },
  { code: "LI", name: "Liechtenstein", region: "Europe" },
  { code: "LT", name: "Lithuania", region: "Europe" },
  { code: "LU", name: "Luxembourg", region: "Europe" },
  { code: "MO", name: "Macao", region: "Asia-Pacific", aliases: ["Macau"] },
  { code: "MG", name: "Madagascar", region: "Africa" },
  { code: "MW", name: "Malawi", region: "Africa" },
  { code: "MY", name: "Malaysia", region: "Asia-Pacific", aliases: ["Kuala Lumpur"] },
  { code: "MV", name: "Maldives", region: "Asia-Pacific" },
  { code: "ML", name: "Mali", region: "Africa", aliases: ["Bamako"] },
  { code: "MT", name: "Malta", region: "Europe" },
  { code: "MH", name: "Marshall Islands", region: "Asia-Pacific" },
  { code: "MR", name: "Mauritania", region: "Africa" },
  { code: "MU", name: "Mauritius", region: "Africa" },
  { code: "MX", name: "Mexico", region: "North America", aliases: ["México"] },
  { code: "FM", name: "Micronesia", region: "Asia-Pacific" },
  { code: "MD", name: "Moldova", region: "Europe" },
  { code: "MC", name: "Monaco", region: "Europe" },
  { code: "MN", name: "Mongolia", region: "Asia-Pacific" },
  { code: "ME", name: "Montenegro", region: "Europe" },
  { code: "MA", name: "Morocco", region: "Africa", aliases: ["Maroc", "Casablanca"] },
  { code: "MZ", name: "Mozambique", region: "Africa" },
  { code: "MM", name: "Myanmar", region: "Asia-Pacific", aliases: ["Burma"] },
  { code: "NA", name: "Namibia", region: "Africa" },
  { code: "NR", name: "Nauru", region: "Asia-Pacific" },
  { code: "NP", name: "Nepal", region: "Asia-Pacific" },
  { code: "NL", name: "Netherlands", region: "Europe", aliases: ["The Netherlands", "Holland", "Amsterdam"] },
  { code: "NZ", name: "New Zealand", region: "Asia-Pacific", aliases: ["Auckland"] },
  { code: "NI", name: "Nicaragua", region: "Latin America & Caribbean" },
  { code: "NE", name: "Niger", region: "Africa" },
  { code: "NG", name: "Nigeria", region: "Africa", aliases: ["Lagos", "Abuja"] },
  { code: "KP", name: "North Korea", region: "Asia-Pacific" },
  { code: "MK", name: "North Macedonia", region: "Europe", aliases: ["Macedonia"] },
  { code: "NO", name: "Norway", region: "Europe", aliases: ["Oslo"] },
  { code: "OM", name: "Oman", region: "Middle East", aliases: ["Muscat"] },
  { code: "PK", name: "Pakistan", region: "Asia-Pacific", aliases: ["Karachi", "Islamabad"] },
  { code: "PW", name: "Palau", region: "Asia-Pacific" },
  { code: "PS", name: "Palestine", region: "Middle East" },
  { code: "PA", name: "Panama", region: "Latin America & Caribbean" },
  { code: "PG", name: "Papua New Guinea", region: "Asia-Pacific" },
  { code: "PY", name: "Paraguay", region: "Latin America & Caribbean" },
  { code: "PE", name: "Peru", region: "Latin America & Caribbean", aliases: ["Lima"] },
  { code: "PH", name: "Philippines", region: "Asia-Pacific", aliases: ["Manila"] },
  { code: "PL", name: "Poland", region: "Europe", aliases: ["Warsaw"] },
  { code: "PT", name: "Portugal", region: "Europe", aliases: ["Lisbon"] },
  { code: "QA", name: "Qatar", region: "Middle East", aliases: ["Doha"] },
  { code: "RO", name: "Romania", region: "Europe", aliases: ["Bucharest"] },
  { code: "RU", name: "Russia", region: "Europe", aliases: ["Russian Federation", "Moscow"] },
  { code: "RW", name: "Rwanda", region: "Africa", aliases: ["Kigali"] },
  { code: "KN", name: "Saint Kitts and Nevis", region: "Latin America & Caribbean" },
  { code: "LC", name: "Saint Lucia", region: "Latin America & Caribbean" },
  { code: "VC", name: "Saint Vincent and the Grenadines", region: "Latin America & Caribbean" },
  { code: "WS", name: "Samoa", region: "Asia-Pacific" },
  { code: "SM", name: "San Marino", region: "Europe" },
  { code: "ST", name: "Sao Tome and Principe", region: "Africa" },
  { code: "SA", name: "Saudi Arabia", region: "Middle East", aliases: ["KSA", "Riyadh", "Jeddah"] },
  { code: "SN", name: "Senegal", region: "Africa", aliases: ["Sénégal", "Dakar"] },
  { code: "RS", name: "Serbia", region: "Europe" },
  { code: "SC", name: "Seychelles", region: "Africa" },
  { code: "SL", name: "Sierra Leone", region: "Africa", aliases: ["Freetown"] },
  { code: "SG", name: "Singapore", region: "Asia-Pacific", aliases: ["SIN"] },
  { code: "SK", name: "Slovakia", region: "Europe" },
  { code: "SI", name: "Slovenia", region: "Europe" },
  { code: "SB", name: "Solomon Islands", region: "Asia-Pacific" },
  { code: "SO", name: "Somalia", region: "Africa" },
  { code: "ZA", name: "South Africa", region: "Africa", aliases: ["Johannesburg", "Cape Town", "RSA"] },
  { code: "KR", name: "South Korea", region: "Asia-Pacific", aliases: ["Republic of Korea", "Korea", "Seoul"] },
  { code: "SS", name: "South Sudan", region: "Africa" },
  { code: "ES", name: "Spain", region: "Europe", aliases: ["España", "Madrid", "Barcelona"] },
  { code: "LK", name: "Sri Lanka", region: "Asia-Pacific" },
  { code: "SD", name: "Sudan", region: "Africa" },
  { code: "SR", name: "Suriname", region: "Latin America & Caribbean" },
  { code: "SE", name: "Sweden", region: "Europe", aliases: ["Stockholm"] },
  { code: "CH", name: "Switzerland", region: "Europe", aliases: ["Schweiz", "Suisse", "Zurich", "Zürich", "Geneva", "Genève"] },
  { code: "SY", name: "Syria", region: "Middle East" },
  { code: "TW", name: "Taiwan", region: "Asia-Pacific", aliases: ["Taipei"] },
  { code: "TJ", name: "Tajikistan", region: "Asia-Pacific" },
  { code: "TZ", name: "Tanzania", region: "Africa", aliases: ["Dar es Salaam"] },
  { code: "TH", name: "Thailand", region: "Asia-Pacific", aliases: ["Bangkok"] },
  { code: "TL", name: "Timor-Leste", region: "Asia-Pacific", aliases: ["East Timor"] },
  { code: "TG", name: "Togo", region: "Africa", aliases: ["Lome", "Lomé"] },
  { code: "TO", name: "Tonga", region: "Asia-Pacific" },
  { code: "TT", name: "Trinidad and Tobago", region: "Latin America & Caribbean" },
  { code: "TN", name: "Tunisia", region: "Africa", aliases: ["Tunis"] },
  { code: "TR", name: "Turkey", region: "Middle East", aliases: ["Türkiye", "Turkiye", "Istanbul"] },
  { code: "TM", name: "Turkmenistan", region: "Asia-Pacific" },
  { code: "TV", name: "Tuvalu", region: "Asia-Pacific" },
  { code: "UG", name: "Uganda", region: "Africa", aliases: ["Kampala", "Entebbe"] },
  { code: "UA", name: "Ukraine", region: "Europe", aliases: ["Kyiv"] },
  {
    code: "AE",
    name: "United Arab Emirates",
    region: "Middle East",
    aliases: ["UAE", "U.A.E.", "Dubai", "Abu Dhabi", "Sharjah", "DXB"],
  },
  {
    code: "GB",
    name: "United Kingdom",
    region: "Europe",
    aliases: ["UK", "U.K.", "Great Britain", "Britain", "England", "Scotland", "Wales", "London"],
  },
  {
    code: "US",
    name: "United States",
    region: "North America",
    aliases: ["USA", "U.S.A.", "U.S.", "United States of America", "America", "New York", "Miami"],
  },
  { code: "UY", name: "Uruguay", region: "Latin America & Caribbean" },
  { code: "UZ", name: "Uzbekistan", region: "Asia-Pacific" },
  { code: "VU", name: "Vanuatu", region: "Asia-Pacific" },
  { code: "VA", name: "Vatican City", region: "Europe" },
  { code: "VE", name: "Venezuela", region: "Latin America & Caribbean" },
  { code: "VN", name: "Vietnam", region: "Asia-Pacific", aliases: ["Viet Nam"] },
  { code: "YE", name: "Yemen", region: "Middle East" },
  { code: "ZM", name: "Zambia", region: "Africa", aliases: ["Lusaka"] },
  { code: "ZW", name: "Zimbabwe", region: "Africa", aliases: ["Harare"] },
] as const;

export const COUNTRY_NAMES: readonly string[] = COUNTRIES.map((c) => c.name);

function normalizeLookupKey(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const exactByNormalizedName = new Map<string, CountryOption>();
const byCode = new Map<string, CountryOption>();
const byAlias = new Map<string, CountryOption>();

for (const country of COUNTRIES) {
  exactByNormalizedName.set(normalizeLookupKey(country.name), country);
  byCode.set(country.code.toLowerCase(), country);
  if (country.aliases) {
    for (const alias of country.aliases) {
      byAlias.set(normalizeLookupKey(alias), country);
    }
  }
}

/**
 * Exact canonical country name check (case/diacritic insensitive).
 */
export function isCanonicalCountryName(value: string): boolean {
  const key = normalizeLookupKey(value);
  return key.length > 0 && exactByNormalizedName.has(key);
}

/**
 * Resolves a country from a canonical name, ISO-2 code, known alias,
 * or legacy free-text location string (e.g. "Dubai, UAE", "Zurich, Switzerland",
 * "Dakar / Senegal"). Returns null if no country can be reliably matched.
 */
export function resolveCountry(raw: string | null | undefined): CountryOption | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const fullKey = normalizeLookupKey(trimmed);
  if (!fullKey) return null;

  // 1. Exact canonical country name
  const exact = exactByNormalizedName.get(fullKey);
  if (exact) return exact;

  // 2. Exact ISO 2-letter code
  if (/^[a-z]{2}$/i.test(trimmed)) {
    const codeMatch = byCode.get(trimmed.toLowerCase());
    if (codeMatch) return codeMatch;
  }

  // 3. Exact alias
  const aliasMatch = byAlias.get(fullKey);
  if (aliasMatch) return aliasMatch;

  // 4. Legacy multi-part strings like "Dubai, UAE", "Zurich / Switzerland", "Accra - Ghana"
  // Check segments from right to left (country usually appears at the end).
  const segments = trimmed
    .split(/[,/|;—–-]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .reverse();

  for (const seg of segments) {
    const segKey = normalizeLookupKey(seg);
    if (!segKey) continue;
    const m1 = exactByNormalizedName.get(segKey);
    if (m1) return m1;
    if (/^[a-z]{2}$/i.test(seg)) {
      const mCode = byCode.get(seg.toLowerCase());
      if (mCode) return mCode;
    }
    const m2 = byAlias.get(segKey);
    if (m2) return m2;
  }

  return null;
}

export function resolveCountryWithCityFallback(
  raw: string | null | undefined
): CountryOption | null {
  const direct = resolveCountry(raw);
  if (direct) return direct;
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const byCity = findCountryCodeByMajorCity(trimmed);
  if (byCity) {
    return byCode.get(byCity.countryCode.toLowerCase()) ?? null;
  }

  const segments = trimmed
    .split(/[,/|;—–-]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const seg of segments) {
    const segCity = findCountryCodeByMajorCity(seg);
    if (segCity) {
      return byCode.get(segCity.countryCode.toLowerCase()) ?? null;
    }
  }
  return null;
}

export interface ParsedUserLocation {
  country: CountryOption | null;
  city: string;
  formatted: string;
  needsLocationUpdate: boolean;
}

/**
 * Parses stored user location + city (supporting both new structured accounts
 * and legacy free-text accounts such as "Dubai", "Dubai, UAE", or "Saly, Senegal").
 */
export function parseUserLocation(
  rawLocation: string | null | undefined,
  rawCity?: string | null | undefined
): ParsedUserLocation {
  const loc = (rawLocation ?? "").trim();
  const explicitCity = (rawCity ?? "").trim();

  const country = resolveCountryWithCityFallback(loc);

  if (explicitCity) {
    const canonicalCity = country
      ? (findExactMajorCity(country.code, explicitCity) ?? explicitCity)
      : explicitCity;
    const countryName = country?.name ?? loc;
    return {
      country,
      city: canonicalCity,
      formatted: countryName ? `${canonicalCity}, ${countryName}` : canonicalCity,
      needsLocationUpdate: !country || !isCanonicalCountryName(loc),
    };
  }

  // Infer city from legacy location string when no separate city was stored
  let inferredCity = "";
  if (country) {
    if (isCanonicalCountryName(loc)) {
      inferredCity = "";
    } else {
      const segments = loc
        .split(/[,/|;—–-]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      if (segments.length >= 2) {
        // Pick the first segment that isn't itself the country name/code/alias
        for (const seg of segments) {
          const segCountry = resolveCountry(seg);
          if (!segCountry || segCountry.code !== country.code) {
            inferredCity = findExactMajorCity(country.code, seg) ?? seg;
            break;
          }
          // Handle aliases that are actually city names (e.g. "Dubai, UAE")
          const exactCity = findExactMajorCity(country.code, seg);
          if (exactCity) {
            inferredCity = exactCity;
            break;
          }
        }
      } else if (segments.length === 1) {
        // Single token like "Dubai" or "Zurich"
        const exactCity = findExactMajorCity(country.code, segments[0]);
        if (exactCity) {
          inferredCity = exactCity;
        }
      }
    }
  }

  const formatted = country
    ? inferredCity
      ? `${inferredCity}, ${country.name}`
      : country.name
    : loc;

  return {
    country,
    city: inferredCity,
    formatted,
    needsLocationUpdate: !country || !isCanonicalCountryName(loc) || !inferredCity,
  };
}

export function formatUserLocation(
  countryName: string | null | undefined,
  city?: string | null | undefined
): string {
  const c = (countryName ?? "").trim();
  const t = (city ?? "").trim();
  if (t && c) return `${t}, ${c}`;
  return c || t;
}

/**
 * Converts a 2-letter ISO country code (e.g. "AE") into its regional indicator flag emoji.
 */
export function getCountryFlag(code: string | null | undefined): string {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return "🌐";
  const upper = code.toUpperCase();
  const base = 0x1f1e6;
  const first = base + (upper.charCodeAt(0) - 65);
  const second = base + (upper.charCodeAt(1) - 65);
  return String.fromCodePoint(first, second);
}

/**
 * Filters countries for the searchable country selector dropdown.
 */
export function filterCountries(query: string): CountryOption[] {
  const q = normalizeLookupKey(query);
  if (!q) return [...COUNTRIES];

  const startsWithMatches: CountryOption[] = [];
  const containsMatches: CountryOption[] = [];

  for (const country of COUNTRIES) {
    const nameKey = normalizeLookupKey(country.name);
    const codeKey = country.code.toLowerCase();
    const aliasKeys = (country.aliases ?? []).map(normalizeLookupKey);

    if (
      nameKey.startsWith(q) ||
      codeKey === q ||
      aliasKeys.some((a) => a.startsWith(q))
    ) {
      startsWithMatches.push(country);
    } else if (
      nameKey.includes(q) ||
      aliasKeys.some((a) => a.includes(q)) ||
      normalizeLookupKey(country.region).includes(q)
    ) {
      containsMatches.push(country);
    }
  }

  return [...startsWithMatches, ...containsMatches];
}
