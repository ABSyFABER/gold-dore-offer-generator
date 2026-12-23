/**
 * Gold Doré Offer Generator — Newsletter -> Contacts Cleanup Sheet & Google Contacts Sync
 *
 * Add this file as a new script file (e.g., "NewsletterContactsSync") in the
 * Apps Script project bound to your "Contacts Cleanup" Google Sheet:
 *   Extensions -> Apps Script -> "+" -> Script
 *
 * Compatible with the existing 17-column "Newsletter Opt-Ins" tab schema
 * (shared across A-B-Sy FABER Consulting & BuyBackAfrica):
 *   Synced At | Account ID | Contact Resource Name | Given Name (Name + Country) |
 *   Family Name (Role) | Work Email (Work) | Gmail Address (Gmail) |
 *   Preferred Delivery | Phone | Company | Notes | Newsletter Status |
 *   Sync Result | BuyBackAfrica Opt-In | A-B-Sy Opt-In | Source(s) | Last Opt-In At
 *
 * Prerequisite:
 *   The "People API" Advanced Google Service (identifier: People) must be enabled
 *   under Services (+) — your Contacts Cleanup sheet already uses it.
 *
 * Script Properties (Project Settings -> Script Properties):
 *   - SYNC_SECRET       : Shared secret matching Cloudflare Worker GOOGLE_CONTACTS_WEBHOOK_SECRET
 *   - OFFER_APP_URL     : Base URL of your Gold Doré Offer Generator
 */

const NEWSLETTER_TAB_NAME = "Newsletter Opt-Ins";
const CONTACTS_TAB_NAME = "Contacts";
const NEWSLETTER_NOTE_TEXT = "Send me A-B-Sy newsletter";
const OFFER_GENERATOR_SOURCE = "Gold Doré Offer Generator";

const NEWSLETTER_HEADERS = [
  "Synced At",
  "Account ID",
  "Contact Resource Name",
  "Given Name (Name + Country)",
  "Family Name (Role)",
  "Work Email (Work)",
  "Gmail Address (Gmail)",
  "Preferred Delivery",
  "Phone",
  "Company",
  "Notes",
  "Newsletter Status",
  "Sync Result",
  "BuyBackAfrica Opt-In",
  "A-B-Sy Opt-In",
  "Source(s)",
  "Last Opt-In At",
];

// 1-based column indices in "Newsletter Opt-Ins"
const COL_SYNCED_AT = 1;
const COL_ACCOUNT_ID = 2;
const COL_RESOURCE_NAME = 3;
const COL_GIVEN_NAME = 4;
const COL_FAMILY_NAME = 5;
const COL_WORK_EMAIL = 6;
const COL_GMAIL_EMAIL = 7;
const COL_PREFERRED_DELIVERY = 8;
const COL_PHONE = 9;
const COL_COMPANY = 10;
const COL_NOTES = 11;
const COL_NEWSLETTER_STATUS = 12;
const COL_SYNC_RESULT = 13;
const COL_BBA_OPT_IN = 14;
const COL_ABSY_OPT_IN = 15;
const COL_SOURCES = 16;
const COL_LAST_OPT_IN_AT = 17;

/**
 * Installs an installable onOpen menu trigger (so it never conflicts with any
 * existing simple onOpen() in Code.gs) plus an hourly pull failsafe trigger.
 * Run this once from the Apps Script editor.
 */
function setupNewsletterSync() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureNewsletterTab_(ss);

  const triggers = ScriptApp.getProjectTriggers();
  const hasOpenTrigger = triggers.some(
    (t) => t.getHandlerFunction() === "onOpenNewsletterSyncMenu"
  );
  if (!hasOpenTrigger) {
    ScriptApp.newTrigger("onOpenNewsletterSyncMenu")
      .forSpreadsheet(ss)
      .onOpen()
      .create();
  }

  const hasHourlyPull = triggers.some(
    (t) => t.getHandlerFunction() === "pullNewsletterSubscribersFromApp"
  );
  if (!hasHourlyPull) {
    ScriptApp.newTrigger("pullNewsletterSubscribersFromApp")
      .timeBased()
      .everyHours(1)
      .create();
  }

  onOpenNewsletterSyncMenu();
}

/**
 * Adds a dedicated "Newsletter Sync" menu to the spreadsheet UI.
 */
function onOpenNewsletterSyncMenu() {
  try {
    SpreadsheetApp.getUi()
      .createMenu("Newsletter Sync")
      .addItem(
        "Sync Pending Rows to Google Contacts",
        "syncPendingNewsletterRowsToContacts"
      )
      .addItem(
        "Re-Sync All Newsletter Rows to Google Contacts",
        "resyncAllNewsletterRowsToContacts"
      )
      .addSeparator()
      .addItem(
        "Pull Subscribers from Offer Generator & Sync",
        "pullNewsletterSubscribersFromApp"
      )
      .addToUi();
  } catch (err) {
    Logger.log("Menu registration skipped (non-UI context): " + err);
  }
}

/**
 * Web App HTTP POST endpoint called automatically by Gold Doré Offer Generator
 * whenever a user opts in to the newsletter, updates their profile, or when
 * an admin clicks "Sync Newsletter to Google Contacts".
 *
 * Deploy via: Deploy -> New deployment -> Web app
 *   Execute as: Me (absycompany@gmail.com)
 *   Who has access: Anyone (requests are authenticated via SYNC_SECRET)
 */
function doPost(e) {
  try {
    const raw =
      e && e.postData && e.postData.contents ? e.postData.contents : "{}";
    const body = JSON.parse(raw);

    const expectedSecret = getScriptProp_("SYNC_SECRET");
    if (!expectedSecret) {
      return jsonResponse_({
        ok: false,
        error: "SYNC_SECRET Script Property is not configured.",
      });
    }

    const providedSecret = String(
      body.secret || (e && e.parameter && e.parameter.secret) || ""
    ).trim();
    if (!providedSecret || providedSecret !== expectedSecret) {
      return jsonResponse_({ ok: false, error: "Unauthorized" });
    }

    const contacts = Array.isArray(body.contacts)
      ? body.contacts
      : body.contact
        ? [body.contact]
        : [];

    const results = processContactsBatch_(contacts);
    return jsonResponse_({
      ok: true,
      processed: results.length,
      results: results,
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: String(err && err.message ? err.message : err),
    });
  }
}

/**
 * Health check endpoint (GET). Does not expose any contact data.
 */
function doGet() {
  return jsonResponse_({
    ok: true,
    service: "contacts-cleanup-newsletter-sync",
    spreadsheetId: SpreadsheetApp.getActiveSpreadsheet().getId(),
  });
}

/**
 * Menu / manual action: syncs any rows in "Newsletter Opt-Ins" whose Sync Result
 * is not "SYNCED" directly to Google Contacts and updates the Contacts tab.
 */
function syncPendingNewsletterRowsToContacts() {
  return syncSheetNewsletterRows_(false);
}

/**
 * Menu / manual action: forces a full re-sync of every row in "Newsletter Opt-Ins".
 */
function resyncAllNewsletterRowsToContacts() {
  return syncSheetNewsletterRows_(true);
}

/**
 * Pulls all newsletter opt-in users from Gold Doré Offer Generator's secured
 * GET /api/integrations/newsletter-contacts endpoint, upserts them into the
 * sheet and Google Contacts, and reports synced resourceNames back to the app.
 */
function pullNewsletterSubscribersFromApp() {
  const appUrl = getScriptProp_("OFFER_APP_URL").replace(/\/+$/, "");
  const secret = getScriptProp_("SYNC_SECRET");
  if (!appUrl || !secret) {
    throw new Error(
      "Set OFFER_APP_URL and SYNC_SECRET in Project Settings -> Script Properties first."
    );
  }

  const endpoint = appUrl + "/api/integrations/newsletter-contacts";
  const res = UrlFetchApp.fetch(endpoint, {
    method: "get",
    headers: { Authorization: "Bearer " + secret },
    muteHttpExceptions: true,
  });

  const code = res.getResponseCode();
  if (code < 200 || code >= 300) {
    throw new Error(
      "Offer Generator pull failed (HTTP " +
        code +
        "): " +
        res.getContentText().slice(0, 300)
    );
  }

  const payload = JSON.parse(res.getContentText());
  const contacts = Array.isArray(payload.contacts) ? payload.contacts : [];
  if (contacts.length === 0) {
    return { ok: true, count: 0, results: [] };
  }

  const results = processContactsBatch_(contacts);

  // Report synced status & resourceNames back to Offer Generator D1
  try {
    UrlFetchApp.fetch(endpoint, {
      method: "post",
      contentType: "application/json",
      headers: { Authorization: "Bearer " + secret },
      payload: JSON.stringify({ results: results }),
      muteHttpExceptions: true,
    });
  } catch (ackErr) {
    Logger.log("Status callback warning: " + ackErr);
  }

  return { ok: true, count: results.length, results: results };
}

/**
 * Core batch processor: upserts each contact into Google Contacts via People API,
 * upserts the tracking row in "Newsletter Opt-Ins", and keeps "Contacts" tab updated.
 */
function processContactsBatch_(contacts) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const nlSheet = ensureNewsletterTab_(ss);
  const contactsSheet = ss.getSheetByName(CONTACTS_TAB_NAME);
  const results = [];

  for (let i = 0; i < contacts.length; i += 1) {
    const raw = contacts[i] || {};
    const contact = normalizeIncomingContact_(raw);
    const nowIso = new Date().toISOString();

    try {
      const synced = upsertGoogleContact_(contact, contactsSheet);
      upsertNewsletterRow_(nlSheet, contact, {
        resourceName: synced.resourceName,
        syncResult: "SYNCED (" + synced.action + ")",
        syncedAt: nowIso,
      });
      if (contactsSheet) {
        upsertContactsTabRow_(contactsSheet, synced.person);
      }
      results.push({
        userId: contact.userId,
        status: "SYNCED",
        action: synced.action,
        resourceName: synced.resourceName,
      });
    } catch (err) {
      const errMsg = String(err && err.message ? err.message : err);
      upsertNewsletterRow_(nlSheet, contact, {
        resourceName: contact.resourceName || "",
        syncResult: "FAILED: " + errMsg.slice(0, 180),
        syncedAt: "",
      });
      results.push({
        userId: contact.userId,
        status: "FAILED",
        resourceName: contact.resourceName || null,
        error: errMsg,
      });
    }
  }

  return results;
}

function syncSheetNewsletterRows_(includeAlreadySynced) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const nlSheet = ensureNewsletterTab_(ss);
  const contactsSheet = ss.getSheetByName(CONTACTS_TAB_NAME);

  const lastRow = nlSheet.getLastRow();
  if (lastRow < 2) {
    return { synced: 0, failed: 0 };
  }

  const values = nlSheet
    .getRange(2, 1, lastRow - 1, NEWSLETTER_HEADERS.length)
    .getValues();

  let syncedCount = 0;
  let failedCount = 0;

  for (let idx = 0; idx < values.length; idx += 1) {
    const row = values[idx];
    const rowNum = idx + 2;
    const syncResult = String(row[COL_SYNC_RESULT - 1] || "")
      .trim()
      .toUpperCase();
    if (!includeAlreadySynced && syncResult.indexOf("SYNCED") === 0) {
      continue;
    }

    const contact = normalizeIncomingContact_({
      userId: row[COL_ACCOUNT_ID - 1],
      resourceName: row[COL_RESOURCE_NAME - 1],
      firstName: row[COL_GIVEN_NAME - 1],
      lastName: row[COL_FAMILY_NAME - 1],
      workEmail: row[COL_WORK_EMAIL - 1],
      gmailEmail: row[COL_GMAIL_EMAIL - 1],
      whatsapp: row[COL_PHONE - 1],
      company: row[COL_COMPANY - 1],
      notes: row[COL_NOTES - 1],
      optedInAt: row[COL_LAST_OPT_IN_AT - 1],
    });

    if (!contact.firstName && !contact.workEmail && !contact.gmailEmail) {
      continue;
    }

    const nowIso = new Date().toISOString();
    try {
      const synced = upsertGoogleContact_(contact, contactsSheet);
      nlSheet.getRange(rowNum, COL_SYNCED_AT).setValue(nowIso);
      nlSheet.getRange(rowNum, COL_RESOURCE_NAME).setValue(synced.resourceName);
      nlSheet
        .getRange(rowNum, COL_SYNC_RESULT)
        .setValue("SYNCED (" + synced.action + ")");
      if (contactsSheet) {
        upsertContactsTabRow_(contactsSheet, synced.person);
      }
      syncedCount += 1;
    } catch (err) {
      const errMsg = String(err && err.message ? err.message : err);
      nlSheet
        .getRange(rowNum, COL_SYNC_RESULT)
        .setValue("FAILED: " + errMsg.slice(0, 180));
      failedCount += 1;
    }
  }

  return { synced: syncedCount, failed: failedCount };
}

/**
 * Creates or updates a Google Contact directly via People API.
 * - First Name (givenName): "<First Name> <Last Name> <Country>"
 * - Last Name (familyName): "Gold Buyer" or "Gold Facilitator"
 * - Corporate email: type "work" (displayed as "Work" in Google Contacts)
 * - Gmail address: type "Gmail" (displayed as "Gmail" in Google Contacts)
 * - Notes (biographies): includes "Send me A-B-Sy newsletter"
 */
function upsertGoogleContact_(contact, contactsSheet) {
  const existing = findExistingGoogleContact_(contact, contactsSheet);

  const desiredEmails = [];
  if (contact.workEmail) {
    desiredEmails.push({ value: contact.workEmail, type: "work" });
  }
  if (contact.gmailEmail) {
    desiredEmails.push({ value: contact.gmailEmail, type: "Gmail" });
  }

  if (existing) {
    const mergedEmails = mergeEmailAddresses_(
      existing.emailAddresses || [],
      desiredEmails
    );
    const mergedPhones = mergePhoneNumbers_(
      existing.phoneNumbers || [],
      contact.whatsapp
    );
    const mergedNotes = mergeNewsletterNote_(
      existing.biographies && existing.biographies[0]
        ? existing.biographies[0].value
        : "",
      contact.notes || NEWSLETTER_NOTE_TEXT
    );

    const updateBody = {
      etag: existing.etag,
      names: [
        {
          givenName: contact.firstName,
          familyName: contact.lastName,
        },
      ],
      emailAddresses: mergedEmails,
      biographies: [{ value: mergedNotes, contentType: "TEXT_PLAIN" }],
    };

    const updateFields = ["names", "emailAddresses", "biographies"];

    if (mergedPhones.length > 0) {
      updateBody.phoneNumbers = mergedPhones;
      updateFields.push("phoneNumbers");
    }

    if (contact.company) {
      const existingOrg =
        existing.organizations && existing.organizations[0]
          ? existing.organizations[0]
          : {};
      updateBody.organizations = [
        {
          name: contact.company,
          title: existingOrg.title || undefined,
        },
      ];
      updateFields.push("organizations");
    }

    const updated = People.People.updateContact(
      updateBody,
      existing.resourceName,
      { updatePersonFields: updateFields.join(",") }
    );

    return {
      action: "updated",
      resourceName: updated.resourceName,
      person: updated,
    };
  }

  const createBody = {
    names: [
      {
        givenName: contact.firstName,
        familyName: contact.lastName,
      },
    ],
    emailAddresses: desiredEmails,
    biographies: [
      {
        value: contact.notes || NEWSLETTER_NOTE_TEXT,
        contentType: "TEXT_PLAIN",
      },
    ],
  };

  if (contact.whatsapp) {
    createBody.phoneNumbers = [{ value: contact.whatsapp, type: "WhatsApp" }];
  }
  if (contact.company) {
    createBody.organizations = [{ name: contact.company }];
  }

  const created = People.People.createContact(createBody);
  return {
    action: "created",
    resourceName: created.resourceName,
    person: created,
  };
}

function findExistingGoogleContact_(contact, contactsSheet) {
  const personFields =
    "names,emailAddresses,phoneNumbers,organizations,biographies";

  // 1. Direct lookup by known resourceName
  if (contact.resourceName) {
    try {
      const p = People.People.get(contact.resourceName, {
        personFields: personFields,
      });
      if (p && p.resourceName) return p;
    } catch (err) {
      Logger.log(
        "Direct resourceName lookup missed, falling back to search: " + err
      );
    }
  }

  // 2. Search Google Contacts by workEmail or gmailEmail
  const emailsToSearch = [];
  if (contact.workEmail) emailsToSearch.push(contact.workEmail);
  if (contact.gmailEmail && contact.gmailEmail !== contact.workEmail) {
    emailsToSearch.push(contact.gmailEmail);
  }

  for (let i = 0; i < emailsToSearch.length; i += 1) {
    const email = emailsToSearch[i].toLowerCase();
    try {
      const res = People.People.searchContacts({
        query: email,
        readMask: personFields,
        pageSize: 10,
      });
      const matches = (res && res.results) || [];
      for (let m = 0; m < matches.length; m += 1) {
        const person = matches[m].person;
        const pEmails = (person && person.emailAddresses) || [];
        const hasExact = pEmails.some(
          (item) => String(item.value || "").trim().toLowerCase() === email
        );
        if (hasExact) {
          return People.People.get(person.resourceName, {
            personFields: personFields,
          });
        }
      }
    } catch (err) {
      Logger.log("People searchContacts error for " + email + ": " + err);
    }
  }

  // 3. Fallback lookup in Contacts tab by email
  if (contactsSheet && emailsToSearch.length > 0) {
    const lastRow = contactsSheet.getLastRow();
    if (lastRow >= 2) {
      const data = contactsSheet.getRange(2, 1, lastRow - 1, 6).getValues();
      for (let r = 0; r < data.length; r += 1) {
        const resName = String(data[r][0] || "").trim();
        const cellEmails = String(data[r][5] || "").toLowerCase();
        if (!resName || !cellEmails) continue;
        const found = emailsToSearch.some(
          (em) => cellEmails.indexOf(em.toLowerCase()) !== -1
        );
        if (found) {
          try {
            return People.People.get(resName, { personFields: personFields });
          } catch (err) {
            Logger.log("Fallback get failed for " + resName + ": " + err);
          }
        }
      }
    }
  }

  return null;
}

function mergeEmailAddresses_(existingEmails, desiredEmails) {
  const byValue = new Map();

  for (let i = 0; i < existingEmails.length; i += 1) {
    const item = existingEmails[i];
    const val = String(item.value || "").trim();
    if (!val) continue;
    byValue.set(val.toLowerCase(), {
      value: val,
      type: item.type || undefined,
    });
  }

  for (let j = 0; j < desiredEmails.length; j += 1) {
    const d = desiredEmails[j];
    const val = String(d.value || "").trim();
    if (!val) continue;
    byValue.set(val.toLowerCase(), {
      value: val,
      type: d.type,
    });
  }

  return Array.from(byValue.values());
}

function mergePhoneNumbers_(existingPhones, whatsapp) {
  const result = [];
  const seenDigits = new Set();

  for (let i = 0; i < existingPhones.length; i += 1) {
    const p = existingPhones[i];
    const val = String(p.value || "").trim();
    if (!val) continue;
    const digits = val.replace(/\D/g, "");
    if (digits) seenDigits.add(digits);
    result.push({ value: val, type: p.type || undefined });
  }

  const cleanWa = String(whatsapp || "")
    .replace(/^whatsapp:\s*/i, "")
    .trim();
  if (cleanWa) {
    const waDigits = cleanWa.replace(/\D/g, "");
    if (!waDigits || !seenDigits.has(waDigits)) {
      result.push({ value: cleanWa, type: "WhatsApp" });
    }
  }

  return result;
}

function mergeNewsletterNote_(existingNotes, requiredNote) {
  const note = String(requiredNote || NEWSLETTER_NOTE_TEXT).trim();
  const current = String(existingNotes || "").trim();
  if (!current) return note;
  if (current.toLowerCase().indexOf(note.toLowerCase()) !== -1) {
    return current;
  }
  return current + "\n" + note;
}

function mergeSources_(existingSources, nextSource) {
  const parts = String(existingSources || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.indexOf(nextSource) === -1) {
    parts.push(nextSource);
  }
  return parts.join(", ");
}

function normalizeIncomingContact_(raw) {
  const workEmail = String(raw.workEmail || "").trim().toLowerCase();
  const gmailEmail = String(raw.gmailEmail || "").trim().toLowerCase();
  const roleRaw = String(raw.role || raw.lastName || "Buyer").trim();
  const lastName =
    raw.lastName === "Gold Buyer" || raw.lastName === "Gold Facilitator"
      ? raw.lastName
      : roleRaw.toLowerCase().indexOf("facilitator") !== -1 ||
          roleRaw.toLowerCase().indexOf("mandate") !== -1
        ? "Gold Facilitator"
        : "Gold Buyer";

  return {
    userId: String(raw.userId || "").trim(),
    firstName: String(raw.firstName || "").trim(),
    lastName: lastName,
    workEmail: workEmail,
    gmailEmail: gmailEmail,
    whatsapp: String(raw.whatsapp || "").trim(),
    company: String(raw.company || "").trim(),
    notes:
      String(raw.notes || NEWSLETTER_NOTE_TEXT).trim() || NEWSLETTER_NOTE_TEXT,
    optedInAt: String(raw.optedInAt || "").trim(),
    resourceName: String(raw.resourceName || "").trim(),
  };
}

function ensureNewsletterTab_(ss) {
  let sheet = ss.getSheetByName(NEWSLETTER_TAB_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(NEWSLETTER_TAB_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet
      .getRange(1, 1, 1, NEWSLETTER_HEADERS.length)
      .setValues([NEWSLETTER_HEADERS]);
    sheet.setFrozenRows(1);
    sheet
      .getRange(1, 1, 1, NEWSLETTER_HEADERS.length)
      .setFontWeight("bold")
      .setBackground("#0A192F")
      .setFontColor("#E6C888");
  }
  return sheet;
}

function upsertNewsletterRow_(nlSheet, contact, statusObj) {
  const preferredDelivery = contact.workEmail || contact.gmailEmail || "";
  const phoneDisplay = contact.whatsapp
    ? contact.whatsapp.toLowerCase().indexOf("whatsapp:") === 0
      ? contact.whatsapp
      : "whatsapp: " + contact.whatsapp
    : "";

  const lastRow = nlSheet.getLastRow();
  if (lastRow >= 2) {
    const existing = nlSheet
      .getRange(2, 1, lastRow - 1, NEWSLETTER_HEADERS.length)
      .getValues();
    for (let i = 0; i < existing.length; i += 1) {
      const row = existing[i];
      const rowUserId = String(row[COL_ACCOUNT_ID - 1] || "").trim();
      const rowWork = String(row[COL_WORK_EMAIL - 1] || "")
        .trim()
        .toLowerCase();
      const rowGmail = String(row[COL_GMAIL_EMAIL - 1] || "")
        .trim()
        .toLowerCase();

      const matched =
        (contact.userId && rowUserId === contact.userId) ||
        (contact.workEmail && rowWork === contact.workEmail) ||
        (contact.gmailEmail && rowGmail === contact.gmailEmail);

      if (matched) {
        const mergedRow = [
          statusObj.syncedAt || row[COL_SYNCED_AT - 1] || "",
          contact.userId || row[COL_ACCOUNT_ID - 1] || "",
          statusObj.resourceName || row[COL_RESOURCE_NAME - 1] || "",
          contact.firstName || row[COL_GIVEN_NAME - 1] || "",
          contact.lastName || row[COL_FAMILY_NAME - 1] || "",
          contact.workEmail || row[COL_WORK_EMAIL - 1] || "",
          contact.gmailEmail || row[COL_GMAIL_EMAIL - 1] || "",
          preferredDelivery || row[COL_PREFERRED_DELIVERY - 1] || "",
          phoneDisplay || row[COL_PHONE - 1] || "",
          contact.company || row[COL_COMPANY - 1] || "",
          mergeNewsletterNote_(row[COL_NOTES - 1], contact.notes),
          "OPTED_IN",
          statusObj.syncResult || "",
          row[COL_BBA_OPT_IN - 1] || "No",
          "Yes",
          mergeSources_(row[COL_SOURCES - 1], OFFER_GENERATOR_SOURCE),
          contact.optedInAt || row[COL_LAST_OPT_IN_AT - 1] || "",
        ];
        nlSheet
          .getRange(i + 2, 1, 1, NEWSLETTER_HEADERS.length)
          .setValues([mergedRow]);
        return;
      }
    }
  }

  nlSheet.appendRow([
    statusObj.syncedAt || "",
    contact.userId,
    statusObj.resourceName || "",
    contact.firstName,
    contact.lastName,
    contact.workEmail,
    contact.gmailEmail,
    preferredDelivery,
    phoneDisplay,
    contact.company,
    contact.notes || NEWSLETTER_NOTE_TEXT,
    "OPTED_IN",
    statusObj.syncResult || "",
    "No",
    "Yes",
    OFFER_GENERATOR_SOURCE,
    contact.optedInAt,
  ]);
}

/**
 * Keeps the main "Contacts" cleanup tab synchronized with any created/updated contact.
 * Columns: resourceName | etag | given | family | phones | emails | org | title | notes
 */
function upsertContactsTabRow_(contactsSheet, person) {
  if (!person || !person.resourceName) return;

  const primaryName = (person.names && person.names[0]) || {};
  const primaryOrg = (person.organizations && person.organizations[0]) || {};
  const primaryBio = (person.biographies && person.biographies[0]) || {};

  const phonesStr = (person.phoneNumbers || [])
    .map((p) => {
      const label = p.formattedType || p.type || "";
      return label ? label.toLowerCase() + ": " + p.value : p.value;
    })
    .filter(Boolean)
    .join("; ");

  const emailsStr = (person.emailAddresses || [])
    .map((e) => e.value)
    .filter(Boolean)
    .join("; ");

  const rowValues = [
    person.resourceName,
    person.etag || "",
    primaryName.givenName || "",
    primaryName.familyName || "",
    phonesStr,
    emailsStr,
    primaryOrg.name || "",
    primaryOrg.title || "",
    primaryBio.value || "",
  ];

  const lastRow = contactsSheet.getLastRow();
  if (lastRow >= 2) {
    const ids = contactsSheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < ids.length; i += 1) {
      if (String(ids[i][0] || "").trim() === person.resourceName) {
        contactsSheet.getRange(i + 2, 1, 1, 9).setValues([rowValues]);
        return;
      }
    }
  }

  contactsSheet.appendRow(rowValues);
}

function getScriptProp_(key) {
  return String(
    PropertiesService.getScriptProperties().getProperty(key) || ""
  ).trim();
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
