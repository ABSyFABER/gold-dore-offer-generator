import { PrismaClient } from "@prisma/client";
import { DEFAULT_REFINERIES } from "../src/lib/constants";

const prisma = new PrismaClient();

const SEED_OFFERS = [
  {
    referenceCode: "GPT-OFFER-2026-001",
    title: "Ghana Verified Doré — Emirates Gold / Kaloti Cash & Carry (UAE)",
    publicationDate: new Date("2026-12-01T09:00:00Z"),
    validityText: "14 days from date of issue",
    originCountry: "Ghana",
    destinations: JSON.stringify(["UAE", "EU"]),
    customDestination: null,
    incoterms: JSON.stringify(["FCA", "FOB"]),
    fcaRefineries: JSON.stringify([
      "Emirates Gold",
      "Kaloti Precious Metals",
      "Al Etihad Gold",
      "Gold Coast Refinery",
    ]),
    cifProcedures: JSON.stringify([]),
    fobExwPaymentTerms: "TT / MT103 Wire within 24 hours after final refinery fire assay",
    quantityMinKg: 25,
    quantityMaxKg: 250,
    purityRange: "94–97% (22K+)",
    pricingBasis: "LBMA AM Fix minus 6.5% Gross / 4.5% Net",
    showPriceToBuyer: true,
    sellerName: "Ashanti Sovereign Minerals Ltd (Confidential)",
    sellerContactName: "Kwame Mensah",
    sellerPhone: "+233 24 000 1842",
    sellerEmail: "exports@ashanti-example.gh",
    sellerAddress: "Airport Residential Area, Accra, Ghana",
    sellerNotes: "WhatsApp Taskforce Verified Seller #118 — PMMC export licensed.",
    publishSellerName: false,
    description:
      "Licensed Ghanaian gold doré bars sourced from vetted small-to-medium scale alluvial and hard-rock concessions in the Ashanti region. Available for immediate trial lift (25 kg) scaling to monthly rolling deliveries up to 250 kg. Full PMMC export compliance and pre-shipment assay included.",
    termsAndConditions:
      "1. FCA Cash & Carry: Seller delivers consignment to buyer's nominated Dubai or Accra refinery (Emirates Gold, Kaloti, Al Etihad, or Gold Coast Refinery). Buyer witnesses smelting and final fire assay, then releases immediate bank wire (TT/MT103) prior to ownership transfer.\n2. FOB Accra: Available for verified buyers with licensed freight forwarders at Kotoka International Airport following joint assay verification.\n3. No upfront uncollateralized cash advances requested under FCA terms; refinery assay fees paid directly to the refinery.",
    documentation: JSON.stringify([
      "Certificate of Origin",
      "Export Permit / Ministry Clearance",
      "Independent Assay Report",
      "Customs Declaration & Air Waybill",
      "Mining / Dealer License Reference",
      "Non-Criminal Origin & Tax Clearance",
    ]),
    status: "PUBLISHED",
  },
  {
    referenceCode: "GPT-OFFER-2026-002",
    title: "Uganda Doré Consignment — CIF UAE / HK (10/90 & Collateral)",
    publicationDate: new Date("2026-12-04T10:30:00Z"),
    validityText: "10 business days from date of issue",
    originCountry: "Uganda",
    destinations: JSON.stringify(["UAE", "Hong Kong", "Singapore"]),
    customDestination: null,
    incoterms: JSON.stringify(["CIF", "FCA"]),
    fcaRefineries: JSON.stringify([
      "African Gold Refinery (AGR)",
      "Emirates Gold",
      "Sam Precious Metals",
    ]),
    cifProcedures: JSON.stringify(["TEN_NINETY", "COLLATERAL", "POF"]),
    fobExwPaymentTerms: null,
    quantityMinKg: 50,
    quantityMaxKg: 500,
    purityRange: "93–96%",
    pricingBasis: "LBMA minus 7% Net (subject to volume tranche)",
    showPriceToBuyer: false,
    sellerName: "Entebbe Precious Metals Syndicate (Confidential)",
    sellerContactName: "David Okello",
    sellerPhone: "+256 77 000 9411",
    sellerEmail: "desk@entebbe-example.ug",
    sellerAddress: "Kampala / Entebbe Free Zone, Uganda",
    sellerNotes: "WhatsApp Taskforce Verified Seller #204 — flexible on 10/90 and Dual Custody Collateral.",
    publishSellerName: false,
    description:
      "Consistent East African gold doré bar allocation originating from Kampala/Entebbe with direct weekly cargo links to Dubai (DXB), Hong Kong (HKG), and Singapore (SIN). Structured specifically for institutional buyers seeking CIF delivery under transparent risk-mitigated financial procedures.",
    termsAndConditions:
      "1. 10/90 Procedure: Buyer purchases an initial 10% tranche via Cash & Carry or Test & Pay at African Gold Refinery (Entebbe) or Dubai; seller deploys proceeds to cover export taxes, customs, freight, and insurance to deliver the remaining 90% DAP/CIF to buyer's nominated refinery, with balance settled after final assay.\n2. Collateral Procedure: Export logistics advance is backed 1:1 by verified collateralized gold doré held in single or dual custody with a licensed security vault or refinery.\n3. POF Procedure: Supported for institutional buyers providing verifiable BCL or USDT Handshake proof of liquidity.",
    documentation: JSON.stringify([
      "Certificate of Origin",
      "Export Permit / Ministry Clearance",
      "Independent Assay Report",
      "Customs Declaration & Air Waybill",
      "Ownership & Packing List",
    ]),
    status: "PUBLISHED",
  },
  {
    referenceCode: "GPT-OFFER-2026-003",
    title: "Tanzania Institutional Supply — CIF EU / UAE (SBLC / DLC / POF)",
    publicationDate: new Date("2026-12-06T08:15:00Z"),
    validityText: "21 days from date of issue",
    originCountry: "Tanzania",
    destinations: JSON.stringify(["EU", "UAE", "USA"]),
    customDestination: null,
    incoterms: JSON.stringify(["CIF", "FOB"]),
    fcaRefineries: JSON.stringify([]),
    cifProcedures: JSON.stringify(["SBLC_DLC_BLOCKED_FUNDS", "POF"]),
    fobExwPaymentTerms: "TT / MT103 Wire within 48 hours after Dar es Salaam or refinery assay",
    quantityMinKg: 100,
    quantityMaxKg: 1000,
    purityRange: "95–97.5%",
    pricingBasis: "LBMA Second Fixing minus 5.5% Net",
    showPriceToBuyer: true,
    sellerName: "Lake Victoria Gold Exporters Co. (Confidential)",
    sellerContactName: "Amina Juma",
    sellerPhone: "+255 75 000 3319",
    sellerEmail: "contracts@lakevictoria-example.tz",
    sellerAddress: "Mwanza & Dar es Salaam, Tanzania",
    sellerNotes: "Mining Commission verified exporter; prefers SBLC/DLC from top-50 international banks.",
    publishSellerName: false,
    description:
      "High-fineness Tanzanian gold doré bars exported with full Mining Commission royalty clearance and Ministry of Minerals documentation. Designed for European, UAE, and North American refineries requiring bank-instrumented CIF shipments on annual contract schedules.",
    termsAndConditions:
      "1. SBLC / DLC / Blocked Funds: Buyer issues non-operative or operative SBLC/DLC (MT760/MT700) or bank-confirmed Blocked Funds from a top-tier bank. Seller exports CIF to buyer's designated international airport and refinery. Payment via MT103 within 48 banking hours of final refinery assay.\n2. POF (BCL / USDT Handshake): Available for initial 100 kg trial lift following KYC/CIS verification.\n3. Full OECD Due Diligence and chain-of-custody dossier supplied with each shipment.",
    documentation: JSON.stringify([
      "Certificate of Origin",
      "Export Permit / Ministry Clearance",
      "Independent Assay Report",
      "Customs Declaration & Air Waybill",
      "Mining / Dealer License Reference",
      "Non-Criminal Origin & Tax Clearance",
      "Ownership & Packing List",
    ]),
    status: "PUBLISHED",
  },
  {
    referenceCode: "GPT-OFFER-2026-004",
    title: "Kenya & Sierra Leone Test-and-Pay — EXW / FOB Fast Settlement",
    publicationDate: new Date("2026-12-09T14:00:00Z"),
    validityText: "7 days from date of issue",
    originCountry: "Kenya",
    destinations: JSON.stringify(["UAE", "EU", "Hong Kong", "Singapore", "Other"]),
    customDestination: "Turkey / Switzerland / India",
    incoterms: JSON.stringify(["EXW", "FOB"]),
    fcaRefineries: JSON.stringify([]),
    cifProcedures: JSON.stringify([]),
    fobExwPaymentTerms: "Cash / Instant Wire or USDT / Escrow Settlement after Assay at Seller Facility",
    quantityMinKg: 10,
    quantityMaxKg: 120,
    purityRange: "92–95%",
    pricingBasis: "LBMA minus 8% Net (EXW Nairobi)",
    showPriceToBuyer: true,
    sellerName: "Rift Valley Bullion Trading Ltd (Confidential)",
    sellerContactName: "Samuel Otieno",
    sellerPhone: "+254 72 000 5510",
    sellerEmail: "ops@riftvalley-example.ke",
    sellerAddress: "Westlands Security Vault, Nairobi, Kenya",
    sellerNotes: "Immediate spot inventory on ground; ideal for buyers flying in for EXW test-and-pay.",
    publishSellerName: false,
    description:
      "Ready-to-inspect spot consignment in Nairobi suited for agile gold trading desks and refinery representatives able to execute EXW Test-and-Pay or FOB Jomo Kenyatta International Airport export with rapid turnaround.",
    termsAndConditions:
      "1. EXW Test & Pay: Buyer or buyer's nominated metallurgist attends licensed assay lab in Nairobi for XRF and fire assay verification. Upon satisfactory report, buyer settles via instant wire, escrow release, or agreed USDT/cash mechanism.\n2. FOB Nairobi: Seller handles Ministry export clearance and customs sealing; buyer's logistics partner assumes custody airside at JKIA.\n3. Minimum trial tranche 10 kg; weekly replenishment up to 120 kg.",
    documentation: JSON.stringify([
      "Certificate of Origin",
      "Export Permit / Ministry Clearance",
      "Independent Assay Report",
      "Ownership & Packing List",
    ]),
    status: "PUBLISHED",
  },
  {
    referenceCode: "GPT-OFFER-2026-005",
    title: "Mali Artisanal Cooperative — Draft Evaluation Lot (Archived/Draft Demo)",
    publicationDate: new Date("2026-12-10T11:00:00Z"),
    validityText: "14 days from date of issue",
    originCountry: "Mali",
    destinations: JSON.stringify(["UAE"]),
    customDestination: null,
    incoterms: JSON.stringify(["FCA"]),
    fcaRefineries: JSON.stringify(["Emirates Gold", "Nadir Metal Rafineri"]),
    cifProcedures: JSON.stringify([]),
    fobExwPaymentTerms: null,
    quantityMinKg: 30,
    quantityMaxKg: 150,
    purityRange: "91–94%",
    pricingBasis: "On request",
    showPriceToBuyer: false,
    sellerName: "Bamako Mining Cooperative (Confidential)",
    sellerContactName: "Ibrahim Traore",
    sellerPhone: "+223 70 000 412",
    sellerEmail: "coop@bamako-example.ml",
    sellerAddress: "Bamako, Mali",
    sellerNotes: "Pending final KYC certificate renewal before publishing.",
    publishSellerName: false,
    description:
      "Draft consignment awaiting final export license renewal before opening to buyer matching.",
    termsAndConditions:
      "Standard FCA Dubai refinery assay settlement upon publication.",
    documentation: JSON.stringify([
      "Certificate of Origin",
      "Independent Assay Report",
    ]),
    status: "DRAFT",
  },
];

async function main() {
  console.log("Seeding Gold Doré Offer Generator database...");

  for (const ref of DEFAULT_REFINERIES) {
    await prisma.refinery.upsert({
      where: { name: ref.name },
      update: { country: ref.country, isActive: true },
      create: { name: ref.name, country: ref.country, isActive: true },
    });
  }
  console.log(`Seeded ${DEFAULT_REFINERIES.length} refineries.`);

  for (const offer of SEED_OFFERS) {
    await prisma.offer.upsert({
      where: { referenceCode: offer.referenceCode },
      update: offer,
      create: offer,
    });
  }
  console.log(`Seeded ${SEED_OFFERS.length} offers (4 published, 1 draft).`);
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
