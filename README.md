# Gold Doré Offer Generator

Full-stack matching platform built for **A-B-Sy FABER Consulting** in cooperation with the **Gold Processing Taskforce**. Buyers submit structured Gold Doré purchase requirements through a 5-step wizard, receive instant weighted matching against published consignments, download branded A4 offer PDFs when match fit is **≥ 75%**, and book a private advisory consultation.

## Architecture & Stack

- **Framework:** Next.js App Router + React 19 + TypeScript deployed on **Cloudflare Workers** via **vinext** & `@cloudflare/vite-plugin`
- **Styling:** Tailwind CSS v4 + custom navy & metallic gold design tokens (`src/app/globals.css`), Playfair Display + Montserrat + Inter
- **Database:** **Cloudflare D1** (SQLite at the edge, bound via `env.DB` in `cloudflare.config.ts`) with SQL migrations in `migrations/`
- **PDF Engine:** `pdf-lib` server-side A4 generator (`src/lib/pdf.ts`) with embedded brand logos (`src/lib/pdfLogos.ts`), clickable booking URLs, multi-page branded footers, and strict confidentiality rules
- **Auth & Validation:** HMAC-SHA256 signed HTTP-only admin session cookies (`bcryptjs` / timing-safe password check) + Zod validation & free-text sanitization
- **Testing:** Vitest (`npm test`)

## Brand Assets

Both logos are wired at:
- `public/logos/faber.png` — A-B-Sy FABER Consulting seal
- `public/logos/taskforce.png` — Gold Processing Taskforce seal

Compact 256×256 PNG embeddings for Workers-native PDF generation live in `src/lib/pdfLogos.ts`.

## Configuration & Secrets

Public configuration is declared in `cloudflare.config.ts`. Set the following secrets in Cloudflare Workers (never commit secret values):

- `ADMIN_PASSWORD` — Admin password (plaintext or bcrypt hash starting with `$2a$`/`$2b$`)
- `SESSION_SECRET` — Long random string used to sign admin session cookies
- `NEXT_PUBLIC_BOOKING_URL` — Consultation booking URL (`https://calendar.app.google/RqKCxg4WwThiYmhk7`)
- `RESEND_API_KEY` — Resend API key used to send unmatched-lead and tailored-offer email notices
- `NOTIFICATION_EMAIL_TO` — Recipient for unmatched-lead notices (`gold@absyfaberconsulting.de`)
- `NOTIFICATION_EMAIL_FROM` — Verified Resend sender address (default `Gold Offer Generator <notifications@absyfaberconsulting.de>`)

## Development & Deployment

```bash
npm install
npm test                  # Run Vitest unit tests
npm run dev:vinext        # Local development on Cloudflare workerd
npm run build:vinext      # Build Cloudflare Workers production bundle
npm run deploy:vinext     # Deploy to Cloudflare Workers via cf
```

Database migrations (`migrations/0001_init.sql`, `migrations/0002_seed.sql`) can be applied to D1 via Cloudflare D1 CLI or Cloudflare dashboard.

## Matching Model (100 Points + Quantity Tiebreaker)

- **Origin Country:** 25 pts (exact match)
- **Purchase Destination:** 25 pts (exact match)
- **Preferred Incoterm:** 30 pts (exact match; partial credit for closest compatible incoterm on multi-incoterm offers)
- **Procedure Detail:** 20 pts (FCA accepted refinery, CIF exact procedure, or FOB/EXW payment-terms compatibility)
- **Quantity Fit Tiebreaker:** +3 bonus when buyer quantity falls inside `[quantityMinKg, quantityMaxKg]` (capped at 100)
- **Qualification Threshold:** `>= 75%` unlocks instant branded PDF download + top 1–3 alternative matches; `< 75%` records unmatched demand and prompts consultation booking.
