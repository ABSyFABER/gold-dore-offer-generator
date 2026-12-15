import { env } from "cloudflare:workers";
import type { QuantitySchedulePhase } from "./constants";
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
  transactionRole: string;
  buyerName: string;
  buyerCompany: string;
  buyerEmail: string;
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

export async function getLeadSummaryById(
  leadId: string
): Promise<{ id: string; buyerName: string; buyerCompany: string } | null> {
  const db = getDb();
  const row = await db
    .prepare('SELECT id, buyerName, buyerCompany FROM "Lead" WHERE id = ?')
    .bind(leadId)
    .first<{ id: string; buyerName: string; buyerCompany: string }>();
  return row ?? null;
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
          id, transactionRole, buyerName, buyerCompany, buyerEmail, buyerPhone,
          destination, customDestination, originCountry, incoterm,
          fcaRefinery, cifProcedure, fobExwPaymentPref,
          quantityKg, priceBasisNote, purityExpectation, timeline, remarks,
          bestMatchScore, isUnmatched, bestOfferId, createdAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        leadId,
        lead.transactionRole || "Buyer",
        lead.buyerName,
        lead.buyerCompany,
        lead.buyerEmail,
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
