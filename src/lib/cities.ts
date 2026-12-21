/**
 * Major cities per ISO 3166-1 alpha-2 country code.
 * Covers capitals, primary financial/commercial hubs, and major regional cities
 * across every country in COUNTRIES. Users can select any major city or type
 * their own smaller city name directly.
 */
export const MAJOR_CITIES_BY_COUNTRY_CODE: Readonly<
  Record<string, readonly string[]>
> = {
  AF: ["Kabul", "Kandahar", "Herat", "Mazar-i-Sharif", "Jalalabad"],
  AL: ["Tirana", "Durrës", "Vlorë", "Shkodër", "Elbasan"],
  DZ: ["Algiers", "Oran", "Constantine", "Annaba", "Blida", "Sétif"],
  AD: ["Andorra la Vella", "Escaldes-Engordany", "Encamp"],
  AO: ["Luanda", "Huambo", "Lobito", "Benguela", "Lubango", "Cabinda"],
  AG: ["Saint John's", "All Saints", "Liberta"],
  AR: ["Buenos Aires", "Córdoba", "Rosario", "Mendoza", "La Plata", "Mar del Plata"],
  AM: ["Yerevan", "Gyumri", "Vanadzor"],
  AU: ["Sydney", "Melbourne", "Brisbane", "Perth", "Adelaide", "Canberra", "Gold Coast", "Hobart"],
  AT: ["Vienna", "Graz", "Linz", "Salzburg", "Innsbruck", "Klagenfurt"],
  AZ: ["Baku", "Ganja", "Sumqayit"],
  BS: ["Nassau", "Freeport", "West End"],
  BH: ["Manama", "Riffa", "Muharraq", "Hamad Town", "Isa Town"],
  BD: ["Dhaka", "Chittagong", "Khulna", "Rajshahi", "Sylhet"],
  BB: ["Bridgetown", "Speightstown", "Oistins"],
  BY: ["Minsk", "Gomel", "Mogilev", "Vitebsk", "Grodno", "Brest"],
  BE: ["Brussels", "Antwerp", "Ghent", "Charleroi", "Liège", "Bruges", "Leuven"],
  BZ: ["Belize City", "Belmopan", "San Ignacio", "Orange Walk"],
  BJ: ["Cotonou", "Porto-Novo", "Parakou", "Abomey-Calavi", "Bohicon"],
  BT: ["Thimphu", "Phuntsholing", "Paro"],
  BO: ["Santa Cruz de la Sierra", "La Paz", "Cochabamba", "Sucre", "El Alto"],
  BA: ["Sarajevo", "Banja Luka", "Tuzla", "Mostar", "Zenica"],
  BW: ["Gaborone", "Francistown", "Maun", "Molepolole", "Serowe"],
  BR: ["São Paulo", "Rio de Janeiro", "Brasília", "Belo Horizonte", "Salvador", "Curitiba", "Porto Alegre", "Fortaleza", "Recife"],
  BN: ["Bandar Seri Begawan", "Kuala Belait", "Seria"],
  BG: ["Sofia", "Plovdiv", "Varna", "Burgas", "Ruse"],
  BF: ["Ouagadougou", "Bobo-Dioulasso", "Koudougou", "Ouahigouya", "Banfora"],
  BI: ["Bujumbura", "Gitega", "Ngozi", "Muyinga"],
  CV: ["Praia", "Mindelo", "Santa Maria", "Assomada"],
  KH: ["Phnom Penh", "Siem Reap", "Battambang", "Sihanoukville"],
  CM: ["Douala", "Yaoundé", "Garoua", "Bamenda", "Bafoussam", "Maroua", "Limbe"],
  CA: ["Toronto", "Montreal", "Vancouver", "Calgary", "Ottawa", "Edmonton", "Winnipeg", "Quebec City", "Halifax"],
  CF: ["Bangui", "Bimbo", "Berbérati", "Bambari"],
  TD: ["N'Djamena", "Moundou", "Sarh", "Abéché"],
  CL: ["Santiago", "Valparaíso", "Concepción", "Antofagasta", "Viña del Mar"],
  CN: ["Shanghai", "Beijing", "Shenzhen", "Guangzhou", "Chengdu", "Hangzhou", "Wuhan", "Chongqing", "Tianjin", "Nanjing", "Xi'an"],
  CO: ["Bogotá", "Medellín", "Cali", "Barranquilla", "Cartagena", "Bucaramanga"],
  KM: ["Moroni", "Mutsamudu", "Fomboni"],
  CG: ["Brazzaville", "Pointe-Noire", "Dolisie", "Nkayi"],
  CR: ["San José", "Alajuela", "Cartago", "Heredia", "Liberia"],
  CI: ["Abidjan", "Yamoussoukro", "Bouaké", "San-Pédro", "Daloa", "Korhogo", "Man"],
  HR: ["Zagreb", "Split", "Rijeka", "Osijek", "Zadar", "Dubrovnik"],
  CU: ["Havana", "Santiago de Cuba", "Camagüey", "Holguín", "Santa Clara"],
  CY: ["Nicosia", "Limassol", "Larnaca", "Paphos", "Famagusta"],
  CZ: ["Prague", "Brno", "Ostrava", "Plzeň", "Liberec"],
  CD: ["Kinshasa", "Lubumbashi", "Goma", "Mbuji-Mayi", "Kisangani", "Bukavu", "Kolwezi", "Matadi"],
  DK: ["Copenhagen", "Aarhus", "Odense", "Aalborg", "Esbjerg"],
  DJ: ["Djibouti City", "Ali Sabieh", "Tadjoura"],
  DM: ["Roseau", "Portsmouth", "Marigot"],
  DO: ["Santo Domingo", "Santiago de los Caballeros", "La Romana", "Punta Cana", "Puerto Plata"],
  EC: ["Quito", "Guayaquil", "Cuenca", "Santo Domingo", "Manta"],
  EG: ["Cairo", "Alexandria", "Giza", "Sharm El Sheikh", "Luxor", "Aswan", "Port Said", "Hurghada"],
  SV: ["San Salvador", "Santa Ana", "San Miguel", "Santa Tecla"],
  GQ: ["Malabo", "Bata", "Ebebiyin"],
  ER: ["Asmara", "Keren", "Massawa", "Assab"],
  EE: ["Tallinn", "Tartu", "Narva", "Pärnu"],
  SZ: ["Mbabane", "Manzini", "Lobamba"],
  ET: ["Addis Ababa", "Dire Dawa", "Mekelle", "Adama", "Hawassa", "Bahir Dar", "Gondar"],
  FJ: ["Suva", "Nadi", "Lautoka"],
  FI: ["Helsinki", "Espoo", "Tampere", "Turku", "Oulu"],
  FR: ["Paris", "Lyon", "Marseille", "Toulouse", "Nice", "Bordeaux", "Nantes", "Strasbourg", "Lille", "Montpellier"],
  GA: ["Libreville", "Port-Gentil", "Franceville", "Oyem"],
  GM: ["Banjul", "Serekunda", "Brikama", "Bakau"],
  GE: ["Tbilisi", "Batumi", "Kutaisi", "Rustavi"],
  DE: ["Frankfurt", "Berlin", "Munich", "Hamburg", "Cologne", "Düsseldorf", "Stuttgart", "Leipzig", "Dresden", "Nuremberg", "Hanover", "Bremen"],
  GH: ["Accra", "Kumasi", "Tamale", "Takoradi", "Tema", "Cape Coast", "Obuasi", "Tarkwa"],
  GR: ["Athens", "Thessaloniki", "Patras", "Heraklion", "Larissa", "Rhodes"],
  GD: ["St. George's", "Gouyave", "Grenville"],
  GT: ["Guatemala City", "Antigua Guatemala", "Quetzaltenango", "Escuintla"],
  GN: ["Conakry", "Kankan", "Nzérékoré", "Kindia", "Labé", "Siguiri", "Boké"],
  GW: ["Bissau", "Bafatá", "Gabú"],
  GY: ["Georgetown", "Linden", "New Amsterdam"],
  HT: ["Port-au-Prince", "Cap-Haïtien", "Les Cayes", "Gonaïves"],
  HN: ["Tegucigalpa", "San Pedro Sula", "La Ceiba", "Choloma"],
  HK: ["Central", "Kowloon", "Tsim Sha Tsui", "Causeway Bay", "Wan Chai", "Sha Tin", "Tsuen Wan"],
  HU: ["Budapest", "Debrecen", "Szeged", "Miskolc", "Pécs", "Győr"],
  IS: ["Reykjavík", "Kópavogur", "Hafnarfjörður", "Akureyri"],
  IN: ["Mumbai", "New Delhi", "Bengaluru", "Hyderabad", "Chennai", "Kolkata", "Pune", "Ahmedabad", "Surat", "Jaipur", "Kochi"],
  ID: ["Jakarta", "Surabaya", "Bandung", "Medan", "Denpasar", "Semarang", "Makassar"],
  IR: ["Tehran", "Mashhad", "Isfahan", "Shiraz", "Tabriz"],
  IQ: ["Baghdad", "Basra", "Erbil", "Mosul", "Sulaymaniyah", "Najaf"],
  IE: ["Dublin", "Cork", "Limerick", "Galway", "Waterford"],
  IL: ["Tel Aviv", "Jerusalem", "Haifa", "Rishon LeZion", "Beer Sheva", "Herzliya"],
  IT: ["Milan", "Rome", "Turin", "Naples", "Florence", "Bologna", "Venice", "Genoa", "Verona", "Arezzo", "Vicenza"],
  JM: ["Kingston", "Montego Bay", "Spanish Town", "Ocho Rios"],
  JP: ["Tokyo", "Osaka", "Yokohama", "Nagoya", "Sapporo", "Fukuoka", "Kobe", "Kyoto"],
  JO: ["Amman", "Zarqa", "Irbid", "Aqaba"],
  KZ: ["Almaty", "Astana", "Shymkent", "Karaganda", "Atyrau"],
  KE: ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Eldoret", "Thika", "Malindi"],
  KI: ["South Tarawa", "Betio"],
  KW: ["Kuwait City", "Hawalli", "Salmiya", "Al Ahmadi", "Al Jahra"],
  KG: ["Bishkek", "Osh", "Jalal-Abad"],
  LA: ["Vientiane", "Luang Prabang", "Pakse", "Savannakhet"],
  LV: ["Riga", "Daugavpils", "Liepāja", "Jelgava"],
  LB: ["Beirut", "Tripoli", "Sidon", "Byblos", "Jounieh"],
  LS: ["Maseru", "Teyateyaneng", "Mafeteng"],
  LR: ["Monrovia", "Gbarnga", "Buchanan", "Ganta", "Kakata"],
  LY: ["Tripoli", "Benghazi", "Misrata", "Sabha"],
  LI: ["Vaduz", "Schaan", "Triesen", "Balzers"],
  LT: ["Vilnius", "Kaunas", "Klaipėda", "Šiauliai"],
  LU: ["Luxembourg City", "Esch-sur-Alzette", "Differdange", "Dudelange"],
  MO: ["Macao", "Taipa", "Cotai"],
  MG: ["Antananarivo", "Toamasina", "Antsirabe", "Mahajanga", "Fianarantsoa"],
  MW: ["Lilongwe", "Blantyre", "Mzuzu", "Zomba"],
  MY: ["Kuala Lumpur", "George Town", "Johor Bahru", "Ipoh", "Kota Kinabalu", "Kuching", "Shah Alam"],
  MV: ["Malé", "Addu City", "Fuvahmulah"],
  ML: ["Bamako", "Sikasso", "Kayes", "Mopti", "Ségou", "Koutiala", "Kéniéba"],
  MT: ["Valletta", "Sliema", "St. Julian's", "Birkirkara", "Mdina"],
  MH: ["Majuro", "Ebeye"],
  MR: ["Nouakchott", "Nouadhibou", "Zouérat", "Kaédi", "Rosso"],
  MU: ["Port Louis", "Curepipe", "Quatre Bornes", "Ebène", "Grand Baie"],
  MX: ["Mexico City", "Guadalajara", "Monterrey", "Puebla", "Tijuana", "Cancún", "Querétaro", "Mérida"],
  FM: ["Palikir", "Weno", "Kolonia"],
  MD: ["Chișinău", "Bălți", "Tiraspol"],
  MC: ["Monaco", "Monte-Carlo", "La Condamine", "Fontvieille"],
  MN: ["Ulaanbaatar", "Erdenet", "Darkhan"],
  ME: ["Podgorica", "Nikšić", "Budva", "Kotor", "Bar"],
  MA: ["Casablanca", "Rabat", "Marrakesh", "Tangier", "Fez", "Agadir", "Meknes"],
  MZ: ["Maputo", "Matola", "Beira", "Nampula", "Chimoio", "Tete"],
  MM: ["Yangon", "Mandalay", "Naypyidaw", "Mawlamyine"],
  NA: ["Windhoek", "Walvis Bay", "Swakopmund", "Oshakati", "Rundu"],
  NR: ["Yaren", "Denigomodu"],
  NP: ["Kathmandu", "Pokhara", "Lalitpur", "Biratnagar"],
  NL: ["Amsterdam", "Rotterdam", "The Hague", "Utrecht", "Eindhoven", "Groningen", "Maastricht"],
  NZ: ["Auckland", "Wellington", "Christchurch", "Hamilton", "Tauranga", "Dunedin"],
  NI: ["Managua", "León", "Granada", "Masaya"],
  NE: ["Niamey", "Zinder", "Maradi", "Agadez", "Tahoua"],
  NG: ["Lagos", "Abuja", "Port Harcourt", "Kano", "Ibadan", "Kaduna", "Benin City", "Enugu"],
  KP: ["Pyongyang", "Hamhung", "Chongjin"],
  MK: ["Skopje", "Bitola", "Kumanovo", "Ohrid"],
  NO: ["Oslo", "Bergen", "Trondheim", "Stavanger", "Drammen", "Tromsø"],
  OM: ["Muscat", "Salalah", "Sohar", "Nizwa", "Sur"],
  PK: ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar"],
  PW: ["Ngerulmud", "Koror"],
  PS: ["Ramallah", "Gaza", "Hebron", "Nablus", "Bethlehem"],
  PA: ["Panama City", "Colón", "David", "Santiago"],
  PG: ["Port Moresby", "Lae", "Mount Hagen", "Madang"],
  PY: ["Asunción", "Ciudad del Este", "Encarnación", "San Lorenzo"],
  PE: ["Lima", "Arequipa", "Trujillo", "Cusco", "Piura", "Chiclayo"],
  PH: ["Manila", "Makati", "Quezon City", "Cebu City", "Davao City", "Taguig"],
  PL: ["Warsaw", "Kraków", "Wrocław", "Gdańsk", "Poznań", "Łódź", "Katowice"],
  PT: ["Lisbon", "Porto", "Braga", "Coimbra", "Faro", "Funchal"],
  QA: ["Doha", "Al Wakrah", "Al Khor", "Lusail", "Al Rayyan"],
  RO: ["Bucharest", "Cluj-Napoca", "Timișoara", "Iași", "Constanța", "Brașov"],
  RU: ["Moscow", "Saint Petersburg", "Novosibirsk", "Yekaterinburg", "Kazan", "Sochi"],
  RW: ["Kigali", "Butare", "Gisenyi", "Musanze", "Muhanga"],
  KN: ["Basseterre", "Charlestown"],
  LC: ["Castries", "Vieux Fort", "Gros Islet"],
  VC: ["Kingstown", "Georgetown"],
  WS: ["Apia", "Vaitele"],
  SM: ["San Marino", "Serravalle", "Borgo Maggiore"],
  ST: ["São Tomé", "Santo António"],
  SA: ["Riyadh", "Jeddah", "Dammam", "Mecca", "Medina", "Khobar", "Dhahran"],
  SN: ["Dakar", "Thiès", "Saint-Louis", "Touba", "Mbour", "Rufisque", "Kaolack", "Ziguinchor", "Diourbel", "Tambacounda", "Kédougou"],
  RS: ["Belgrade", "Novi Sad", "Niš", "Kragujevac"],
  SC: ["Victoria", "Anse Boileau", "Beau Vallon"],
  SL: ["Freetown", "Bo", "Kenema", "Makeni", "Koidu"],
  SG: ["Singapore", "Jurong East", "Tampines", "Woodlands", "Changi"],
  SK: ["Bratislava", "Košice", "Prešov", "Žilina", "Nitra"],
  SI: ["Ljubljana", "Maribor", "Celje", "Koper"],
  SB: ["Honiara", "Auki", "Gizo"],
  SO: ["Mogadishu", "Hargeisa", "Bosaso", "Kismayo", "Garowe"],
  ZA: ["Johannesburg", "Cape Town", "Durban", "Pretoria", "Sandton", "Port Elizabeth", "Bloemfontein", "Polokwane"],
  KR: ["Seoul", "Busan", "Incheon", "Daegu", "Daejeon", "Gwangju", "Ulsan"],
  SS: ["Juba", "Wau", "Malakal", "Yei"],
  ES: ["Madrid", "Barcelona", "Valencia", "Seville", "Bilbao", "Málaga", "Zaragoza", "Palma"],
  LK: ["Colombo", "Kandy", "Galle", "Negombo", "Jaffna"],
  SD: ["Khartoum", "Omdurman", "Port Sudan", "Kassala", "Nyala"],
  SR: ["Paramaribo", "Lelydorp", "Nieuw Nickerie"],
  SE: ["Stockholm", "Gothenburg", "Malmö", "Uppsala", "Västerås", "Örebro"],
  CH: ["Zurich", "Geneva", "Basel", "Bern", "Lausanne", "Zug", "Lugano", "Lucerne", "Winterthur", "St. Gallen", "Chiasso"],
  SY: ["Damascus", "Aleppo", "Homs", "Latakia"],
  TW: ["Taipei", "New Taipei", "Taichung", "Kaohsiung", "Tainan", "Hsinchu"],
  TJ: ["Dushanbe", "Khujand", "Bokhtar"],
  TZ: ["Dar es Salaam", "Dodoma", "Mwanza", "Arusha", "Zanzibar City", "Mbeya", "Geita"],
  TH: ["Bangkok", "Chiang Mai", "Phuket", "Pattaya", "Hat Yai", "Khon Kaen"],
  TL: ["Dili", "Baucau", "Maliana"],
  TG: ["Lomé", "Sokodé", "Kara", "Kpalimé", "Atakpamé"],
  TO: ["Nukuʻalofa", "Neiafu"],
  TT: ["Port of Spain", "San Fernando", "Chaguanas", "Scarborough"],
  TN: ["Tunis", "Sfax", "Sousse", "Bizerte", "Kairouan", "Hammamet"],
  TR: ["Istanbul", "Ankara", "Izmir", "Bursa", "Antalya", "Adana", "Gaziantep", "Konya"],
  TM: ["Ashgabat", "Türkmenabat", "Daşoguz"],
  TV: ["Funafuti"],
  UG: ["Kampala", "Entebbe", "Jinja", "Mbarara", "Gulu", "Mbale", "Fort Portal"],
  UA: ["Kyiv", "Lviv", "Odesa", "Dnipro", "Kharkiv", "Zaporizhzhia"],
  AE: ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Ras Al Khaimah", "Fujairah", "Al Ain", "Umm Al Quwain"],
  GB: ["London", "Manchester", "Birmingham", "Edinburgh", "Glasgow", "Bristol", "Leeds", "Liverpool", "Belfast", "Cardiff", "Oxford", "Cambridge"],
  US: ["New York", "Miami", "Los Angeles", "Chicago", "Houston", "San Francisco", "Dallas", "Atlanta", "Boston", "Washington, D.C.", "Seattle", "Denver", "Las Vegas", "Phoenix"],
  UY: ["Montevideo", "Punta del Este", "Salto", "Paysandú"],
  UZ: ["Tashkent", "Samarkand", "Bukhara", "Namangan", "Andijan"],
  VU: ["Port Vila", "Luganville"],
  VA: ["Vatican City"],
  VE: ["Caracas", "Maracaibo", "Valencia", "Barquisimeto", "Ciudad Guayana"],
  VN: ["Ho Chi Minh City", "Hanoi", "Da Nang", "Hai Phong", "Can Tho", "Nha Trang"],
  YE: ["Sanaa", "Aden", "Taiz", "Al Hudaydah"],
  ZM: ["Lusaka", "Ndola", "Kitwe", "Livingstone", "Chingola", "Solwezi"],
  ZW: ["Harare", "Bulawayo", "Mutare", "Gweru", "Victoria Falls", "Kwekwe"],
};

function normalizeCityKey(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function getMajorCitiesForCountry(
  countryCode: string | null | undefined
): readonly string[] {
  if (!countryCode) return [];
  return MAJOR_CITIES_BY_COUNTRY_CODE[countryCode.toUpperCase()] ?? [];
}

export function filterMajorCities(
  countryCode: string | null | undefined,
  query: string
): string[] {
  const cities = getMajorCitiesForCountry(countryCode);
  const q = normalizeCityKey(query);
  if (!q) return [...cities];

  const startsWith: string[] = [];
  const contains: string[] = [];
  for (const city of cities) {
    const key = normalizeCityKey(city);
    if (key.startsWith(q)) {
      startsWith.push(city);
    } else if (key.includes(q)) {
      contains.push(city);
    }
  }
  return [...startsWith, ...contains];
}

export function findExactMajorCity(
  countryCode: string | null | undefined,
  value: string
): string | null {
  const q = normalizeCityKey(value);
  if (!q) return null;
  for (const city of getMajorCitiesForCountry(countryCode)) {
    if (normalizeCityKey(city) === q) {
      return city;
    }
  }
  return null;
}

/**
 * Looks up which country code owns a known major city name (used to infer
 * country + city from legacy single-token locations like "Dubai" or "Dakar").
 */
export function findCountryCodeByMajorCity(rawCity: string): {
  countryCode: string;
  city: string;
} | null {
  const key = normalizeCityKey(rawCity);
  if (!key) return null;
  for (const [countryCode, cities] of Object.entries(
    MAJOR_CITIES_BY_COUNTRY_CODE
  )) {
    for (const city of cities) {
      if (normalizeCityKey(city) === key) {
        return { countryCode, city };
      }
    }
  }
  return null;
}
