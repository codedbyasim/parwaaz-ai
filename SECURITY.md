# Security and privacy

Parwaaz reads CNIC cards, bank statements, tax returns, and refusal letters. Those files are the product, so the controls below are part of the product.

## Secrets

`GEMINI_API_KEY`, `GOOGLE_TTS_API_KEY`, `GOOGLE_CLOUD_TTS_CREDENTIALS`, and `DATABASE_URL` are server environment variables. They are not written into client components, `/api/health`, or error text. `lib/security.ts` redacts keys, database URLs, and CNIC-shaped numbers before a log line (and `lib/tts.ts` masks TTS/Gemini keys before logging). `.env*` is gitignored except `.env.example`, which has empty values.

## Uploads

Every API body is checked with Zod. A file is accepted only when its magic bytes are PDF, JPEG, PNG, or WebP, it is under 4 MB per file and 4 MB total across at most six files. Anything else is rejected with a plain reason. `lib/storage.ts` hashes the bytes in memory (`SHA-256`) and discards them after the request — uploaded files are never written to disk or Vercel Blob. The database stores only the derived reading, not the file.

## Identifiers and retention

CNIC values are stored and shown as `3520*-*******-1`. Account, passport, and NTN fields keep only a short tail. Readings older than 7 days are deleted on the next database use. The owner can delete a single reading immediately (`DELETE /api/audits/[id]`) or clear all readings in their browser (`DELETE /api/audits`), which also expires the `parwaaz_owner` cookie. Delete requires the owner cookie. A wrong owner gets the same "not available" response as a missing id.

## Who can open a reading

The id is `pw_` plus 32 random bytes (256 bits). Private readings also require the `parwaaz_owner` cookie: `HttpOnly`, `SameSite=Lax`, and `Secure` on production. History is filtered by that cookie. Practice readings (Fatima and Hassan) are fictional and can be opened from the link.

## The model

Document text is wrapped as untrusted data and is not placed in the system prompt. The reader asks for a JSON schema (`readerSchema`). If that is refused, it may call only `submit_extracted_file`. All tool names are checked against `ALLOWED_TOOLS` (`submit_plan`, `submit_extracted_file`, `detect_money_parking`, `check_cross_document_consistency`, `check_funds_against_subsistence`, `map_refusal_clauses`, `submit_advice`). Unknown tool names do nothing, and the server always runs any check the model skips. The rules agent (`rules_lookup`) may not send document text to Google Search grounding. Cited links are kept only for `https` hosts on the 15 allowlisted official government domains: `gov.uk`, `europa.eu`, `france-visas.gouv.fr`, `canada.ca`, `homeaffairs.gov.au`, `state.gov`, `usembassy.gov`, `u.ae`, `gov.ae`, `auswaertiges-amt.de`, and Government of Pakistan portals (`beoe.gov.pk`, `dgip.gov.pk`, `mofa.gov.pk`, `nadra.gov.pk`, `fbr.gov.pk`).

## Abuse and headers

Rate limits are enforced per IP (SHA-256 keyed in `rate_buckets`) per 10-minute window: **40** demo checks, **20** live upload audits, and **60** Cloud TTS voice requests. Inside the 60-second audit route limit (`maxDuration = 60`), the overall live pipeline enforces a **55-second** deadline (`Date.now() + 55_000`), with a **28-second** primary reader budget (16-second fallback), 8-second planner and rules-lookup budgets, up to 6 seconds for the risk agent, and up to 15 seconds for the advisor (reserving an 18-second save margin). `middleware.ts` sets a nonce CSP without `unsafe-eval`, HSTS in production, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-Frame-Options: DENY`, and `frame-ancestors 'none'`.

## Database

Queries go through Drizzle or the Postgres tagged-template client. Migration runs inside a transaction and takes `pg_advisory_xact_lock` so two cold starts do not apply the same migration concurrently.

## Pakistan legal & regulatory alignment

- **PECA 2016 (Prevention of Electronic Crimes Act, §3, §4, §16):** No unauthorized access or retention of identity documents. Uploads are processed strictly in RAM and discarded; CNIC/passport/IBAN/NTN values are masked; Step 3 displays an explicit authorization notice before upload.
- **NADRA Ordinance 2000 & Anti-Forgery (PPC §463–471):** Raw CNIC scans are never stored, and draft guidance explicitly instructs applicants to have mismatched documents reissued by the issuer rather than altering any digit by hand.
- **Emigration Ordinance 1979 (BEOE / OEP Rules):** Parwaaz AI is strictly a free pre-submission reading aid — not a licensed Overseas Employment Promoter (OEP), travel agency, or visa agent. UI footers, Help FAQ, and exported PDFs direct work-visa applicants to verify employers and OEPs at `beoe.gov.pk`.
- **Pakistan Personal Data Protection Bill (MOITT Framework):** Enforces data minimization, purpose limitation, explicit cross-border AI processing disclosure (Google Cloud AI), 7-day automatic purge, and one-click right to erasure (`Delete this reading` and `Clear all readings`).
- **Legal Practitioners & Bar Councils Act, 1973:** Does not practice law or offer legal advice; disclaimers appear across the web UI, spoken briefings, cover letters, and PDF reports.
