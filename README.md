# Parwaaz AI

- **Live App:** https://parwaaz-ai.vercel.app
- **GitHub Repository:** https://github.com/codedbyasim/parwaaz-ai
- **Full Project Documentation:** [`docs/PROJECT_OVERVIEW.md`](docs/PROJECT_OVERVIEW.md)
- **Google Cloud Project:** `gdp-event-4gcyeu` (Devfest buildathon) — proof screenshot at [`demo-files/gcp-credits-proof.png`](demo-files/gcp-credits-proof.png)
- **Demo Video:** `[Add recorded demo video link before submitting]`

Parwaaz (پرواز) is a mobile-first global visa-file audit built for **every Pakistani going abroad** — across the UK (Student & Visitor), Schengen/Europe, Canada, the USA, Australia, the UAE & Gulf, and other international destinations. A Gemini agent reads the packet. Deterministic TypeScript tools do the arithmetic a caseworker actually checks: whether a lump sum was parked, whether the name, CNIC, and passport match across documents, whether the seasoned balance covers the destination's subsistence rule, and which paragraph an old refusal still requires you to answer.

The result is a file-health score, the red flags, a fix for each one, an English cover letter that does not hide a shortfall, and a plain-Urdu briefing you can play aloud via Google Cloud Text-to-Speech. It is built for the applicant and for the parent who will hear the explanation.

This is a DevFest Buildathon 2026 entry for the theme Agents of Change. It is not legal advice and it does not decide a visa.

## The problem

Whether a Pakistani family is preparing a file for the UK, Schengen/Europe, Canada, the USA, Australia, or the UAE & Gulf, the application is still a pile of paper on the kitchen table: six months of bank statements, a CNIC, an employer NOC, a tax return, sometimes a previous refusal. Refusals often come from things a careful reading would have caught.

- A large cash credit that has not sat in the account for 28 days.
- An NOC that spells the name, or one digit of the CNIC, differently from the identity card.
- A closing balance that looks large but was not the lowest balance in the 28-day window, and still does not cover living costs or unpaid tuition.
- A previous refusal that the new application never mentions.

Families often find this out after the fee is paid. The person who understands the letter is not always the person who has to explain it at home.

## The solution

Parwaaz rebuilds that pre-check around an agent across **8 destination routes** (`uk-student`, `uk-visitor`, `schengen`, `canada`, `usa`, `australia`, `uae-gulf`, `other`):

1. Pick your language (`اردو` / `English`) and destination on the wizard.
2. Upload up to 6 PDFs or photos (JPEG, PNG, or WebP, 4 MB total), or open a fictional sample packet.
3. Gemini reads the pages and calls tools. The default model is `gemini-3.5-flash`.
4. The tools are ordinary TypeScript. The model cannot change their sums.
5. You get a score, the fixes, an English cover letter, a downloadable PDF report, and spoken Urdu/English audio.

Three fictional sample stories demonstrate the full range:

| Sample | What it shows |
| --- | --- |
| Fatima Noor, UK Student visa, University of Bristol | Built-in demo (`Try Fatima's file`). A late cash deposit, a 28-day shortfall, an NOC name and CNIC that do not match, and a visitor refusal under V 4.2. Score **22**. |
| Hassan Raza, France/Schengen, 12 days | Built-in demo (`Try Hassan's file`). A steady salary, matching names, funds above the France reference amount, and missing travel insurance. Score **96**. |
| Rashid Mehmood Chaudhry, UK Visit | 6-document PDF + phone-photo CNIC upload packet in [`demo-files/`](demo-files/README.md) (`01-visit-plan-and-invitation.pdf`, `02-bank-statement-indus-crescent.pdf`, `03-cnic-photo-phone.jpg`, `04-employer-noc-leave-letter.pdf`, `05-income-tax-return-tax-year-2026.pdf`, `06-previous-uk-visa-refusal-letter.pdf`) for testing live multimodal extraction. |

Figures follow published benchmarks where available and clearly labelled planning estimates elsewhere. UK Student maintenance uses the amounts for applications from 30 November 2026: £1,570 per month in London and £1,203 outside London, up to 9 months, plus outstanding fees, held for 28 consecutive days, with the statement ending within 31 days of the application ([gov.uk](https://www.gov.uk/student-visa/money)). UK Visitor uses a £100/day planning estimate. France/Schengen uses the published reference amounts: €65 per day with a hotel booking, €32.50 with an attestation d'accueil, €120 with no accommodation proof, plus €30,000+ travel medical insurance. Canada uses the IRCC study benchmark (CA$22,895/year outside Quebec plus unpaid tuition) or CA$100/day for visits; Australia uses A$29,710/year for study or A$120/day for visits; USA uses a US$120/day planning estimate; UAE & Gulf uses AED 300/day; and Other Country uses US$100/day. Exchange rates in the samples are illustrative. Confirm the rule and the rate on the day you apply.

## Agent architecture

```mermaid
flowchart TD
  upload["Upload PDFs, photos, or sample packet"] --> plan["1. Planner: submit_plan or selected wizard route"]
  plan --> extract["2. Reader: structured schema / submit_extracted_file"]
  extract --> park["3. Risk: detect_money_parking"]
  extract --> names["3. Risk: check_cross_document_consistency"]
  extract --> funds["3. Risk: check_funds_against_subsistence"]
  extract --> refusal["3. Risk: map_refusal_clauses"]
  extract --> rules["4. Rules: rules_lookup (Google Search grounding / curated fallback)"]
  park --> advice["5. Advisor: submit_advice (summaries & cover letter)"]
  names --> advice
  funds --> advice
  refusal --> advice
  rules --> advice
  advice --> score["Score, flags, fixes, English letter, 3-page PDF report"]
  score --> tts["Cloud Text-to-Speech (ur-IN-Wavenet-A / en-IN-Wavenet-A)"]
  score --> db[("Postgres, or SQLite in dev")]
```

The agent pipeline runs five stages with strict allowlisting (`lib/agents.ts`, `lib/security.ts`):

1. **Planner (`submit_plan` / selected route):** When the user selects a destination in the wizard on a live upload, the runtime records `submit_plan` directly and jumps straight to document reading; otherwise (or on practice files), the planner agent calls `submit_plan`.
2. **Reader (`submit_extracted_file`):** Extracts the `VisaFile` JSON via `responseSchema` (reading text PDFs with `unpdf` when >= 80 characters and attaching scanned PDFs/photos inline). If the structured schema is refused or invalid, it falls back to forced tool calling on `submit_extracted_file`.
3. **Risk & Deterministic Checks:** The risk agent calls the four deterministic TypeScript tools (`detect_money_parking`, `check_cross_document_consistency`, `check_funds_against_subsistence`, `map_refusal_clauses`). If the model skips any check or the time budget is tight, the TypeScript runtime executes it directly and marks `TypeScript runtime` in the trace. Score and findings always come from these tools.
4. **Rules Lookup (`rules_lookup`):** Runs concurrently with the risk stage using Gemini Google Search grounding (`googleSearch`), keeping citations only for the 10 allowlisted official government domains over HTTPS (`lib/security.ts`), and falling back to the dated curated rules in `lib/requirements.ts` if search times out or returns no allowlisted link.
5. **Advisor (`submit_advice`):** Drafts the English summary, plain-Urdu briefing, and English cover letter. `lib/compose.ts` rejects any model prose that contradicts a critical/major finding or claims funds are sufficient when a shortfall exists, falling back to deterministic templates.

On the results page, **Technical details** displays the active voice status, grounding note and official links, per-call token and latency rows, and the full **Agent trace** (tool name, actor — Gemini vs. TypeScript runtime vs. Bundled sample — duration in ms, and result summary). Server-wide per-agent call counts and token totals (with no names or documents) are shown on `/usage`.

### The tools

| Tool | What it decides |
| --- | --- |
| `detect_money_parking` | Lowest balance across the 28-day window, not the closing balance. A large credit inside that window, especially cash, is a critical flag. Salary-sized credits are not. |
| `check_cross_document_consistency` | Names are normalised and compared with Levenshtein distance. CNIC and passport numbers must match exactly. A one-digit CNIC slip still fails, and the distance is shown so the slip is visible. |
| `check_funds_against_subsistence` | Converts the seasoned PKR balance at the file's stated rate and compares it against the selected route's benchmark or planning estimate (UK Student, UK Visitor, Schengen/France, Canada, USA, Australia, UAE & Gulf, Other). A statement older than 31 days is flagged. Schengen files without insurance are flagged. |
| `map_refusal_clauses` | Maps the refusal text onto known paragraphs: V 4.2, deception, Appendix Finance, Appendix Student, and Schengen "means of subsistence", and catches contradictions when a visit plan claims no prior refusal despite a refusal letter in the packet. No letter in the file is reported as information, not as a clean history. |

Deductions are fixed: critical 22, major 10, minor 4. Information findings do not change the score.

## How Google Cloud is used

Google Cloud powers both the multimodal agent and the spoken Urdu/English briefing. Both have graceful fallbacks so the built-in samples run even without keys.

| Service | Env | Role |
| --- | --- | --- |
| Vertex AI express mode | `GOOGLE_GENAI_USE_VERTEXAI=true` and `GEMINI_API_KEY` | Same agent, via `@google/genai` with `{ vertexai: true, apiKey }` against `https://aiplatform.googleapis.com/v1/publishers/google/models/{model}:generateContent` and header `x-goog-api-key`. An express-mode key does not work on `generativelanguage.googleapis.com`. `gemini-2.5-flash` returns 404 on that Vertex endpoint; `gemini-3.5-flash` returns 200. |
| Gemini API | `GEMINI_API_KEY` with the flag unset | AI Studio / `generativelanguage.googleapis.com`. |
| Vertex AI project | `GOOGLE_CLOUD_PROJECT` and `GOOGLE_CLOUD_LOCATION` | Same agent, using Application Default Credentials when no API key is set. |
| Model | `GEMINI_MODEL` | Default `gemini-3.5-flash`. Tool calling and inline PDF or image parts use this model. |
| Cloud Text-to-Speech | `GOOGLE_TTS_API_KEY` (preferred), or a service account, or `GEMINI_API_KEY` | **Live and working** for Urdu (`ur-IN-Wavenet-A`) and English (`en-IN-Wavenet-A`). `GOOGLE_TTS_API_KEY` is sent in the `x-goog-api-key` header, never in the URL. Automatically falls back to browser `speechSynthesis` when unconfigured or refused. |
| Cloud Run | `Dockerfile` | Container build. Listens on `0.0.0.0:$PORT` (8080). |

When Cloud Text-to-Speech is not configured or refuses a request, the **Listen** button automatically falls back to the browser `speechSynthesis` API. The Urdu text stays on screen either way. If Gemini is not configured, **Try Fatima's file** and **Try Hassan's file** still run the four deterministic tools on the bundled extraction and label the result as a demo.

## For judges

| Criterion | Where it shows up |
| --- | --- |
| Idea and uniqueness | The kitchen-table visa file is the job. An agent reads the pages. Fixed checks do the sums the agent must not change. |
| End-to-end | Choose language & country, upload PDFs/photos (such as Rashid's 6-document packet in `demo-files/`) or open Fatima or Hassan. You get a score, fixes, an English cover letter, live Cloud TTS Urdu audio, a PDF report, and a saved reading. |
| UI/UX | Language gate (`اردو` / `English`), Gemini-illustrated home screen with live status chips, 8-destination wizard, and CSP-safe `<progress>` score bar. See `docs/HCI.md`. |
| Shippability | `main` deploys on Vercel. `DATABASE_URL` is pooled Postgres. The table is migrated on first use under a Postgres advisory lock. |
| Use of agents | Planner, document reader (structured schema, then an allowlisted tool call if the schema is refused), risk agent (function calls into the four checks), rules agent (Google Search grounding, or the dated rules in `lib/requirements.ts` if the key refuses search), advisor (letter and Urdu). |
| Local solution | CNIC, NOC, PKR, Noto Nastaliq Urdu and spoken Urdu for parents, covering UK, Schengen/Europe, Canada, USA, Australia, UAE & Gulf, and other destinations Pakistani applicants apply to. |
| Accessibility and inclusion | Urdu in Noto Nastaliq and RTL, large text, high contrast, keyboard, plain language, and spoken Urdu via live Cloud Text-to-Speech (`ur-IN-Wavenet-A`) with browser `speechSynthesis` fallback and full on-screen text. |

### Google Cloud usage

Credits on the Google Cloud project **Devfest buildathon** pay for Vertex AI Gemini 3.5 Flash in express mode (`GOOGLE_GENAI_USE_VERTEXAI=true`, `https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-3.5-flash:generateContent`, header `x-goog-api-key`) and Google Cloud Text-to-Speech (`GOOGLE_TTS_API_KEY`, sent in the `x-goog-api-key` header). Gemini calls are multimodal (PDF and photos), use function calling, and try Google Search grounding for the rules agent. Cloud Text-to-Speech synthesizes `ur-IN-Wavenet-A` and `en-IN-Wavenet-A` audio live, with automatic browser `speechSynthesis` fallback if unconfigured or refused. Token counts and latency for each agent are stored without the documents and shown on `/usage` and in **Technical details**. Keys are never exposed in the client bundle, `/api/health`, or git.

## Security and privacy

Uploads are identity documents. The server reads them in memory and does not store the file. CNIC and account numbers are masked before a reading is saved. Readings last 7 days, and the owner can delete one sooner. An audit id is 256 bits of randomness. A private reading also needs the `parwaaz_owner` cookie (`HttpOnly`, `SameSite=Lax`, `Secure` in production). History lists only that browser's readings. Practice files stay open because the people are fictional. Document text is untrusted data, tools are allowlisted, and model citations are kept only when the host is an official government site (`gov.uk`, `europa.eu`, `france-visas.gouv.fr`, `canada.ca`, `homeaffairs.gov.au`, `state.gov`, `usembassy.gov`, `u.ae`, `gov.ae`, `auswaertiges-amt.de`). See `SECURITY.md`.

## Accessibility

- Atkinson Hyperlegible for Latin text, Noto Nastaliq Urdu for Urdu, IBM Plex Mono for the model log.
- Base type is 18px, with a larger-text toggle.
- English / اردو toggles the interface and `dir`. Findings and the briefing exist in both languages. The embassy letter stays in English.
- A high-contrast theme: black, white, and yellow.
- Visible focus, 48px targets, a skip link, and the score exposed both as text and as a CSP-safe native `<progress>` bar.
- The Urdu briefing is written in short sentences for listening, and it is printed on the page for anyone who cannot hear it.
- Installable PWA: manifest, icons, and a service worker. Offline, a short bilingual page explains that the audit itself lives on the server.

## Stack

- Next.js 15 App Router, TypeScript, Tailwind CSS 4, `lucide-react` icons, Gemini-generated illustrations (`/images/...`), shadcn/ui kept for primitives
- `@google/genai` tool calling
- Google Cloud Text-to-Speech REST API (`GOOGLE_TTS_API_KEY` via `x-goog-api-key`) and `@google-cloud/text-to-speech`
- Drizzle ORM. `DATABASE_URL` uses Postgres (Neon or Supabase, pooled). The Drizzle migration in `drizzle/` is applied on first use. With no URL, dev uses SQLite via libSQL under `./data` or `/tmp`.
- Uploads stay strictly in memory for the request (capped at 4 MB per file and 4 MB total across up to 6 PDF/JPEG/PNG/WebP files). `lib/storage.ts` computes each file's SHA-256 hash and byte size in memory (`storage: "memory"`) and discards the bytes — uploaded documents are never written to local disk or Vercel Blob.
- The audit route runs on the Node.js runtime with `maxDuration` of 60 seconds (55-second internal pipeline deadline).

## Run it locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://127.0.0.1:43123](http://127.0.0.1:43123). You do not need a key to click **Check the file**, pick a destination, and click **Try Fatima's file** or **Try Hassan's file**.

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

`npm run samples` rewrites the PDFs and text packets in `public/samples`. `npm run db:migrate` applies the Drizzle migration in `drizzle/` (Postgres when `DATABASE_URL` is set, otherwise the same table is created in SQLite). The server also migrates on first use.

## Environment

See `.env.example`.

| Variable | Required | Purpose |
| --- | --- | --- |
| `GOOGLE_GENAI_USE_VERTEXAI` | For an express-mode key | Set to `true` so Gemini calls use Vertex express mode. Leave unset for the Gemini API. |
| `GEMINI_API_KEY` | For live reading | Express-mode key, or a Gemini API key when the flag is unset. |
| `GOOGLE_CLOUD_PROJECT` | Alternative to the key | Vertex AI project. Used only when `GEMINI_API_KEY` is empty. |
| `GOOGLE_CLOUD_LOCATION` | No | Vertex region for the project path. Default `us-central1`. Not used by express mode. |
| `GEMINI_MODEL` | No | Default `gemini-3.5-flash`. |
| `GOOGLE_TTS_API_KEY` | Preferred for Cloud TTS | API key for Google Cloud Text-to-Speech (`ur-IN-Wavenet-A` and `en-IN-Wavenet-A`), sent in the `x-goog-api-key` header. |
| `GOOGLE_CLOUD_TTS_CREDENTIALS` | Alternative for Cloud TTS | Service-account JSON on one line. Best on Vercel when using a service account. |
| `GOOGLE_APPLICATION_CREDENTIALS` | Alternative | Path to that JSON file. |
| `TTS_USE_ADC` | On Cloud Run | Set to `1` so TTS uses the runtime service account. |
| `DATABASE_URL` | For durable deploys | Pooled Postgres URL. Empty locally means SQLite. |
| `DATA_DIR` | No | Override the SQLite directory in local dev (ignored when `DATABASE_URL` is set). |

Never commit `.env.local` or a credentials file. `.env.example` is the only env file in git.

## Demo, without keys

1. Open the app and pick `English` or `اردو` on the language gate.
2. Click **Check the file**, choose any of the 8 destinations, and proceed to **Papers**.
3. Click **Try Fatima's file**. The trace shows `load_sample_file` and the four tools, invoked by the runtime.
4. Read the score (22), the cash-deposit flag, the name and CNIC flags, and the V 4.2 refusal.
5. Press **Listen** (and **Stop audio** to stop). With `GOOGLE_TTS_API_KEY` (or Cloud TTS credentials) set, Google Cloud Text-to-Speech plays `ur-IN-Wavenet-A` / `en-IN-Wavenet-A`; when unconfigured or refused, the browser `speechSynthesis` voice plays automatically and the text remains on screen.
6. Go back and open Hassan for a France/Schengen file that scores 96 (missing travel insurance).
7. Or download the sample PDFs in `public/samples` (marked `PARWAAZ-SAMPLE-V1` for local parsing) or upload Rashid Mehmood Chaudhry's 6-document UK Visit packet in `demo-files/` with a live Gemini key.

The status chips on the home page show which of Gemini, Cloud Text-to-Speech, and Postgres/SQLite this server can reach.

## Deploy

### Vercel

1. Import the Git repository. Framework preset: Next.js. Build command: `npm run build`. The audit route is Node.js with a 60 second `maxDuration`.
2. For a Vertex express-mode key, set `GOOGLE_GENAI_USE_VERTEXAI` to `true` and `GEMINI_API_KEY` to that key. Leave `GEMINI_MODEL` unset, or set `gemini-3.5-flash`. Do not point this key at the Gemini API.
3. For an AI Studio key instead, set only `GEMINI_API_KEY`. For project-based Vertex on Cloud Run, set `GOOGLE_CLOUD_PROJECT` and leave the API key empty.
4. Add a Neon Postgres database and set `DATABASE_URL` to the **pooled** connection string. The `audits` table is migrated on the first request under `pg_advisory_xact_lock`. With `DATABASE_URL` set, the app does not write SQLite to local disk (uploads always stay strictly in memory for the request and are never stored on disk or Blob).
5. Set `GOOGLE_TTS_API_KEY` for live Cloud Text-to-Speech (`ur-IN-Wavenet-A` and `en-IN-Wavenet-A`, sent in the `x-goog-api-key` header). If unset, it checks service-account credentials or `GEMINI_API_KEY`, and automatically falls back to browser `speechSynthesis` if unconfigured or refused.
6. Deploy. Request bodies are limited to about 4.5 MB, so the app caps uploads at 4 MB per file and 4 MB total.

Vercel environment for the express-mode key:

| Variable | Value |
| --- | --- |
| `GOOGLE_GENAI_USE_VERTEXAI` | `true` |
| `GEMINI_API_KEY` | the express-mode key |
| `GEMINI_MODEL` | `gemini-3.5-flash` (optional; this is the default) |
| `GOOGLE_TTS_API_KEY` | Google Cloud Text-to-Speech API key (`x-goog-api-key` header) |
| `DATABASE_URL` | Neon pooled connection string |
| `GOOGLE_CLOUD_TTS_CREDENTIALS` | optional service-account JSON if not using `GOOGLE_TTS_API_KEY` |

`output: "standalone"` is set for Cloud Run. Vercel runs `next build` from the same config.

### Cloud Run

The service account needs permission to call Vertex AI (if you use `GOOGLE_CLOUD_PROJECT` instead of an API key) and Cloud Text-to-Speech.

```bash
gcloud run deploy parwaaz \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --port 8080 \
  --set-env-vars "GEMINI_API_KEY=YOUR_KEY,DATABASE_URL=YOUR_POOLED_URL,TTS_USE_ADC=1"
```

Cloud Build, from this repo:

```bash
gcloud builds submit --config cloudbuild.yaml
```

Set `GEMINI_API_KEY`, `DATABASE_URL`, and `TTS_USE_ADC=1` on the Cloud Run service after the first deploy (do not put secrets in `cloudbuild.yaml`). The service account needs Cloud Text-to-Speech, and Vertex AI User if you use `GOOGLE_CLOUD_PROJECT` instead of an API key.

Or build the image yourself:

```bash
docker build -t parwaaz .
docker run --rm -p 8080:8080 -e GEMINI_API_KEY -e DATABASE_URL -e TTS_USE_ADC=1 parwaaz
```

The container listens on `0.0.0.0:8080`. Without `DATABASE_URL`, SQLite is stored under `/tmp` and disappears when the instance stops. Use Postgres for anything you want to keep.

## What is intentionally out of scope

No accounts, no payments, no consultant inbox. One audit is one packet. The rules encoded here are a reading aid. A caseworker, and the guidance published on the day you apply, decide the application.
