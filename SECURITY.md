# Security and privacy

Parwaaz reads CNIC cards, bank statements, tax returns, and refusal letters. Those files are the product, so the controls below are part of the product.

## Secrets

`GEMINI_API_KEY` and `DATABASE_URL` are server environment variables. They are not written into client components, `/api/health`, or error text. `lib/security.ts` redacts keys, database URLs, and CNIC-shaped numbers before a log line. `.env*` is gitignored except `.env.example`, which has empty values.

## Uploads

Every API body is checked with Zod. A file is accepted only when its magic bytes are PDF, JPEG, PNG, or WebP, it is under 4 MB, and the request has at most six files. Anything else is rejected with a plain reason. The bytes are hashed in memory and then discarded. The database stores the derived reading, not the file.

## Identifiers and retention

CNIC values are stored and shown as `3520*-*******-1`. Account, passport, and NTN fields keep only a short tail. Readings older than 7 days are deleted on the next database use. The owner can delete a reading immediately. Delete requires the owner cookie. A wrong owner gets the same "not available" response as a missing id.

## Who can open a reading

The id is `pw_` plus 32 random bytes (256 bits). Private readings also require the `parwaaz_owner` cookie: `HttpOnly`, `SameSite=Lax`, and `Secure` on production. History is filtered by that cookie. Practice readings (Fatima and Hassan) are fictional and can be opened from the link.

## The model

Document text is wrapped as untrusted data and is not placed in the system prompt. The reader asks for a JSON schema. If that is refused, it may call only `submit_extracted_file`. The risk agent may call only the four checks, and the server runs the check itself. Unknown tool names do nothing. The rules agent may not send document text to search. Cited links are kept only for `https` hosts on `gov.uk`, `europa.eu`, or `france-visas.gouv.fr`.

## Abuse and headers

Audit posts are limited to 8 per 10 minutes per network, and voice posts to 30. Each model call aborts after 22 seconds. The route limit is 60 seconds. Middleware sets a nonce CSP without `unsafe-eval`, HSTS, `nosniff`, a strict referrer policy, `Permissions-Policy`, and `frame-ancestors 'none'`.

## Database

Queries go through Drizzle or the Postgres tagged-template client. Migration takes `pg_advisory_lock` so two cold starts do not apply the same migration together.
