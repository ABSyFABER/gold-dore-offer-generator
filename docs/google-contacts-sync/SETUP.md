# Google Contacts Cleanup Sheet & Direct Contacts Sync Setup

This integration connects the **Gold Doré Offer Generator** directly to your **Contacts Cleanup** Google Sheet (`1JGTY9DS9bsrAfsdMh5TQubf-Pc6ti0uB9jfHETCM9mg`) and **Google Contacts** (`absycompany@gmail.com`).

## Contact Field Mapping

Every user who opts in to the newsletter is pushed with this exact Google Contacts structure:

| Google Contacts Field | Value | Example |
|---|---|---|
| **First Name** (`givenName`) | `<Full Name> <Country>` | `Elena Rostova Switzerland` |
| **Last Name** (`familyName`) | `Gold Buyer` or `Gold Facilitator` | `Gold Buyer` |
| **Email (Work)** | Corporate email with description `Work` | `elena@helvetia-bullion.ch` (`Work`) |
| **Email (Gmail)** | Gmail address with description `Gmail` | `elena.rostova@gmail.com` (`Gmail`) |
| **Phone (WhatsApp)** | WhatsApp number | `+41 79 123 45 67` (`WhatsApp`) |
| **Company** | Company / Entity name | `Helvetia Bullion AG` |
| **Notes** | Required newsletter tag (preserves existing notes) | `Send me A-B-Sy newsletter` |

## One-Time Apps Script Activation (2 minutes)

1. Open your **Contacts Cleanup** spreadsheet:
   `https://docs.google.com/spreadsheets/d/1JGTY9DS9bsrAfsdMh5TQubf-Pc6ti0uB9jfHETCM9mg/edit`
2. Go to **Extensions → Apps Script**.
3. Click **`+` → Script**, name it `NewsletterContactsSync`, and paste the full contents of [`NewsletterContactsSync.gs`](./NewsletterContactsSync.gs).
4. Verify **Services (`+`)** includes **People API** (`People`) — it is already enabled for your cleanup script.
5. Open **Project Settings (gear icon) → Script Properties** and add:
   - `SYNC_SECRET` — any strong random string (e.g., 32+ chars)
   - `OFFER_APP_URL` — `https://gold-dore-offer-generator.buildandprotect.workers.dev`
6. Select **`setupNewsletterSync`** in the function dropdown and click **Run** (this adds the **Newsletter Sync** menu in your spreadsheet without touching your existing `onOpen()` and adds an hourly background pull trigger).
7. Click **Deploy → New deployment → Web app**:
   - **Execute as:** `Me` (`absycompany@gmail.com`)
   - **Who has access:** `Anyone` (every request is authenticated via `SYNC_SECRET`)
   - Copy the **Web app URL** (`https://script.google.com/macros/s/.../exec`).
8. Set two secrets on your Cloudflare Worker (`gold-dore-offer-generator`):
   ```bash
   npx wrangler secret put GOOGLE_CONTACTS_WEBHOOK_URL --name gold-dore-offer-generator
   npx wrangler secret put GOOGLE_CONTACTS_WEBHOOK_SECRET --name gold-dore-offer-generator
   ```
   (Use the Web app URL and the exact same `SYNC_SECRET` value.)

## How Sync Runs Automatically

- **Real-time Push:** Whenever a user registers with Newsletter Opt-In checked or updates their account profile while opted in, the Offer Generator immediately pushes their formatted contact to the Apps Script Web App, which upserts the row in `Newsletter Opt-Ins`, updates `Contacts`, and creates/updates the contact directly in Google Contacts.
- **Hourly Pull Failsafe:** The Apps Script hourly trigger calls `GET /api/integrations/newsletter-contacts` to catch any missed rows and reports back synced `resourceName` IDs.
- **Manual Controls:**
  - In the spreadsheet: **Newsletter Sync → Sync Pending Rows to Google Contacts** (syncs existing pending rows immediately!).
  - In the Offer Generator Admin Console (**Users & Locations** tab): **Sync Newsletter to Google Contacts** button + **Google Contacts CSV** backup export.
