import {
  PDFArray,
  PDFDocument,
  PDFFont,
  PDFName,
  PDFPage,
  PDFString,
  StandardFonts,
  rgb,
} from "pdf-lib";
import {
  DEFAULT_BOOKING_URL,
  formatSwiftInstruments,
  getCifProcedureShortLabel,
  getIncotermLabel,
  getQuantityScheduleSummary,
} from "./constants";
import {
  normalizePublicTaskforceLink,
  type PublicOfferDTO,
} from "./offers";
import { FABER_LOGO_BASE64, TASKFORCE_LOGO_BASE64 } from "./pdfLogos";

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN_X = 44;
const CONTENT_WIDTH = A4_WIDTH - MARGIN_X * 2;
const FOOTER_HEIGHT = 74;
const SAFE_BOTTOM_Y = FOOTER_HEIGHT + 24;

// Brand palette
const NAVY_900 = rgb(10 / 255, 22 / 255, 40 / 255); // #0A1628
const NAVY_800 = rgb(10 / 255, 25 / 255, 47 / 255); // #0A192F
const GOLD_PRIMARY = rgb(197 / 255, 160 / 255, 89 / 255); // #C5A059
const GOLD_ACCENT = rgb(212 / 255, 175 / 255, 55 / 255); // #D4AF37
const GOLD_LIGHT = rgb(230 / 255, 200 / 255, 136 / 255); // #E6C888
const TEXT_ON_NAVY = rgb(245 / 255, 237 / 255, 216 / 255); // #F5EDD8
const CARD_BG = rgb(249 / 255, 246 / 255, 240 / 255); // Warm ivory card on white print sheet
const BORDER_SUBTLE = rgb(219 / 255, 206 / 255, 179 / 255);
const INK_BODY = rgb(24 / 255, 32 / 255, 48 / 255);
const INK_MUTED = rgb(88 / 255, 98 / 255, 118 / 255);

const DISCLAIMER_TEXT =
  "This document is an introduction to a supply opportunity. Full commercial terms, seller identity, and contracts are disclosed after a scheduled consultation. Offers published via the Gold Processing Taskforce channel.";

export interface PdfGenerationContext {
  offer: PublicOfferDTO;
  buyerCompany?: string | null;
  buyerName?: string | null;
  matchScore?: number | null;
  bookingUrl?: string;
  procedurePdfUrl?: string | null;
  taskforceLinkUrl?: string | null;
}

/**
 * Converts text to WinAnsi-safe characters supported by PDF standard fonts.
 */
function toPdfSafeText(text: string): string {
  return text
    .replace(/\u2192/g, "->")
    .replace(/\u2265/g, ">=")
    .replace(/\u2264/g, "<=")
    .replace(/\u2014/g, "--")
    .replace(/\u2013/g, "-")
    .replace(/\u2018|\u2019/g, "'")
    .replace(/\u201C|\u201D/g, '"')
    .replace(/\u2022/g, "-")
    .replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF]/g, " ");
}

function wrapText(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const safe = toPdfSafeText(text);
  const paragraphs = safe.split("\n");
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push("");
      continue;
    }

    const words = trimmed.split(/\s+/);
    let current = "";

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        // Handle extremely long single tokens
        if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
          let chunk = "";
          for (const char of word) {
            if (font.widthOfTextAtSize(chunk + char, fontSize) <= maxWidth) {
              chunk += char;
            } else {
              if (chunk) lines.push(chunk);
              chunk = char;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }

  return lines;
}

function addClickableLink(
  pdfDoc: PDFDocument,
  page: PDFPage,
  x: number,
  y: number,
  width: number,
  height: number,
  url: string
) {
  const linkAnnot = pdfDoc.context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: [x, y, x + width, y + height],
    Border: [0, 0, 0],
    A: {
      Type: "Action",
      S: "URI",
      URI: PDFString.of(url),
    },
  });

  const existingAnnots = page.node.lookupMaybe(PDFName.of("Annots"), PDFArray);
  if (existingAnnots) {
    existingAnnots.push(pdfDoc.context.register(linkAnnot));
  } else {
    page.node.set(
      PDFName.of("Annots"),
      pdfDoc.context.obj([pdfDoc.context.register(linkAnnot)])
    );
  }
}

function decodeBase64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function formatDate(isoString: string): string {
  try {
    return new Date(isoString).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  } catch {
    return isoString;
  }
}

export async function generateOfferPdf(
  ctx: PdfGenerationContext
): Promise<Uint8Array> {
  const { offer } = ctx;
  const bookingUrl = ctx.bookingUrl || DEFAULT_BOOKING_URL;

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Gold Doré Supply Offer - ${offer.referenceCode}`);
  pdfDoc.setAuthor("A-B-Sy FABER Consulting · Gold Processing Taskforce");
  pdfDoc.setSubject("Verified Gold Doré Supply Opportunity");
  pdfDoc.setCreator("Gold Doré Offer Generator");

  const serifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const serifRegular = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const sansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const sansRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const faberImage = await pdfDoc.embedPng(
    decodeBase64ToBytes(FABER_LOGO_BASE64)
  );
  const taskforceImage = await pdfDoc.embedPng(
    decodeBase64ToBytes(TASKFORCE_LOGO_BASE64)
  );

  const pages: PDFPage[] = [];
  let currentPage = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  pages.push(currentPage);

  // ---------------- PAGE 1: BRANDED NAVY HEADER BAND ----------------
  const headerHeight = 136;
  const headerBottomY = A4_HEIGHT - headerHeight;

  currentPage.drawRectangle({
    x: 0,
    y: headerBottomY,
    width: A4_WIDTH,
    height: headerHeight,
    color: NAVY_900,
  });

  // Subtle gold hairline accent at top and bottom of header
  currentPage.drawRectangle({
    x: 0,
    y: A4_HEIGHT - 4,
    width: A4_WIDTH,
    height: 4,
    color: GOLD_PRIMARY,
  });
  currentPage.drawRectangle({
    x: 0,
    y: headerBottomY,
    width: A4_WIDTH,
    height: 2.5,
    color: GOLD_PRIMARY,
  });

  // Side-by-side logos in header (FABER left, Taskforce right)
  const logoSize = 62;
  const logoY = A4_HEIGHT - 18 - logoSize;

  if (faberImage) {
    currentPage.drawRectangle({
      x: MARGIN_X - 2,
      y: logoY - 2,
      width: logoSize + 4,
      height: logoSize + 4,
      borderColor: GOLD_PRIMARY,
      borderWidth: 0.75,
      color: NAVY_800,
    });
    currentPage.drawImage(faberImage, {
      x: MARGIN_X,
      y: logoY,
      width: logoSize,
      height: logoSize,
    });
  }

  if (taskforceImage) {
    const rightLogoX = A4_WIDTH - MARGIN_X - logoSize;
    currentPage.drawRectangle({
      x: rightLogoX - 2,
      y: logoY - 2,
      width: logoSize + 4,
      height: logoSize + 4,
      borderColor: GOLD_PRIMARY,
      borderWidth: 0.75,
      color: NAVY_800,
    });
    currentPage.drawImage(taskforceImage, {
      x: rightLogoX,
      y: logoY,
      width: logoSize,
      height: logoSize,
    });
  }

  // Center cover title & reference metadata
  const centerX = A4_WIDTH / 2;
  const eyebrow = "CONFIDENTIAL SUPPLY INTRODUCTION";
  const eyebrowW = sansBold.widthOfTextAtSize(eyebrow, 7.5);
  currentPage.drawText(eyebrow, {
    x: centerX - eyebrowW / 2,
    y: A4_HEIGHT - 32,
    size: 7.5,
    font: sansBold,
    color: GOLD_LIGHT,
  });

  const mainTitle = toPdfSafeText("Gold Doré Supply Offer");
  const titleW = serifBold.widthOfTextAtSize(mainTitle, 21);
  currentPage.drawText(mainTitle, {
    x: centerX - titleW / 2,
    y: A4_HEIGHT - 58,
    size: 21,
    font: serifBold,
    color: TEXT_ON_NAVY,
  });

  const issuerLine = toPdfSafeText(
    "Issued by A-B-Sy FABER Consulting · in cooperation with the Gold Processing Taskforce"
  );
  const issuerW = serifRegular.widthOfTextAtSize(issuerLine, 9);
  currentPage.drawText(issuerLine, {
    x: centerX - issuerW / 2,
    y: A4_HEIGHT - 76,
    size: 9,
    font: serifRegular,
    color: GOLD_LIGHT,
  });

  // Meta bar inside lower header band
  const metaY = headerBottomY + 15;
  currentPage.drawRectangle({
    x: MARGIN_X,
    y: metaY - 5,
    width: CONTENT_WIDTH,
    height: 22,
    color: NAVY_800,
    borderColor: GOLD_PRIMARY,
    borderWidth: 0.6,
  });

  const refText = `REF: ${toPdfSafeText(offer.referenceCode)}`;
  currentPage.drawText(refText, {
    x: MARGIN_X + 10,
    y: metaY + 2,
    size: 8.2,
    font: sansBold,
    color: GOLD_ACCENT,
  });

  const dateText = `ISSUED: ${formatDate(offer.publicationDate).toUpperCase()}`;
  const dateW = sansRegular.widthOfTextAtSize(dateText, 7.6);
  currentPage.drawText(dateText, {
    x: centerX - dateW / 2 - 14,
    y: metaY + 2,
    size: 7.6,
    font: sansRegular,
    color: TEXT_ON_NAVY,
  });

  const validityShort = `VALIDITY: ${toPdfSafeText(offer.validityText).toUpperCase()}`;
  const validTrimmed =
    validityShort.length > 42 ? `${validityShort.slice(0, 39)}...` : validityShort;
  const validW = sansRegular.widthOfTextAtSize(validTrimmed, 7.3);
  currentPage.drawText(validTrimmed, {
    x: MARGIN_X + CONTENT_WIDTH - validW - 10,
    y: metaY + 2,
    size: 7.3,
    font: sansRegular,
    color: GOLD_LIGHT,
  });

  let cursorY = headerBottomY - 18;

  const ensureSpace = (neededHeight: number) => {
    if (cursorY - neededHeight < SAFE_BOTTOM_Y) {
      currentPage = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
      pages.push(currentPage);
      // Slim continuation header on subsequent pages
      currentPage.drawRectangle({
        x: 0,
        y: A4_HEIGHT - 44,
        width: A4_WIDTH,
        height: 44,
        color: NAVY_900,
      });
      currentPage.drawRectangle({
        x: 0,
        y: A4_HEIGHT - 45.5,
        width: A4_WIDTH,
        height: 1.5,
        color: GOLD_PRIMARY,
      });
      currentPage.drawText(
        toPdfSafeText(`Gold Doré Supply Offer  |  ${offer.referenceCode}`),
        {
          x: MARGIN_X,
          y: A4_HEIGHT - 27,
          size: 10,
          font: serifBold,
          color: TEXT_ON_NAVY,
        }
      );
      const contRight = "A-B-Sy FABER Consulting · Gold Processing Taskforce";
      const contW = sansRegular.widthOfTextAtSize(contRight, 8);
      currentPage.drawText(toPdfSafeText(contRight), {
        x: A4_WIDTH - MARGIN_X - contW,
        y: A4_HEIGHT - 26,
        size: 8,
        font: sansRegular,
        color: GOLD_LIGHT,
      });
      cursorY = A4_HEIGHT - 68;
    }
  };

  const drawSectionHeading = (title: string) => {
    ensureSpace(28);
    currentPage.drawText(toPdfSafeText(title.toUpperCase()), {
      x: MARGIN_X,
      y: cursorY,
      size: 9,
      font: sansBold,
      color: GOLD_PRIMARY,
    });
    currentPage.drawRectangle({
      x: MARGIN_X,
      y: cursorY - 5,
      width: CONTENT_WIDTH,
      height: 0.9,
      color: BORDER_SUBTLE,
    });
    currentPage.drawRectangle({
      x: MARGIN_X,
      y: cursorY - 5,
      width: 54,
      height: 1.4,
      color: GOLD_PRIMARY,
    });
    cursorY -= 18;
  };

  // Optional personalized buyer preparation ribbon (when downloaded from a matched lead)
  if (ctx.buyerCompany || ctx.matchScore) {
    ensureSpace(30);
    currentPage.drawRectangle({
      x: MARGIN_X,
      y: cursorY - 20,
      width: CONTENT_WIDTH,
      height: 22,
      color: CARD_BG,
      borderColor: GOLD_PRIMARY,
      borderWidth: 0.7,
    });

    const preparedFor = ctx.buyerCompany
      ? `Prepared exclusively for ${toPdfSafeText(ctx.buyerCompany)}${
          ctx.buyerName ? ` (${toPdfSafeText(ctx.buyerName)})` : ""
        }`
      : "Prepared for Qualified Buyer Inquiry";
    currentPage.drawText(preparedFor, {
      x: MARGIN_X + 10,
      y: cursorY - 12,
      size: 8.4,
      font: sansBold,
      color: NAVY_900,
    });

    if (typeof ctx.matchScore === "number" && ctx.matchScore > 0) {
      const scoreBadge = `REQUIREMENT MATCH: ${ctx.matchScore}%`;
      const badgeW = sansBold.widthOfTextAtSize(scoreBadge, 8);
      currentPage.drawText(scoreBadge, {
        x: MARGIN_X + CONTENT_WIDTH - badgeW - 10,
        y: cursorY - 12,
        size: 8,
        font: sansBold,
        color: GOLD_PRIMARY,
      });
    }

    cursorY -= 30;
  }

  // ---------------- SECTION 1: OFFER SUMMARY GRID ----------------
  let sectionNum = 1;
  drawSectionHeading(`${sectionNum++}. Offer Summary & Commercial Specification`);

  const destinationsFormatted =
    offer.destinations.length > 0
      ? offer.destinations
          .map((d) =>
            d === "Other" && offer.customDestination
              ? `Other (${offer.customDestination})`
              : d
          )
          .join(", ")
      : "N/A (Origin / Local Settlement)";

  const incotermsFormatted =
    offer.incoterms.length > 0
      ? offer.incoterms.map((code) => getIncotermLabel(code)).join(" | ")
      : "Confirmed upon consultation";

  const quantityFormatted =
    offer.quantityMinKg > 0 && offer.quantityMaxKg > 0
      ? `${offer.quantityMinKg.toLocaleString("en-US")} kg - ${offer.quantityMaxKg.toLocaleString("en-US")} kg`
      : offer.quantityMinKg > 0
        ? `Min ${offer.quantityMinKg.toLocaleString("en-US")} kg`
        : offer.quantityMaxKg > 0
          ? `Up to ${offer.quantityMaxKg.toLocaleString("en-US")} kg`
          : "On request";

  const procedureParts: string[] = [];
  if (offer.fcaRefineries.length > 0) {
    procedureParts.push(`FCA Refineries: ${offer.fcaRefineries.join(", ")}`);
  }
  if (offer.cifProcedures.length > 0) {
    procedureParts.push(
      `CIF Procedures: ${offer.cifProcedures
        .map((c) => getCifProcedureShortLabel(c))
        .join(", ")}`
    );
  }
  if (
    offer.cifProcedures.includes("SBLC_DLC_BLOCKED_FUNDS") &&
    offer.swiftInstruments &&
    offer.swiftInstruments.length > 0
  ) {
    procedureParts.push(
      `Acceptable SWIFT Message Transfers: ${formatSwiftInstruments(offer.swiftInstruments)}`
    );
  }
  if (offer.fobExwPaymentTerms) {
    procedureParts.push(`FOB / EXW Terms: ${offer.fobExwPaymentTerms}`);
  }
  const proceduresFormatted =
    procedureParts.length > 0
      ? `${procedureParts.join("  |  ")}  --  Note: Custom financier procedures are available upon request.`
      : "Standard verified assay & settlement protocol. Custom financier procedures are available upon request.";

  const scheduleSummary = getQuantityScheduleSummary({
    trialQuantityKg: offer.trialQuantityKg,
    monthlyQuantityKg: offer.monthlyQuantityKg,
    quantitySchedule: offer.quantitySchedule,
  });

  const summaryRows: Array<{ label: string; value: string; fullWidth?: boolean }> = [
    {
      label: "Origin Country",
      value: offer.originCountry || "Disclosed upon consultation",
    },
    { label: "Approved Destinations", value: destinationsFormatted },
    { label: "Quantity Range", value: quantityFormatted },
    { label: "Fineness / Purity", value: offer.purityRange || "Upon assay" },
    ...(scheduleSummary.hasAnySchedule
      ? [
          {
            label: "12-Month Delivery Schedule",
            value: scheduleSummary.compactSummary
              .replace(/×/g, "x")
              .replace(/·/g, "|")
              .replace(/–/g, "-"),
            fullWidth: true,
          },
        ]
      : []),
    {
      label: "Pricing Basis",
      value:
        offer.showPriceToBuyer && offer.pricingBasis
          ? offer.pricingBasis
          : "Confidential - disclosed upon consultation",
    },
    {
      label: "Offer Validity",
      value: offer.validityText || "Subject to confirmation",
    },
    {
      label: "Supported Incoterms",
      value: incotermsFormatted,
      fullWidth: true,
    },
    {
      label: "Procedures & Accepted Refineries",
      value: proceduresFormatted,
      fullWidth: true,
    },
  ];

  // If admin explicitly whitelisted seller name for publication (default false)
  if (offer.whitelistedSellerName) {
    summaryRows.push({
      label: "Mandate / Supplier Reference",
      value: offer.whitelistedSellerName,
      fullWidth: true,
    });
  }

  const colGap = 10;
  const halfWidth = (CONTENT_WIDTH - colGap) / 2;

  let i = 0;
  while (i < summaryRows.length) {
    const item = summaryRows[i];
    if (item.fullWidth) {
      const valueLines = wrapText(item.value, sansRegular, 8.8, CONTENT_WIDTH - 20);
      const boxHeight = Math.max(30, 17 + valueLines.length * 11.8);
      ensureSpace(boxHeight + 6);

      currentPage.drawRectangle({
        x: MARGIN_X,
        y: cursorY - boxHeight,
        width: CONTENT_WIDTH,
        height: boxHeight,
        color: CARD_BG,
        borderColor: BORDER_SUBTLE,
        borderWidth: 0.7,
      });

      currentPage.drawText(toPdfSafeText(item.label.toUpperCase()), {
        x: MARGIN_X + 10,
        y: cursorY - 11.5,
        size: 7,
        font: sansBold,
        color: GOLD_PRIMARY,
      });

      let lineY = cursorY - 23;
      for (const line of valueLines) {
        currentPage.drawText(line, {
          x: MARGIN_X + 10,
          y: lineY,
          size: 8.8,
          font: sansRegular,
          color: INK_BODY,
        });
        lineY -= 11.8;
      }

      cursorY -= boxHeight + 6;
      i += 1;
    } else {
      const next = summaryRows[i + 1];
      const pair = next && !next.fullWidth ? [item, next] : [item];
      const leftLines = wrapText(pair[0].value, sansBold, 9.1, halfWidth - 20);
      const rightLines = pair[1]
        ? wrapText(pair[1].value, sansBold, 9.1, halfWidth - 20)
        : [];
      const maxLines = Math.max(leftLines.length, rightLines.length, 1);
      const boxHeight = Math.max(32, 18 + maxLines * 12);

      ensureSpace(boxHeight + 6);

      pair.forEach((cell, idx) => {
        const boxX = MARGIN_X + idx * (halfWidth + colGap);
        const lines = idx === 0 ? leftLines : rightLines;

        currentPage.drawRectangle({
          x: boxX,
          y: cursorY - boxHeight,
          width: halfWidth,
          height: boxHeight,
          color: CARD_BG,
          borderColor: BORDER_SUBTLE,
          borderWidth: 0.7,
        });

        currentPage.drawText(toPdfSafeText(cell.label.toUpperCase()), {
          x: boxX + 10,
          y: cursorY - 11.5,
          size: 7,
          font: sansBold,
          color: GOLD_PRIMARY,
        });

        let lineY = cursorY - 23.5;
        for (const line of lines) {
          currentPage.drawText(line, {
            x: boxX + 10,
            y: lineY,
            size: 9.1,
            font: sansBold,
            color: NAVY_900,
          });
          lineY -= 12;
        }
      });

      cursorY -= boxHeight + 6;
      i += pair.length;
    }
  }

  cursorY -= 5;

  // ---------------- SECTION 2: DOCUMENTATION AVAILABLE ----------------
  if (offer.documentation.length > 0) {
    drawSectionHeading(
      `${sectionNum++}. Export & Compliance Documentation Available`
    );

    const docHalfW = (CONTENT_WIDTH - 12) / 2;
    const rowsCount = Math.ceil(offer.documentation.length / 2);

    for (let r = 0; r < rowsCount; r++) {
      ensureSpace(15);
      const leftDoc = offer.documentation[r * 2];
      const rightDoc = offer.documentation[r * 2 + 1];

      if (leftDoc) {
        currentPage.drawRectangle({
          x: MARGIN_X + 2,
          y: cursorY - 1.5,
          width: 4,
          height: 4,
          color: GOLD_PRIMARY,
        });
        currentPage.drawText(toPdfSafeText(leftDoc), {
          x: MARGIN_X + 12,
          y: cursorY - 2.5,
          size: 8.6,
          font: sansRegular,
          color: INK_BODY,
        });
      }

      if (rightDoc) {
        const rx = MARGIN_X + docHalfW + 12;
        currentPage.drawRectangle({
          x: rx + 2,
          y: cursorY - 1.5,
          width: 4,
          height: 4,
          color: GOLD_PRIMARY,
        });
        currentPage.drawText(toPdfSafeText(rightDoc), {
          x: rx + 12,
          y: cursorY - 2.5,
          size: 8.6,
          font: sansRegular,
          color: INK_BODY,
        });
      }

      cursorY -= 13.5;
    }
    cursorY -= 7;
  }

  // ---------------- CONSIGNMENT OVERVIEW (OPTIONAL) ----------------
  if (offer.description.trim().length > 0) {
    drawSectionHeading(`${sectionNum++}. Consignment Overview`);
    const descLines = wrapText(offer.description, sansRegular, 9, CONTENT_WIDTH);
    for (const line of descLines) {
      ensureSpace(13);
      if (line === "") {
        cursorY -= 6;
      } else {
        currentPage.drawText(line, {
          x: MARGIN_X,
          y: cursorY,
          size: 9,
          font: sansRegular,
          color: INK_BODY,
        });
        cursorY -= 12.2;
      }
    }
    cursorY -= 7;
  }

  // ---------------- TERMS & PROCEDURES ----------------
  drawSectionHeading(
    `${sectionNum++}. Commercial Terms & Transaction Procedures`
  );
  const termsLines = wrapText(
    offer.termsAndConditions,
    sansRegular,
    8.8,
    CONTENT_WIDTH
  );
  for (const line of termsLines) {
    ensureSpace(13);
    if (line === "") {
      cursorY -= 5;
    } else {
      currentPage.drawText(line, {
        x: MARGIN_X,
        y: cursorY,
        size: 8.8,
        font: sansRegular,
        color: INK_BODY,
      });
      cursorY -= 12;
    }
  }
  cursorY -= 9;

  // ---------------- ATTACHED PROCEDURE PDF DOWNLOAD LINK ----------------
  if (ctx.procedurePdfUrl && offer.procedurePdfFilename) {
    const procUrl = ctx.procedurePdfUrl;
    const procFilenameSafe = toPdfSafeText(offer.procedurePdfFilename);
    const introText = toPdfSafeText(
      `A dedicated procedure document ("${procFilenameSafe}") has been attached to this offer. Click the button or link below to download the full step-by-step procedure to follow:`
    );
    const introLines = wrapText(introText, sansRegular, 8.4, CONTENT_WIDTH - 28);
    const urlDisplay = toPdfSafeText(procUrl);
    const urlFontSize =
      sansRegular.widthOfTextAtSize(urlDisplay, 7.6) > CONTENT_WIDTH - 28
        ? 6.6
        : 7.6;

    const procBoxH = 22 + introLines.length * 11 + 26 + 16;
    ensureSpace(procBoxH + 10);

    const procBoxBottomY = cursorY - procBoxH;
    currentPage.drawRectangle({
      x: MARGIN_X,
      y: procBoxBottomY,
      width: CONTENT_WIDTH,
      height: procBoxH,
      color: CARD_BG,
      borderColor: GOLD_PRIMARY,
      borderWidth: 1,
    });
    currentPage.drawRectangle({
      x: MARGIN_X,
      y: procBoxBottomY,
      width: 3.5,
      height: procBoxH,
      color: GOLD_ACCENT,
    });

    currentPage.drawText("PROCEDURE TO FOLLOW -- ATTACHED PROCEDURE PDF", {
      x: MARGIN_X + 14,
      y: cursorY - 15,
      size: 8.2,
      font: sansBold,
      color: GOLD_PRIMARY,
    });

    let lineY = cursorY - 28;
    for (const line of introLines) {
      currentPage.drawText(line, {
        x: MARGIN_X + 14,
        y: lineY,
        size: 8.4,
        font: sansRegular,
        color: INK_BODY,
      });
      lineY -= 11;
    }

    // Clickable navy/gold download button pill
    const btnLabel = `DOWNLOAD PROCEDURE PDF (${procFilenameSafe.slice(0, 42)}${procFilenameSafe.length > 42 ? "..." : ""})`;
    const btnTextW = sansBold.widthOfTextAtSize(btnLabel, 8.3);
    const btnW = Math.min(CONTENT_WIDTH - 28, btnTextW + 20);
    const btnX = MARGIN_X + 14;
    const btnY = procBoxBottomY + 20;

    currentPage.drawRectangle({
      x: btnX,
      y: btnY,
      width: btnW,
      height: 18,
      color: NAVY_900,
      borderColor: GOLD_PRIMARY,
      borderWidth: 0.8,
    });
    currentPage.drawText(btnLabel, {
      x: btnX + 10,
      y: btnY + 5.8,
      size: 8.3,
      font: sansBold,
      color: GOLD_LIGHT,
    });
    addClickableLink(pdfDoc, currentPage, btnX, btnY, btnW, 18, procUrl);

    // Clickable direct URL printed beneath the button
    const urlY = procBoxBottomY + 6.5;
    currentPage.drawText(urlDisplay, {
      x: MARGIN_X + 14,
      y: urlY,
      size: urlFontSize,
      font: sansRegular,
      color: NAVY_800,
    });
    const urlW = Math.min(
      CONTENT_WIDTH - 28,
      sansRegular.widthOfTextAtSize(urlDisplay, urlFontSize)
    );
    addClickableLink(pdfDoc, currentPage, MARGIN_X + 14, urlY - 2, urlW, 11, procUrl);

    cursorY = procBoxBottomY - 10;
  }

  // ---------------- GOLD PROCESSING TASKFORCE CHANNEL OFFER LINK ----------------
  const taskforceUrl = normalizePublicTaskforceLink(
    ctx.taskforceLinkUrl ?? offer.taskforceLink
  );
  if (taskforceUrl) {
    const introText = toPdfSafeText(
      "View this offer directly in the Gold Processing Taskforce Channel by clicking the button or link below:"
    );
    const introLines = wrapText(introText, sansRegular, 8.4, CONTENT_WIDTH - 28);
    const urlDisplay = toPdfSafeText(taskforceUrl);
    const urlFontSize =
      sansRegular.widthOfTextAtSize(urlDisplay, 7.6) > CONTENT_WIDTH - 28
        ? 6.6
        : 7.6;
    const urlLines = wrapText(
      urlDisplay,
      sansRegular,
      urlFontSize,
      CONTENT_WIDTH - 28
    );

    const tfBoxH = 52 + introLines.length * 11 + urlLines.length * 10;
    ensureSpace(tfBoxH + 10);

    const tfBoxBottomY = cursorY - tfBoxH;
    currentPage.drawRectangle({
      x: MARGIN_X,
      y: tfBoxBottomY,
      width: CONTENT_WIDTH,
      height: tfBoxH,
      color: CARD_BG,
      borderColor: GOLD_PRIMARY,
      borderWidth: 1,
    });
    currentPage.drawRectangle({
      x: MARGIN_X,
      y: tfBoxBottomY,
      width: 3.5,
      height: tfBoxH,
      color: GOLD_ACCENT,
    });

    currentPage.drawText("GOLD PROCESSING TASKFORCE CHANNEL -- OFFER LINK", {
      x: MARGIN_X + 14,
      y: cursorY - 15,
      size: 8.2,
      font: sansBold,
      color: GOLD_PRIMARY,
    });

    let lineY = cursorY - 28;
    for (const line of introLines) {
      currentPage.drawText(line, {
        x: MARGIN_X + 14,
        y: lineY,
        size: 8.4,
        font: sansRegular,
        color: INK_BODY,
      });
      lineY -= 11;
    }

    // Clickable navy/gold button pill
    const btnLabel = "OPEN OFFER IN GOLD PROCESSING TASKFORCE CHANNEL";
    const btnTextW = sansBold.widthOfTextAtSize(btnLabel, 8.3);
    const btnW = Math.min(CONTENT_WIDTH - 28, btnTextW + 20);
    const btnX = MARGIN_X + 14;
    const btnY = lineY - 14;

    currentPage.drawRectangle({
      x: btnX,
      y: btnY,
      width: btnW,
      height: 18,
      color: NAVY_900,
      borderColor: GOLD_PRIMARY,
      borderWidth: 0.8,
    });
    currentPage.drawText(btnLabel, {
      x: btnX + 10,
      y: btnY + 5.8,
      size: 8.3,
      font: sansBold,
      color: GOLD_LIGHT,
    });
    addClickableLink(pdfDoc, currentPage, btnX, btnY, btnW, 18, taskforceUrl);

    // Clickable direct URL printed beneath the button
    let urlY = btnY - 11.5;
    for (const uLine of urlLines) {
      currentPage.drawText(uLine, {
        x: MARGIN_X + 14,
        y: urlY,
        size: urlFontSize,
        font: sansRegular,
        color: NAVY_800,
      });
      const lineW = Math.min(
        CONTENT_WIDTH - 28,
        sansRegular.widthOfTextAtSize(uLine, urlFontSize)
      );
      addClickableLink(
        pdfDoc,
        currentPage,
        MARGIN_X + 14,
        urlY - 2,
        lineW,
        10.5,
        taskforceUrl
      );
      urlY -= 10;
    }

    cursorY = tfBoxBottomY - 10;
  }

  // ---------------- CLOSING CALL-TO-ACTION BLOCK ----------------
  const ctaHeight = 72;
  ensureSpace(ctaHeight + 6);

  const ctaBottomY = cursorY - ctaHeight;
  currentPage.drawRectangle({
    x: MARGIN_X,
    y: ctaBottomY,
    width: CONTENT_WIDTH,
    height: ctaHeight,
    color: NAVY_900,
    borderColor: GOLD_PRIMARY,
    borderWidth: 1.2,
  });
  currentPage.drawRectangle({
    x: MARGIN_X,
    y: cursorY - 3,
    width: CONTENT_WIDTH,
    height: 3,
    color: GOLD_ACCENT,
  });

  currentPage.drawText("READY TO PROCEED? BOOK A CALL:", {
    x: MARGIN_X + 16,
    y: cursorY - 21,
    size: 10,
    font: sansBold,
    color: GOLD_ACCENT,
  });

  currentPage.drawText(
    toPdfSafeText(
      "Schedule a confidential consultation with A-B-Sy FABER Consulting to review full dossier, seller mandate & SPA:"
    ),
    {
      x: MARGIN_X + 16,
      y: cursorY - 35,
      size: 8.3,
      font: sansRegular,
      color: TEXT_ON_NAVY,
    }
  );

  // Highlighted clickable URL pill inside closing CTA
  const linkText = toPdfSafeText(bookingUrl);
  const linkTextW = sansBold.widthOfTextAtSize(linkText, 9.4);
  const pillW = Math.min(CONTENT_WIDTH - 32, linkTextW + 22);
  const pillX = MARGIN_X + 16;
  const pillY = ctaBottomY + 10;

  currentPage.drawRectangle({
    x: pillX,
    y: pillY,
    width: pillW,
    height: 20,
    color: GOLD_PRIMARY,
  });
  currentPage.drawText(linkText, {
    x: pillX + 11,
    y: pillY + 6.5,
    size: 9.4,
    font: sansBold,
    color: NAVY_900,
  });

  addClickableLink(pdfDoc, currentPage, pillX, pillY, pillW, 20, bookingUrl);

  // ---------------- STAMP BRANDED FOOTER ON EVERY PAGE ----------------
  const totalPages = pages.length;
  pages.forEach((page, idx) => {
    // Navy footer band
    page.drawRectangle({
      x: 0,
      y: 0,
      width: A4_WIDTH,
      height: FOOTER_HEIGHT,
      color: NAVY_900,
    });
    // Top gold rule
    page.drawRectangle({
      x: 0,
      y: FOOTER_HEIGHT,
      width: A4_WIDTH,
      height: 2,
      color: GOLD_PRIMARY,
    });

    // Both mini-logos on left of footer
    const miniSize = 26;
    const miniY = FOOTER_HEIGHT - 36;
    if (faberImage) {
      page.drawImage(faberImage, {
        x: MARGIN_X,
        y: miniY,
        width: miniSize,
        height: miniSize,
      });
    }
    if (taskforceImage) {
      page.drawImage(taskforceImage, {
        x: MARGIN_X + miniSize + 6,
        y: miniY,
        width: miniSize,
        height: miniSize,
      });
    }

    const brandTextX = MARGIN_X + miniSize * 2 + 16;
    page.drawText("A-B-Sy FABER Consulting", {
      x: brandTextX,
      y: FOOTER_HEIGHT - 20,
      size: 8.8,
      font: serifBold,
      color: GOLD_LIGHT,
    });

    const footerUrlLabel = `Book consultation: ${toPdfSafeText(bookingUrl)}`;
    const footerUrlW = sansRegular.widthOfTextAtSize(footerUrlLabel, 7.6);
    page.drawText(footerUrlLabel, {
      x: brandTextX,
      y: FOOTER_HEIGHT - 31,
      size: 7.6,
      font: sansRegular,
      color: GOLD_ACCENT,
    });
    addClickableLink(
      pdfDoc,
      page,
      brandTextX,
      FOOTER_HEIGHT - 34,
      footerUrlW,
      11,
      bookingUrl
    );

    const pageNumText = `Page ${idx + 1} of ${totalPages}`;
    const pageNumW = sansRegular.widthOfTextAtSize(pageNumText, 7.8);
    page.drawText(pageNumText, {
      x: A4_WIDTH - MARGIN_X - pageNumW,
      y: FOOTER_HEIGHT - 22,
      size: 7.8,
      font: sansRegular,
      color: TEXT_ON_NAVY,
    });

    // Disclaimer line across lower footer band
    const disclaimerLines = wrapText(
      DISCLAIMER_TEXT,
      sansRegular,
      6.7,
      CONTENT_WIDTH
    );
    let dy = 24;
    for (const dLine of disclaimerLines.slice(0, 2)) {
      page.drawText(dLine, {
        x: MARGIN_X,
        y: dy,
        size: 6.7,
        font: sansRegular,
        color: rgb(194 / 255, 200 / 255, 212 / 255),
      });
      dy -= 9.2;
    }
  });

  // Unused color reference safeguard (keeps strict TS happy if adjusted)
  void INK_MUTED;

  return pdfDoc.save();
}
