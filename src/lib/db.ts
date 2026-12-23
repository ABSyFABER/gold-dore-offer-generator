import { env } from "cloudflare:workers";
import {
  safeJsonParseArray,
  type QuantitySchedulePhase,
} from "./constants";
import type {
  OfferAlertPreferenceDTO,
  SubscriberNotificationCandidate,
  TrackedLeadDTO,
} from "./alerts";
import { hydrateOffer, type AdminOfferDTO, type OfferRow } from "./offers";

interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ success: boolean }>;
}

interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
  batch(statements: D1PreparedStatementLike[]): Promise<unknown[]>;
}

function getDb(): D1DatabaseLike {
  const cfEnv = env as unknown as { DB?: D1DatabaseLike };
  if (!cfEnv?.DB) {
    throw new Error("Cloudflare D1 binding (DB) is not configured.");
  }
  return cfEnv.DB;
}

export interface RefineryRow {
  id: string;
  name: string;
  country: string;
  isActive: number;
  createdAt: string;
}

export interface OfferWritePayload {
  referenceCode: string;
  title: string;
  publicationDate: string;
  validityText: string;
  originCountry: string;
  destinations: string[];
  customDestination: string | null;
  incoterms: string[];
  fcaRefineries: string[];
  cifProcedures: string[];
  swiftInstruments: string[];
  fobExwPaymentTerms: string | null;
  quantityMinKg: number;
  quantityMaxKg: number;
  trialQuantityKg: number | null;
  monthlyQuantityKg: number | null;
  quantitySchedule: QuantitySchedulePhase[];
  purityRange: string;
  pricingBasis: string;
  showPriceToBuyer: boolean;
  sellerName: string;
  sellerContactName: string | null;
  sellerPhone: string | null;
  sellerEmail: string | null;
  sellerAddress: string | null;
  sellerNotes: string | null;
  publishSellerName: boolean;
  description: string;
  termsAndConditions: string;
  documentation: string[];
  status: string;
}

export interface LeadWritePayload {
  userAccountId?: string | null;
  transactionRole: string;
  buyerName: string;
  buyerCompany: string;
  buyerEmail: string;
  buyerGmail?: string | null;
  buyerPhone: string;
  destination: string;
  customDestination: string | null;
  originCountry: string;
  incoterm: string;
  fcaRefinery: string | null;
  cifProcedure: string | null;
  fobExwPaymentPref: string | null;
  quantityKg: number | null;
  priceBasisNote: string | null;
  purityExpectation: string | null;
  timeline: string | null;
  remarks: string | null;
  bestMatchScore: number;
  isUnmatched: boolean;
  bestOfferId: string | null;
}

export interface MatchScoreWritePayload {
  offerId: string;
  score: number;
  originScore: number;
  destinationScore: number;
  incotermScore: number;
  procedureScore: number;
  quantityBonus: number;
  isMatch: boolean;
}

export interface QuoteRequestWritePayload {
  leadId: string;
  offerId: string | null;
  requestType: "QUOTE" | "TAILORED_OFFER";
  preferredTerms: string;
  targetQuantityKg: number | null;
  targetPricing: string | null;
  deliveryTimeline: string | null;
}

export interface AdminQuoteRequestRecord {
  id: string;
  requestType: "QUOTE" | "TAILORED_OFFER";
  preferredTerms: string;
  targetQuantityKg: number | null;
  targetPricing: string | null;
  deliveryTimeline: string | null;
  status: string;
  createdAt: string;
  offer: {
    id: string;
    referenceCode: string;
    title: string;
  } | null;
}

export interface AdminLeadRecord {
  id: string;
  transactionRole: string;
  buyerName: string;
  buyerCompany: string;
  buyerEmail: string;
  buyerGmail: string | null;
  buyerPhone: string;
  destination: string;
  customDestination: string | null;
  originCountry: string;
  incoterm: string;
  fcaRefinery: string | null;
  cifProcedure: string | null;
  fobExwPaymentPref: string | null;
  quantityKg: number | null;
  priceBasisNote: string | null;
  purityExpectation: string | null;
  timeline: string | null;
  remarks: string | null;
  bestMatchScore: number;
  isUnmatched: boolean;
  createdAt: string;
  bestOffer: {
    id: string;
    referenceCode: string;
    title: string;
    originCountry: string;
  } | null;
  matchScores: Array<{
    id: string;
    score: number;
    originScore: number;
    destinationScore: number;
    incotermScore: number;
    procedureScore: number;
    quantityBonus: number;
    isMatch: boolean;
    offer: {
      id: string;
      referenceCode: string;
      title: string;
      originCountry: string;
    };
  }>;
  quoteRequests: AdminQuoteRequestRecord[];
}

export async function listActiveRefineries(): Promise<
  Array<{ id: string; name: string; country: string }>
> {
  const db = getDb();
  const { results } = await db
    .prepare(
      'SELECT id, name, country FROM "Refinery" WHERE isActive = 1 ORDER BY country ASC, name ASC'
    )
    .all<{ id: string; name: string; country: string }>();
  return results;
}

export async function upsertRefinery(
  name: string,
  country: string
): Promise<{ id: string; name: string; country: string; isActive: boolean }> {
  const db = getDb();
  const existing = await db
    .prepare('SELECT id, name, country FROM "Refinery" WHERE name = ?')
    .bind(name)
    .first<{ id: string; name: string; country: string }>();

  if (existing) {
    await db
      .prepare('UPDATE "Refinery" SET country = ?, isActive = 1 WHERE id = ?')
      .bind(country, existing.id)
      .run();
    return { id: existing.id, name, country, isActive: true };
  }

  const id = crypto.randomUUID();
  await db
    .prepare(
      'INSERT INTO "Refinery" (id, name, country, isActive, createdAt) VALUES (?, ?, ?, 1, ?)'
    )
    .bind(id, name, country, new Date().toISOString())
    .run();
  return { id, name, country, isActive: true };
}

export async function countPublishedOffers(): Promise<number> {
  const db = getDb();
  const row = await db
    .prepare('SELECT COUNT(*) as total FROM "Offer" WHERE status = ?')
    .bind("PUBLISHED")
    .first<{ total: number }>();
  return Number(row?.total ?? 0);
}

export async function listPublishedOffers(): Promise<AdminOfferDTO[]> {
  const db = getDb();
  const { results } = await db
    .prepare(
      'SELECT * FROM "Offer" WHERE status = ? ORDER BY publicationDate DESC, createdAt DESC'
    )
    .bind("PUBLISHED")
    .all<OfferRow>();
  return results.map(hydrateOffer);
}

export async function listAdminOffersWithCounts(): Promise<AdminOfferDTO[]> {
  const db = getDb();
  const { results } = await db
    .prepare(
      `SELECT o.*,
        (SELECT COUNT(*) FROM "MatchScore" ms WHERE ms.offerId = o.id AND ms.isMatch = 1) AS matchCount,
        (SELECT COUNT(*) FROM "Lead" l WHERE l.bestOfferId = o.id) AS leadCount
       FROM "Offer" o
       ORDER BY o.publicationDate DESC, o.createdAt DESC`
    )
    .all<OfferRow>();
  return results.map((row) => ({
    ...hydrateOffer(row),
    matchCount: Number(row.matchCount ?? 0),
    leadCount: Number(row.leadCount ?? 0),
  }));
}

export async function getOfferById(id: string): Promise<AdminOfferDTO | null> {
  const db = getDb();
  const row = await db
    .prepare('SELECT * FROM "Offer" WHERE id = ?')
    .bind(id)
    .first<OfferRow>();
  return row ? hydrateOffer(row) : null;
}

export async function getOfferByReferenceCode(
  referenceCode: string
): Promise<AdminOfferDTO | null> {
  const db = getDb();
  const row = await db
    .prepare('SELECT * FROM "Offer" WHERE referenceCode = ?')
    .bind(referenceCode)
    .first<OfferRow>();
  return row ? hydrateOffer(row) : null;
}

export async function createOffer(
  data: OfferWritePayload
): Promise<AdminOfferDTO> {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await db
    .prepare(
      `INSERT INTO "Offer" (
        id, referenceCode, title, publicationDate, validityText,
        originCountry, destinations, customDestination, incoterms,
        fcaRefineries, cifProcedures, swiftInstruments, fobExwPaymentTerms,
        quantityMinKg, quantityMaxKg, trialQuantityKg, monthlyQuantityKg, quantitySchedule,
        purityRange, pricingBasis, showPriceToBuyer,
        sellerName, sellerContactName, sellerPhone, sellerEmail, sellerAddress, sellerNotes, publishSellerName,
        description, termsAndConditions, documentation, status, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      data.referenceCode,
      data.title,
      data.publicationDate,
      data.validityText,
      data.originCountry,
      JSON.stringify(data.destinations),
      data.customDestination,
      JSON.stringify(data.incoterms),
      JSON.stringify(data.fcaRefineries),
      JSON.stringify(data.cifProcedures),
      JSON.stringify(data.swiftInstruments),
      data.fobExwPaymentTerms,
      data.quantityMinKg,
      data.quantityMaxKg,
      data.trialQuantityKg,
      data.monthlyQuantityKg,
      JSON.stringify(data.quantitySchedule),
      data.purityRange,
      data.pricingBasis,
      data.showPriceToBuyer ? 1 : 0,
      data.sellerName,
      data.sellerContactName,
      data.sellerPhone,
      data.sellerEmail,
      data.sellerAddress,
      data.sellerNotes,
      data.publishSellerName ? 1 : 0,
      data.description,
      data.termsAndConditions,
      JSON.stringify(data.documentation),
      data.status,
      now,
      now
    )
    .run();

  const created = await getOfferById(id);
  if (!created) throw new Error("Offer creation failed.");
  return created;
}

export async function updateOffer(
  id: string,
  data: OfferWritePayload
): Promise<AdminOfferDTO> {
  const db = getDb();
  const now = new Date().toISOString();

  await db
    .prepare(
      `UPDATE "Offer" SET
        referenceCode = ?, title = ?, publicationDate = ?, validityText = ?,
        originCountry = ?, destinations = ?, customDestination = ?, incoterms = ?,
        fcaRefineries = ?, cifProcedures = ?, swiftInstruments = ?, fobExwPaymentTerms = ?,
        quantityMinKg = ?, quantityMaxKg = ?, trialQuantityKg = ?, monthlyQuantityKg = ?, quantitySchedule = ?,
        purityRange = ?, pricingBasis = ?, showPriceToBuyer = ?,
        sellerName = ?, sellerContactName = ?, sellerPhone = ?, sellerEmail = ?, sellerAddress = ?, sellerNotes = ?, publishSellerName = ?,
        description = ?, termsAndConditions = ?, documentation = ?, status = ?, updatedAt = ?
       WHERE id = ?`
    )
    .bind(
      data.referenceCode,
      data.title,
      data.publicationDate,
      data.validityText,
      data.originCountry,
      JSON.stringify(data.destinations),
      data.customDestination,
      JSON.stringify(data.incoterms),
      JSON.stringify(data.fcaRefineries),
      JSON.stringify(data.cifProcedures),
      JSON.stringify(data.swiftInstruments),
      data.fobExwPaymentTerms,
      data.quantityMinKg,
      data.quantityMaxKg,
      data.trialQuantityKg,
      data.monthlyQuantityKg,
      JSON.stringify(data.quantitySchedule),
      data.purityRange,
      data.pricingBasis,
      data.showPriceToBuyer ? 1 : 0,
      data.sellerName,
      data.sellerContactName,
      data.sellerPhone,
      data.sellerEmail,
      data.sellerAddress,
      data.sellerNotes,
      data.publishSellerName ? 1 : 0,
      data.description,
      data.termsAndConditions,
      JSON.stringify(data.documentation),
      data.status,
      now,
      id
    )
    .run();

  const updated = await getOfferById(id);
  if (!updated) throw new Error("Offer not found after update.");
  return updated;
}

export async function updateOfferStatus(
  id: string,
  status: string
): Promise<AdminOfferDTO> {
  const db = getDb();
  const now = new Date().toISOString();
  await db
    .prepare('UPDATE "Offer" SET status = ?, updatedAt = ? WHERE id = ?')
    .bind(status, now, id)
    .run();
  const updated = await getOfferById(id);
  if (!updated) throw new Error("Offer not found after status update.");
  return updated;
}

export async function deleteOffer(id: string): Promise<void> {
  const db = getDb();
  await db.batch([
    db.prepare('DELETE FROM "OfferProcedurePdfChunk" WHERE offerId = ?').bind(id),
    db.prepare('DELETE FROM "OfferProcedurePdf" WHERE offerId = ?').bind(id),
    db.prepare('DELETE FROM "MatchScore" WHERE offerId = ?').bind(id),
    db
      .prepare('UPDATE "Lead" SET bestOfferId = NULL WHERE bestOfferId = ?')
      .bind(id),
    db
      .prepare('UPDATE "QuoteRequest" SET offerId = NULL WHERE offerId = ?')
      .bind(id),
    db.prepare('DELETE FROM "Offer" WHERE id = ?').bind(id),
  ]);
}

export interface LeadSummaryRecord {
  id: string;
  transactionRole: string;
  buyerName: string;
  buyerCompany: string;
  buyerEmail: string;
  buyerGmail: string | null;
  buyerPhone: string;
  originCountry: string;
  destination: string;
  customDestination: string | null;
  incoterm: string;
  bestMatchScore: number;
  isUnmatched: boolean;
}

export async function getLeadSummaryById(
  leadId: string
): Promise<LeadSummaryRecord | null> {
  const db = getDb();
  const row = await db
    .prepare(
      `SELECT id, transactionRole, buyerName, buyerCompany, buyerEmail, buyerGmail, buyerPhone,
              originCountry, destination, customDestination, incoterm,
              bestMatchScore, isUnmatched
       FROM "Lead" WHERE id = ?`
    )
    .bind(leadId)
    .first<Record<string, unknown>>();
  if (!row) return null;
  return {
    id: String(row.id),
    transactionRole: String(row.transactionRole ?? "Buyer"),
    buyerName: String(row.buyerName),
    buyerCompany: String(row.buyerCompany),
    buyerEmail: String(row.buyerEmail),
    buyerGmail: row.buyerGmail ? String(row.buyerGmail) : null,
    buyerPhone: String(row.buyerPhone),
    originCountry: String(row.originCountry),
    destination: String(row.destination),
    customDestination: row.customDestination ? String(row.customDestination) : null,
    incoterm: String(row.incoterm),
    bestMatchScore: Number(row.bestMatchScore ?? 0),
    isUnmatched: Boolean(row.isUnmatched),
  };
}

export async function createQuoteRequest(
  payload: QuoteRequestWritePayload
): Promise<{ id: string; createdAt: string }> {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await db
    .prepare(
      `INSERT INTO "QuoteRequest" (
        id, leadId, offerId, requestType, preferredTerms,
        targetQuantityKg, targetPricing, deliveryTimeline, status, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'NEW', ?)`
    )
    .bind(
      id,
      payload.leadId,
      payload.offerId,
      payload.requestType,
      payload.preferredTerms,
      payload.targetQuantityKg,
      payload.targetPricing,
      payload.deliveryTimeline,
      now
    )
    .run();

  return { id, createdAt: now };
}

export async function createLeadWithScores(
  lead: LeadWritePayload,
  scores: MatchScoreWritePayload[]
): Promise<{ id: string }> {
  const db = getDb();
  const leadId = crypto.randomUUID();
  const now = new Date().toISOString();

  const statements: D1PreparedStatementLike[] = [
    db
      .prepare(
        `INSERT INTO "Lead" (
          id, userAccountId, transactionRole, buyerName, buyerCompany, buyerEmail, buyerGmail, buyerPhone,
          destination, customDestination, originCountry, incoterm,
          fcaRefinery, cifProcedure, fobExwPaymentPref,
          quantityKg, priceBasisNote, purityExpectation, timeline, remarks,
          bestMatchScore, isUnmatched, bestOfferId, createdAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        leadId,
        lead.userAccountId ?? null,
        lead.transactionRole || "Buyer",
        lead.buyerName,
        lead.buyerCompany,
        lead.buyerEmail,
        lead.buyerGmail ?? null,
        lead.buyerPhone,
        lead.destination,
        lead.customDestination,
        lead.originCountry,
        lead.incoterm,
        lead.fcaRefinery,
        lead.cifProcedure,
        lead.fobExwPaymentPref,
        lead.quantityKg,
        lead.priceBasisNote,
        lead.purityExpectation,
        lead.timeline,
        lead.remarks,
        lead.bestMatchScore,
        lead.isUnmatched ? 1 : 0,
        lead.bestOfferId,
        now
      ),
  ];

  for (const ms of scores) {
    statements.push(
      db
        .prepare(
          `INSERT INTO "MatchScore" (
            id, leadId, offerId, score, originScore, destinationScore,
            incotermScore, procedureScore, quantityBonus, isMatch, createdAt
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          crypto.randomUUID(),
          leadId,
          ms.offerId,
          ms.score,
          ms.originScore,
          ms.destinationScore,
          ms.incotermScore,
          ms.procedureScore,
          ms.quantityBonus,
          ms.isMatch ? 1 : 0,
          now
        )
    );
  }

  await db.batch(statements);
  return { id: leadId };
}

export async function getLeadForPdf(
  leadId: string,
  offerId: string
): Promise<{
  buyerCompany: string;
  buyerName: string;
  matchScore: number | null;
} | null> {
  const db = getDb();
  const row = await db
    .prepare(
      `SELECT l.buyerCompany, l.buyerName, ms.score AS matchScore
       FROM "Lead" l
       LEFT JOIN "MatchScore" ms ON ms.leadId = l.id AND ms.offerId = ?
       WHERE l.id = ?`
    )
    .bind(offerId, leadId)
    .first<{
      buyerCompany: string;
      buyerName: string;
      matchScore: number | null;
    }>();

  if (!row) return null;
  return {
    buyerCompany: row.buyerCompany,
    buyerName: row.buyerName,
    matchScore:
      row.matchScore !== null && row.matchScore !== undefined
        ? Number(row.matchScore)
        : null,
  };
}

export async function listAdminLeads(): Promise<AdminLeadRecord[]> {
  const db = getDb();

  const [leadsRes, scoresRes, quoteReqRes] = await Promise.all([
    db
      .prepare(
        `SELECT l.*,
          o.id AS bo_id, o.referenceCode AS bo_ref, o.title AS bo_title, o.originCountry AS bo_origin
         FROM "Lead" l
         LEFT JOIN "Offer" o ON o.id = l.bestOfferId
         ORDER BY l.createdAt DESC`
      )
      .all<Record<string, unknown>>(),
    db
      .prepare(
        `SELECT ms.*,
          o.id AS o_id, o.referenceCode AS o_ref, o.title AS o_title, o.originCountry AS o_origin
         FROM "MatchScore" ms
         INNER JOIN "Offer" o ON o.id = ms.offerId
         ORDER BY ms.score DESC`
      )
      .all<Record<string, unknown>>(),
    db
      .prepare(
        `SELECT qr.*,
          o.id AS qo_id, o.referenceCode AS qo_ref, o.title AS qo_title
         FROM "QuoteRequest" qr
         LEFT JOIN "Offer" o ON o.id = qr.offerId
         ORDER BY qr.createdAt DESC`
      )
      .all<Record<string, unknown>>(),
  ]);

  const scoresByLead = new Map<string, AdminLeadRecord["matchScores"]>();
  for (const s of scoresRes.results) {
    const lid = String(s.leadId);
    const list = scoresByLead.get(lid) ?? [];
    list.push({
      id: String(s.id),
      score: Number(s.score),
      originScore: Number(s.originScore),
      destinationScore: Number(s.destinationScore),
      incotermScore: Number(s.incotermScore),
      procedureScore: Number(s.procedureScore),
      quantityBonus: Number(s.quantityBonus),
      isMatch: Boolean(s.isMatch),
      offer: {
        id: String(s.o_id),
        referenceCode: String(s.o_ref),
        title: String(s.o_title),
        originCountry: String(s.o_origin),
      },
    });
    scoresByLead.set(lid, list);
  }

  const quoteReqsByLead = new Map<string, AdminQuoteRequestRecord[]>();
  for (const qr of quoteReqRes.results) {
    const lid = String(qr.leadId);
    const list = quoteReqsByLead.get(lid) ?? [];
    list.push({
      id: String(qr.id),
      requestType:
        qr.requestType === "TAILORED_OFFER" ? "TAILORED_OFFER" : "QUOTE",
      preferredTerms: String(qr.preferredTerms),
      targetQuantityKg:
        qr.targetQuantityKg !== null && qr.targetQuantityKg !== undefined
          ? Number(qr.targetQuantityKg)
          : null,
      targetPricing: qr.targetPricing ? String(qr.targetPricing) : null,
      deliveryTimeline: qr.deliveryTimeline ? String(qr.deliveryTimeline) : null,
      status: String(qr.status ?? "NEW"),
      createdAt: String(qr.createdAt),
      offer: qr.qo_id
        ? {
            id: String(qr.qo_id),
            referenceCode: String(qr.qo_ref),
            title: String(qr.qo_title),
          }
        : null,
    });
    quoteReqsByLead.set(lid, list);
  }

  return leadsRes.results.map((l) => ({
    id: String(l.id),
    transactionRole: l.transactionRole ? String(l.transactionRole) : "Buyer",
    buyerName: String(l.buyerName),
    buyerCompany: String(l.buyerCompany),
    buyerEmail: String(l.buyerEmail),
    buyerGmail: l.buyerGmail ? String(l.buyerGmail) : null,
    buyerPhone: String(l.buyerPhone),
    destination: String(l.destination),
    customDestination: l.customDestination ? String(l.customDestination) : null,
    originCountry: String(l.originCountry),
    incoterm: String(l.incoterm),
    fcaRefinery: l.fcaRefinery ? String(l.fcaRefinery) : null,
    cifProcedure: l.cifProcedure ? String(l.cifProcedure) : null,
    fobExwPaymentPref: l.fobExwPaymentPref ? String(l.fobExwPaymentPref) : null,
    quantityKg:
      l.quantityKg !== null && l.quantityKg !== undefined
        ? Number(l.quantityKg)
        : null,
    priceBasisNote: l.priceBasisNote ? String(l.priceBasisNote) : null,
    purityExpectation: l.purityExpectation ? String(l.purityExpectation) : null,
    timeline: l.timeline ? String(l.timeline) : null,
    remarks: l.remarks ? String(l.remarks) : null,
    bestMatchScore: Number(l.bestMatchScore ?? 0),
    isUnmatched: Boolean(l.isUnmatched),
    createdAt: String(l.createdAt),
    bestOffer: l.bo_id
      ? {
          id: String(l.bo_id),
          referenceCode: String(l.bo_ref),
          title: String(l.bo_title),
          originCountry: String(l.bo_origin),
        }
      : null,
    matchScores: scoresByLead.get(String(l.id)) ?? [],
    quoteRequests: quoteReqsByLead.get(String(l.id)) ?? [],
  }));
}

export interface SellerWritePayload {
  sellerName: string;
  sellerContactName: string;
  sellerPhone: string;
  sellerEmail: string | null;
  sellerAddress: string | null;
  publishSellerName: boolean;
}

export interface AdminSellerRecord {
  id: string;
  sellerName: string;
  sellerContactName: string;
  sellerPhone: string;
  sellerEmail: string | null;
  sellerAddress: string | null;
  publishSellerName: boolean;
  createdAt: string;
  updatedAt: string;
}

function hydrateSellerRow(row: Record<string, unknown>): AdminSellerRecord {
  return {
    id: String(row.id),
    sellerName: String(row.sellerName),
    sellerContactName: String(row.sellerContactName),
    sellerPhone: String(row.sellerPhone),
    sellerEmail: row.sellerEmail ? String(row.sellerEmail) : null,
    sellerAddress: row.sellerAddress ? String(row.sellerAddress) : null,
    publishSellerName: Boolean(row.publishSellerName),
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
  };
}

export async function listAdminSellers(): Promise<AdminSellerRecord[]> {
  const db = getDb();
  const { results } = await db
    .prepare('SELECT * FROM "Seller" ORDER BY sellerName ASC, createdAt DESC')
    .all<Record<string, unknown>>();
  return results.map(hydrateSellerRow);
}

export async function getSellerById(
  id: string
): Promise<AdminSellerRecord | null> {
  const db = getDb();
  const row = await db
    .prepare('SELECT * FROM "Seller" WHERE id = ?')
    .bind(id)
    .first<Record<string, unknown>>();
  return row ? hydrateSellerRow(row) : null;
}

export async function createSeller(
  data: SellerWritePayload
): Promise<AdminSellerRecord> {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await db
    .prepare(
      `INSERT INTO "Seller" (
        id, sellerName, sellerContactName, sellerPhone,
        sellerEmail, sellerAddress, publishSellerName,
        createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      data.sellerName,
      data.sellerContactName,
      data.sellerPhone,
      data.sellerEmail,
      data.sellerAddress,
      data.publishSellerName ? 1 : 0,
      now,
      now
    )
    .run();

  const created = await getSellerById(id);
  if (!created) throw new Error("Seller portfolio creation failed.");
  return created;
}

export async function updateSeller(
  id: string,
  data: SellerWritePayload
): Promise<AdminSellerRecord> {
  const db = getDb();
  const now = new Date().toISOString();

  await db
    .prepare(
      `UPDATE "Seller" SET
        sellerName = ?, sellerContactName = ?, sellerPhone = ?,
        sellerEmail = ?, sellerAddress = ?,
        publishSellerName = ?, updatedAt = ?
       WHERE id = ?`
    )
    .bind(
      data.sellerName,
      data.sellerContactName,
      data.sellerPhone,
      data.sellerEmail,
      data.sellerAddress,
      data.publishSellerName ? 1 : 0,
      now,
      id
    )
    .run();

  const updated = await getSellerById(id);
  if (!updated) throw new Error("Seller portfolio not found after update.");
  return updated;
}

export async function deleteSeller(id: string): Promise<void> {
  const db = getDb();
  await db.prepare('DELETE FROM "Seller" WHERE id = ?').bind(id).run();
}

const PDF_CHUNK_RAW_BYTES = 180 * 1024; // Multiple of 3 -> 240 KB base64 per chunk, well below D1 1 MB param limit

function encodeBytesToBase64(bytes: Uint8Array): string {
  const step = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += step) {
    const slice = bytes.subarray(i, Math.min(i + step, bytes.length));
    let part = "";
    for (let j = 0; j < slice.length; j++) {
      part += String.fromCharCode(slice[j]);
    }
    binary += part;
  }
  return btoa(binary);
}

function decodeBase64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function saveOfferProcedurePdf(
  offerId: string,
  filename: string,
  bytes: Uint8Array
): Promise<{ filename: string; sizeBytes: number }> {
  const db = getDb();
  const now = new Date().toISOString();

  const statements: D1PreparedStatementLike[] = [
    db.prepare('DELETE FROM "OfferProcedurePdfChunk" WHERE offerId = ?').bind(offerId),
    db
      .prepare(
        `INSERT INTO "OfferProcedurePdf" (offerId, filename, contentType, sizeBytes, updatedAt)
         VALUES (?, ?, 'application/pdf', ?, ?)
         ON CONFLICT(offerId) DO UPDATE SET
           filename = excluded.filename,
           contentType = excluded.contentType,
           sizeBytes = excluded.sizeBytes,
           updatedAt = excluded.updatedAt`
      )
      .bind(offerId, filename, bytes.byteLength, now),
    db
      .prepare(
        'UPDATE "Offer" SET procedurePdfFilename = ?, updatedAt = ? WHERE id = ?'
      )
      .bind(filename, now, offerId),
  ];

  let chunkIndex = 0;
  for (let offset = 0; offset < bytes.length; offset += PDF_CHUNK_RAW_BYTES) {
    const slice = bytes.subarray(
      offset,
      Math.min(offset + PDF_CHUNK_RAW_BYTES, bytes.length)
    );
    const chunkBase64 = encodeBytesToBase64(slice);
    statements.push(
      db
        .prepare(
          'INSERT INTO "OfferProcedurePdfChunk" (offerId, chunkIndex, data) VALUES (?, ?, ?)'
        )
        .bind(offerId, chunkIndex, chunkBase64)
    );
    chunkIndex += 1;
  }

  await db.batch(statements);
  return { filename, sizeBytes: bytes.byteLength };
}

export async function getOfferProcedurePdf(offerId: string): Promise<{
  filename: string;
  contentType: string;
  sizeBytes: number;
  bytes: Uint8Array;
} | null> {
  const db = getDb();
  const meta = await db
    .prepare(
      'SELECT filename, contentType, sizeBytes FROM "OfferProcedurePdf" WHERE offerId = ?'
    )
    .bind(offerId)
    .first<Record<string, unknown>>();

  if (!meta) return null;

  const { results } = await db
    .prepare(
      'SELECT data FROM "OfferProcedurePdfChunk" WHERE offerId = ? ORDER BY chunkIndex ASC'
    )
    .bind(offerId)
    .all<{ data: string }>();

  if (!results || results.length === 0) return null;

  const decodedChunks = results.map((r) => decodeBase64ToBytes(String(r.data)));
  const totalLen = decodedChunks.reduce((sum, arr) => sum + arr.byteLength, 0);
  const combined = new Uint8Array(totalLen);
  let pos = 0;
  for (const chunk of decodedChunks) {
    combined.set(chunk, pos);
    pos += chunk.byteLength;
  }

  return {
    filename: String(meta.filename),
    contentType: String(meta.contentType || "application/pdf"),
    sizeBytes: Number(meta.sizeBytes || totalLen),
    bytes: combined,
  };
}

export async function deleteOfferProcedurePdf(offerId: string): Promise<void> {
  const db = getDb();
  const now = new Date().toISOString();
  await db.batch([
    db.prepare('DELETE FROM "OfferProcedurePdfChunk" WHERE offerId = ?').bind(offerId),
    db.prepare('DELETE FROM "OfferProcedurePdf" WHERE offerId = ?').bind(offerId),
    db
      .prepare(
        'UPDATE "Offer" SET procedurePdfFilename = NULL, updatedAt = ? WHERE id = ?'
      )
      .bind(now, offerId),
  ]);
}

// ---------------- BUYER USER ACCOUNTS & OFFER ALERTS ----------------

export interface UserAccountRecord {
  id: string;
  email: string;
  gmailAddress: string | null;
  transactionRole: string;
  passwordHash: string;
  name: string;
  company: string | null;
  location: string;
  city: string;
  whatsappNumber: string;
  emailVerifiedAt: string | null;
  verificationTokenHash: string | null;
  verificationTokenExpiresAt: string | null;
  notifyOnUnmatchedRequirements: boolean;
  newsletterOptIn: boolean;
  newsletterOptInAt: string | null;
  contactsSyncedAt: string | null;
  contactsSyncStatus: string | null;
  contactsSyncError: string | null;
  googleContactResourceName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicUserAccount {
  id: string;
  email: string;
  gmailAddress: string | null;
  transactionRole: string;
  name: string;
  company: string | null;
  location: string;
  city: string;
  whatsappNumber: string;
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  notifyOnUnmatchedRequirements: boolean;
  newsletterOptIn: boolean;
  newsletterOptInAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OfferNotificationHistoryItem {
  id: string;
  offerId: string;
  offerReferenceCode: string | null;
  offerOriginCountry: string | null;
  offerIncoterms: string[];
  matchSource: string;
  matchedDetails: string[];
  emailStatus: string;
  createdAt: string;
}

function mapUserAccountRow(row: Record<string, unknown>): UserAccountRecord {
  return {
    id: String(row.id),
    email: String(row.email),
    gmailAddress: row.gmailAddress ? String(row.gmailAddress) : null,
    transactionRole: row.transactionRole ? String(row.transactionRole) : "Buyer",
    passwordHash: String(row.passwordHash),
    name: String(row.name),
    company: row.company ? String(row.company) : null,
    location: String(row.location ?? ""),
    city: row.city ? String(row.city) : "",
    whatsappNumber: String(row.whatsappNumber),
    emailVerifiedAt: row.emailVerifiedAt ? String(row.emailVerifiedAt) : null,
    verificationTokenHash: row.verificationTokenHash
      ? String(row.verificationTokenHash)
      : null,
    verificationTokenExpiresAt: row.verificationTokenExpiresAt
      ? String(row.verificationTokenExpiresAt)
      : null,
    notifyOnUnmatchedRequirements: Boolean(row.notifyOnUnmatchedRequirements),
    newsletterOptIn: Boolean(row.newsletterOptIn),
    newsletterOptInAt: row.newsletterOptInAt
      ? String(row.newsletterOptInAt)
      : null,
    contactsSyncedAt: row.contactsSyncedAt ? String(row.contactsSyncedAt) : null,
    contactsSyncStatus: row.contactsSyncStatus
      ? String(row.contactsSyncStatus)
      : null,
    contactsSyncError: row.contactsSyncError
      ? String(row.contactsSyncError)
      : null,
    googleContactResourceName: row.googleContactResourceName
      ? String(row.googleContactResourceName)
      : null,
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
  };
}

export function toPublicUserAccount(user: UserAccountRecord): PublicUserAccount {
  return {
    id: user.id,
    email: user.email,
    gmailAddress: user.gmailAddress,
    transactionRole: user.transactionRole,
    name: user.name,
    company: user.company,
    location: user.location,
    city: user.city,
    whatsappNumber: user.whatsappNumber,
    emailVerified: Boolean(user.emailVerifiedAt),
    emailVerifiedAt: user.emailVerifiedAt,
    notifyOnUnmatchedRequirements: user.notifyOnUnmatchedRequirements,
    newsletterOptIn: user.newsletterOptIn,
    newsletterOptInAt: user.newsletterOptInAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function mapAlertPreferenceRow(
  row: Record<string, unknown>
): OfferAlertPreferenceDTO {
  return {
    id: String(row.id),
    userAccountId: String(row.userAccountId),
    label: String(row.label),
    incoterms: safeJsonParseArray(row.incoterms as string | null),
    originCountries: safeJsonParseArray(row.originCountries as string | null),
    destinations: safeJsonParseArray(row.destinations as string | null),
    cifProcedures: safeJsonParseArray(row.cifProcedures as string | null),
    fcaRefineries: safeJsonParseArray(row.fcaRefineries as string | null),
    minQuantityKg:
      row.minQuantityKg !== null && row.minQuantityKg !== undefined
        ? Number(row.minQuantityKg)
        : null,
    maxQuantityKg:
      row.maxQuantityKg !== null && row.maxQuantityKg !== undefined
        ? Number(row.maxQuantityKg)
        : null,
    isActive: Boolean(row.isActive),
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
  };
}

function mapTrackedLeadRow(row: Record<string, unknown>): TrackedLeadDTO {
  return {
    id: String(row.id),
    transactionRole: String(row.transactionRole ?? "Buyer"),
    buyerName: String(row.buyerName),
    buyerCompany: String(row.buyerCompany),
    buyerEmail: String(row.buyerEmail),
    originCountry: String(row.originCountry),
    destination: String(row.destination),
    customDestination: row.customDestination
      ? String(row.customDestination)
      : null,
    incoterm: String(row.incoterm),
    fcaRefinery: row.fcaRefinery ? String(row.fcaRefinery) : null,
    cifProcedure: row.cifProcedure ? String(row.cifProcedure) : null,
    fobExwPaymentPref: row.fobExwPaymentPref
      ? String(row.fobExwPaymentPref)
      : null,
    quantityKg:
      row.quantityKg !== null && row.quantityKg !== undefined
        ? Number(row.quantityKg)
        : null,
    bestMatchScore: Number(row.bestMatchScore ?? 0),
    isUnmatched: Boolean(row.isUnmatched),
    createdAt: String(row.createdAt),
  };
}

export async function getUserAccountByEmail(
  email: string
): Promise<UserAccountRecord | null> {
  const db = getDb();
  const row = await db
    .prepare('SELECT * FROM "UserAccount" WHERE LOWER(email) = LOWER(?)')
    .bind(email.trim().toLowerCase())
    .first<Record<string, unknown>>();
  return row ? mapUserAccountRow(row) : null;
}

export async function getUserAccountById(
  id: string
): Promise<UserAccountRecord | null> {
  const db = getDb();
  const row = await db
    .prepare('SELECT * FROM "UserAccount" WHERE id = ?')
    .bind(id)
    .first<Record<string, unknown>>();
  return row ? mapUserAccountRow(row) : null;
}

export async function createUserAccount(input: {
  email: string;
  gmailAddress?: string | null;
  transactionRole?: string;
  passwordHash: string;
  name: string;
  company: string | null;
  location: string;
  city: string;
  whatsappNumber: string;
  verificationTokenHash: string;
  verificationTokenExpiresAt: string;
  notifyOnUnmatchedRequirements: boolean;
  newsletterOptIn?: boolean;
}): Promise<UserAccountRecord> {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedGmail = input.gmailAddress
    ? input.gmailAddress.trim().toLowerCase()
    : null;
  const role = input.transactionRole?.trim() || "Buyer";
  const newsletterOptIn = Boolean(input.newsletterOptIn);
  const newsletterOptInAt = newsletterOptIn ? now : null;

  await db
    .prepare(
      `INSERT INTO "UserAccount" (
        id, email, gmailAddress, transactionRole, passwordHash, name, company, location, city, whatsappNumber,
        emailVerifiedAt, verificationTokenHash, verificationTokenExpiresAt,
        notifyOnUnmatchedRequirements, newsletterOptIn, newsletterOptInAt,
        createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      normalizedEmail,
      normalizedGmail,
      role,
      input.passwordHash,
      input.name,
      input.company,
      input.location,
      input.city,
      input.whatsappNumber,
      input.verificationTokenHash,
      input.verificationTokenExpiresAt,
      input.notifyOnUnmatchedRequirements ? 1 : 0,
      newsletterOptIn ? 1 : 0,
      newsletterOptInAt,
      now,
      now
    )
    .run();

  const created = await getUserAccountById(id);
  if (!created) throw new Error("Failed to read created user account.");
  return created;
}

export async function linkLeadsToUserAccount(
  userId: string,
  email: string,
  leadId?: string | null
): Promise<void> {
  const db = getDb();
  const normalizedEmail = email.trim().toLowerCase();
  const statements: D1PreparedStatementLike[] = [
    db
      .prepare(
        `UPDATE "Lead"
         SET userAccountId = ?
         WHERE userAccountId IS NULL AND LOWER(buyerEmail) = ?`
      )
      .bind(userId, normalizedEmail),
  ];
  if (leadId) {
    statements.push(
      db
        .prepare(
          `UPDATE "Lead"
           SET userAccountId = ?
           WHERE id = ? AND userAccountId IS NULL`
        )
        .bind(userId, leadId)
    );
  }
  await db.batch(statements);
}

export async function verifyUserAccountByTokenHash(
  tokenHash: string
): Promise<{ status: "verified"; user: UserAccountRecord } | { status: "expired" } | { status: "invalid" }> {
  const db = getDb();
  const row = await db
    .prepare('SELECT * FROM "UserAccount" WHERE verificationTokenHash = ?')
    .bind(tokenHash)
    .first<Record<string, unknown>>();

  if (!row) {
    return { status: "invalid" };
  }

  const user = mapUserAccountRow(row);
  if (
    user.verificationTokenExpiresAt &&
    new Date(user.verificationTokenExpiresAt).getTime() < Date.now()
  ) {
    return { status: "expired" };
  }

  const now = new Date().toISOString();
  await db
    .prepare(
      `UPDATE "UserAccount"
       SET emailVerifiedAt = COALESCE(emailVerifiedAt, ?),
           verificationTokenHash = NULL,
           verificationTokenExpiresAt = NULL,
           updatedAt = ?
       WHERE id = ?`
    )
    .bind(now, now, user.id)
    .run();

  const updated = await getUserAccountById(user.id);
  if (!updated) return { status: "invalid" };
  return { status: "verified", user: updated };
}

export async function updateUserVerificationToken(
  userId: string,
  tokenHash: string,
  expiresAt: string
): Promise<void> {
  const db = getDb();
  const now = new Date().toISOString();
  await db
    .prepare(
      `UPDATE "UserAccount"
       SET verificationTokenHash = ?, verificationTokenExpiresAt = ?, updatedAt = ?
       WHERE id = ?`
    )
    .bind(tokenHash, expiresAt, now, userId)
    .run();
}

export async function updateUserAccountProfile(
  userId: string,
  input: {
    name: string;
    gmailAddress?: string | null;
    transactionRole?: string;
    company: string | null;
    location: string;
    city: string;
    whatsappNumber: string;
    notifyOnUnmatchedRequirements?: boolean;
    newsletterOptIn?: boolean;
  }
): Promise<UserAccountRecord | null> {
  const db = getDb();
  const existing = await getUserAccountById(userId);
  if (!existing) return null;

  const now = new Date().toISOString();
  const nextGmail =
    input.gmailAddress !== undefined
      ? input.gmailAddress
        ? input.gmailAddress.trim().toLowerCase()
        : null
      : existing.gmailAddress;
  const nextRole = input.transactionRole?.trim() || existing.transactionRole || "Buyer";
  const notifyFlag =
    typeof input.notifyOnUnmatchedRequirements === "boolean"
      ? input.notifyOnUnmatchedRequirements
      : existing.notifyOnUnmatchedRequirements;
  const nextNewsletterOptIn =
    typeof input.newsletterOptIn === "boolean"
      ? input.newsletterOptIn
      : existing.newsletterOptIn;
  const nextNewsletterOptInAt = nextNewsletterOptIn
    ? existing.newsletterOptInAt ?? now
    : null;

  await db
    .prepare(
      `UPDATE "UserAccount"
       SET name = ?, gmailAddress = ?, transactionRole = ?, company = ?, location = ?, city = ?, whatsappNumber = ?,
           notifyOnUnmatchedRequirements = ?, newsletterOptIn = ?,
           newsletterOptInAt = ?, updatedAt = ?
       WHERE id = ?`
    )
    .bind(
      input.name,
      nextGmail,
      nextRole,
      input.company,
      input.location,
      input.city,
      input.whatsappNumber,
      notifyFlag ? 1 : 0,
      nextNewsletterOptIn ? 1 : 0,
      nextNewsletterOptInAt,
      now,
      userId
    )
    .run();

  return getUserAccountById(userId);
}

export async function listUserLeads(
  userId: string,
  email: string
): Promise<TrackedLeadDTO[]> {
  const db = getDb();
  const { results } = await db
    .prepare(
      `SELECT * FROM "Lead"
       WHERE userAccountId = ? OR LOWER(buyerEmail) = LOWER(?)
       ORDER BY createdAt DESC
       LIMIT 50`
    )
    .bind(userId, email.trim().toLowerCase())
    .all<Record<string, unknown>>();
  return (results ?? []).map(mapTrackedLeadRow);
}

export async function listUserAlertPreferences(
  userId: string
): Promise<OfferAlertPreferenceDTO[]> {
  const db = getDb();
  const { results } = await db
    .prepare(
      `SELECT * FROM "OfferAlertPreference"
       WHERE userAccountId = ?
       ORDER BY createdAt DESC`
    )
    .bind(userId)
    .all<Record<string, unknown>>();
  return (results ?? []).map(mapAlertPreferenceRow);
}

export async function createOfferAlertPreference(
  userId: string,
  input: {
    label: string;
    incoterms: string[];
    originCountries: string[];
    destinations: string[];
    cifProcedures: string[];
    fcaRefineries: string[];
    minQuantityKg: number | null;
    maxQuantityKg: number | null;
    isActive: boolean;
  }
): Promise<OfferAlertPreferenceDTO> {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await db
    .prepare(
      `INSERT INTO "OfferAlertPreference" (
        id, userAccountId, label, incoterms, originCountries, destinations,
        cifProcedures, fcaRefineries, minQuantityKg, maxQuantityKg,
        isActive, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      userId,
      input.label,
      JSON.stringify(input.incoterms),
      JSON.stringify(input.originCountries),
      JSON.stringify(input.destinations),
      JSON.stringify(input.cifProcedures),
      JSON.stringify(input.fcaRefineries),
      input.minQuantityKg,
      input.maxQuantityKg,
      input.isActive ? 1 : 0,
      now,
      now
    )
    .run();

  const row = await db
    .prepare('SELECT * FROM "OfferAlertPreference" WHERE id = ?')
    .bind(id)
    .first<Record<string, unknown>>();
  if (!row) throw new Error("Failed to read created alert preference.");
  return mapAlertPreferenceRow(row);
}

export async function updateOfferAlertPreference(
  userId: string,
  alertId: string,
  updates: {
    label?: string;
    incoterms?: string[];
    originCountries?: string[];
    destinations?: string[];
    cifProcedures?: string[];
    fcaRefineries?: string[];
    minQuantityKg?: number | null;
    maxQuantityKg?: number | null;
    isActive?: boolean;
  }
): Promise<OfferAlertPreferenceDTO | null> {
  const db = getDb();
  const existingRow = await db
    .prepare(
      'SELECT * FROM "OfferAlertPreference" WHERE id = ? AND userAccountId = ?'
    )
    .bind(alertId, userId)
    .first<Record<string, unknown>>();
  if (!existingRow) return null;

  const current = mapAlertPreferenceRow(existingRow);
  const now = new Date().toISOString();

  await db
    .prepare(
      `UPDATE "OfferAlertPreference"
       SET label = ?, incoterms = ?, originCountries = ?, destinations = ?,
           cifProcedures = ?, fcaRefineries = ?, minQuantityKg = ?, maxQuantityKg = ?,
           isActive = ?, updatedAt = ?
       WHERE id = ? AND userAccountId = ?`
    )
    .bind(
      updates.label ?? current.label,
      JSON.stringify(updates.incoterms ?? current.incoterms),
      JSON.stringify(updates.originCountries ?? current.originCountries),
      JSON.stringify(updates.destinations ?? current.destinations),
      JSON.stringify(updates.cifProcedures ?? current.cifProcedures),
      JSON.stringify(updates.fcaRefineries ?? current.fcaRefineries),
      updates.minQuantityKg !== undefined
        ? updates.minQuantityKg
        : current.minQuantityKg,
      updates.maxQuantityKg !== undefined
        ? updates.maxQuantityKg
        : current.maxQuantityKg,
      (updates.isActive !== undefined ? updates.isActive : current.isActive)
        ? 1
        : 0,
      now,
      alertId,
      userId
    )
    .run();

  const updated = await db
    .prepare('SELECT * FROM "OfferAlertPreference" WHERE id = ?')
    .bind(alertId)
    .first<Record<string, unknown>>();
  return updated ? mapAlertPreferenceRow(updated) : null;
}

export async function deleteOfferAlertPreference(
  userId: string,
  alertId: string
): Promise<boolean> {
  const db = getDb();
  const existing = await db
    .prepare(
      'SELECT id FROM "OfferAlertPreference" WHERE id = ? AND userAccountId = ?'
    )
    .bind(alertId, userId)
    .first<{ id: string }>();
  if (!existing) return false;
  await db
    .prepare(
      'DELETE FROM "OfferAlertPreference" WHERE id = ? AND userAccountId = ?'
    )
    .bind(alertId, userId)
    .run();
  return true;
}

export async function listVerifiedSubscribersForOffer(
  offerId: string
): Promise<SubscriberNotificationCandidate[]> {
  const db = getDb();

  const [usersRes, leadsRes, alertsRes] = await Promise.all([
    db
      .prepare(
        `SELECT u.* FROM "UserAccount" u
         WHERE u.emailVerifiedAt IS NOT NULL
           AND NOT EXISTS (
             SELECT 1 FROM "OfferNotificationLog" nl
             WHERE nl.userAccountId = u.id AND nl.offerId = ?
           )`
      )
      .bind(offerId)
      .all<Record<string, unknown>>(),
    db
      .prepare(
        `SELECT * FROM "Lead"
         WHERE isUnmatched = 1
         ORDER BY createdAt DESC`
      )
      .all<Record<string, unknown>>(),
    db
      .prepare(
        `SELECT * FROM "OfferAlertPreference"
         WHERE isActive = 1
         ORDER BY createdAt DESC`
      )
      .all<Record<string, unknown>>(),
  ]);

  const users = (usersRes.results ?? []).map(mapUserAccountRow);
  if (users.length === 0) return [];

  const allUnmatchedLeads = (leadsRes.results ?? []).map(mapTrackedLeadRow);
  const allActiveAlerts = (alertsRes.results ?? []).map(mapAlertPreferenceRow);

  const alertsByUser = new Map<string, OfferAlertPreferenceDTO[]>();
  for (const alert of allActiveAlerts) {
    const arr = alertsByUser.get(alert.userAccountId) ?? [];
    arr.push(alert);
    alertsByUser.set(alert.userAccountId, arr);
  }

  return users.map((u) => {
    const lowerEmail = u.email.toLowerCase();
    const userLeads = allUnmatchedLeads.filter(
      (l) =>
        (l.buyerEmail && l.buyerEmail.toLowerCase() === lowerEmail) ||
        Boolean(
          (leadsRes.results ?? []).find(
            (raw) =>
              String(raw.id) === l.id && String(raw.userAccountId ?? "") === u.id
          )
        )
    );

    return {
      userId: u.id,
      email: u.email,
      name: u.name,
      company: u.company,
      location: u.location,
      whatsappNumber: u.whatsappNumber,
      notifyOnUnmatchedRequirements: u.notifyOnUnmatchedRequirements,
      unmatchedLeads: userLeads,
      alertPreferences: alertsByUser.get(u.id) ?? [],
    };
  });
}

export async function recordOfferNotificationLog(input: {
  userAccountId: string;
  offerId: string;
  matchSource: "UNMATCHED_REQUIREMENT" | "ALERT_PREFERENCE" | "BOTH";
  matchedDetails: string[];
  emailStatus: "SENT" | "SKIPPED" | "FAILED";
  resendMessageId?: string | null;
}): Promise<void> {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT OR IGNORE INTO "OfferNotificationLog" (
        id, userAccountId, offerId, matchSource, matchedDetails,
        emailStatus, resendMessageId, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      input.userAccountId,
      input.offerId,
      input.matchSource,
      JSON.stringify(input.matchedDetails),
      input.emailStatus,
      input.resendMessageId ?? null,
      now
    )
    .run();
}

export async function listUserOfferNotifications(
  userId: string
): Promise<OfferNotificationHistoryItem[]> {
  const db = getDb();
  const { results } = await db
    .prepare(
      `SELECT nl.*, o.referenceCode AS offerReferenceCode,
              o.originCountry AS offerOriginCountry,
              o.incoterms AS offerIncoterms
       FROM "OfferNotificationLog" nl
       LEFT JOIN "Offer" o ON o.id = nl.offerId
       WHERE nl.userAccountId = ?
       ORDER BY nl.createdAt DESC
       LIMIT 30`
    )
    .bind(userId)
    .all<Record<string, unknown>>();

  return (results ?? []).map((row) => ({
    id: String(row.id),
    offerId: String(row.offerId),
    offerReferenceCode: row.offerReferenceCode
      ? String(row.offerReferenceCode)
      : null,
    offerOriginCountry: row.offerOriginCountry
      ? String(row.offerOriginCountry)
      : null,
    offerIncoterms: safeJsonParseArray(row.offerIncoterms as string | null),
    matchSource: String(row.matchSource),
    matchedDetails: safeJsonParseArray(row.matchedDetails as string | null),
    emailStatus: String(row.emailStatus),
    createdAt: String(row.createdAt),
  }));
}

export interface AdminUserAccountRecord {
  id: string;
  email: string;
  gmailAddress: string | null;
  transactionRole: string;
  name: string;
  company: string | null;
  location: string;
  city: string;
  whatsappNumber: string;
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  notifyOnUnmatchedRequirements: boolean;
  newsletterOptIn: boolean;
  newsletterOptInAt: string | null;
  contactsSyncedAt: string | null;
  contactsSyncStatus: string | null;
  contactsSyncError: string | null;
  googleContactResourceName: string | null;
  activeAlertCount: number;
  leadCount: number;
  createdAt: string;
  updatedAt: string;
}

export async function listAdminUserAccounts(): Promise<
  AdminUserAccountRecord[]
> {
  const db = getDb();
  const { results } = await db
    .prepare(
      `SELECT u.id, u.email, u.gmailAddress, u.transactionRole, u.name, u.company,
              u.location, u.city, u.whatsappNumber,
              u.emailVerifiedAt, u.notifyOnUnmatchedRequirements,
              u.newsletterOptIn, u.newsletterOptInAt,
              u.contactsSyncedAt, u.contactsSyncStatus, u.contactsSyncError,
              u.googleContactResourceName, u.createdAt, u.updatedAt,
              (SELECT COUNT(*) FROM "OfferAlertPreference" a
               WHERE a.userAccountId = u.id AND a.isActive = 1) AS activeAlertCount,
              (SELECT COUNT(*) FROM "Lead" l
               WHERE l.userAccountId = u.id OR LOWER(l.buyerEmail) = LOWER(u.email)) AS leadCount
       FROM "UserAccount" u
       ORDER BY u.createdAt DESC`
    )
    .all<Record<string, unknown>>();

  return (results ?? []).map((row) => ({
    id: String(row.id),
    email: String(row.email),
    gmailAddress: row.gmailAddress ? String(row.gmailAddress) : null,
    transactionRole: row.transactionRole ? String(row.transactionRole) : "Buyer",
    name: String(row.name),
    company: row.company ? String(row.company) : null,
    location: String(row.location ?? ""),
    city: row.city ? String(row.city) : "",
    whatsappNumber: String(row.whatsappNumber ?? ""),
    emailVerified: Boolean(row.emailVerifiedAt),
    emailVerifiedAt: row.emailVerifiedAt ? String(row.emailVerifiedAt) : null,
    notifyOnUnmatchedRequirements: Boolean(row.notifyOnUnmatchedRequirements),
    newsletterOptIn: Boolean(row.newsletterOptIn),
    newsletterOptInAt: row.newsletterOptInAt
      ? String(row.newsletterOptInAt)
      : null,
    contactsSyncedAt: row.contactsSyncedAt ? String(row.contactsSyncedAt) : null,
    contactsSyncStatus: row.contactsSyncStatus
      ? String(row.contactsSyncStatus)
      : null,
    contactsSyncError: row.contactsSyncError
      ? String(row.contactsSyncError)
      : null,
    googleContactResourceName: row.googleContactResourceName
      ? String(row.googleContactResourceName)
      : null,
    activeAlertCount: Number(row.activeAlertCount ?? 0),
    leadCount: Number(row.leadCount ?? 0),
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
  }));
}

export async function listNewsletterOptInUsers(): Promise<UserAccountRecord[]> {
  const db = getDb();
  const { results } = await db
    .prepare(
      `SELECT u.*
       FROM "UserAccount" u
       WHERE u.newsletterOptIn = 1
       ORDER BY COALESCE(u.newsletterOptInAt, u.createdAt) DESC`
    )
    .all<Record<string, unknown>>();
  return (results ?? []).map(mapUserAccountRow);
}

export async function recordUserContactsSyncResult(
  userId: string,
  input: {
    status: "SYNCED" | "FAILED" | "PENDING";
    resourceName?: string | null;
    error?: string | null;
    syncedAt?: string | null;
  }
): Promise<void> {
  const db = getDb();
  const now = new Date().toISOString();
  const syncedAt =
    input.status === "SYNCED" ? (input.syncedAt ?? now) : null;

  await db
    .prepare(
      `UPDATE "UserAccount"
       SET contactsSyncStatus = ?,
           contactsSyncedAt = COALESCE(?, contactsSyncedAt),
           contactsSyncError = ?,
           googleContactResourceName = COALESCE(?, googleContactResourceName),
           updatedAt = ?
       WHERE id = ?`
    )
    .bind(
      input.status,
      syncedAt,
      input.status === "SYNCED" ? null : (input.error ?? null),
      input.resourceName ?? null,
      now,
      userId
    )
    .run();
}



