# Parwaaz AI

Parwaaz (پرواز) is a mobile-first visa-file audit for Pakistani applicants. A Gemini agent reads the packet. Deterministic TypeScript tools do the arithmetic a caseworker actually checks: whether a lump sum was parked, whether the name and CNIC match across documents, whether the seasoned balance covers the subsistence rule, and which paragraph an old refusal still requires you to answer.

The result is a file-health score, the red flags, a fix for each one, an English cover letter that does not hide a shortfall, and a plain-Urdu briefing you can play aloud. It is built for the applicant and for the parent who will hear the explanation.

This is a DevFest Buildathon 2026 entry for the theme Agents of Change. It is not legal advice and it does not decide a visa.

## The problem

A UK Student, UK Visitor, or Schengen file from Pakistan is a pile of paper: six months of bank statements, a CNIC, an employer NOC, a tax return, sometimes a previous refusal. Refusals often come from things a careful reading would have caught.

- A large cash credit that has not sat in the account for 28 days.
- An NOC that spells the name, or one digit of the CNIC, differently from the identity card.
- A closing balance that looks large but was not the lowest balance in the 28-day window, and still does not cover living costs plus unpaid tuition.
- A previous refusal that the new application never mentions.

Families often find this out after the fee is paid. The person who understands the letter is not always the person who has to explain it at home.

## The solution

Parwaaz rebuilds that pre-check around an agent.

1. You upload PDFs or photos, or you open a fictional sample packet.
2. Gemini reads the pages and calls tools. The default model is `gemini-3.5-flash`.
3. The tools are ordinary TypeScript. The model cannot change their sums.
4. You get a score, the fixes, a draft letter, and Urdu audio.

Two fictional packets ship with the app so a judge can run the whole path with no personal documents and, if needed, with no API key.

| Sample | What it shows |
| --- | --- |
| Fatima Noor, UK Student visa, University of Bristol | A late cash deposit, a 28-day shortfall, an NOC name and CNIC that do not match, and a visitor refusal under V 4.2. Score 22. |
| Hassan Raza, France, 12 days | A steady salary, matching names, funds above the France reference amount, and missing travel insurance. Score 96. |

Figures follow published rules and are labelled as such. UK Student maintenance is the amount for applications from 30 November 2026: £1,570 per month in London and £1,203 outside London, up to 9 months, plus outstanding fees, held for 28 consecutive days, with the statement ending within 31 days of the application ([gov.uk](https://www.gov.uk/student-visa/money)). The France check uses the published reference amounts: €65 per day with a hotel booking, €32.50 with an attestation d'accueil, €120 with no accommodation proof. Exchange rates in the samples are illustrative. Confirm the rule and the rate on the day you apply.

## Agent architecture

```mermaid
flowchart TD
  upload["Upload PDF, photo, or sample packet"] --> read["Gemini reads the pages"]
  read --> extract["Tool: submit_extracted_file"]
  extract --> park["Tool: detect_money_parking"]
  extract --> names["Tool: check_cross_document_consistency"]
  extract --> funds["Tool: check_funds_against_subsistence"]
  extract --> refusal["Tool: map_refusal_clauses"]
  park --> report["Tool: submit_report"]
  names --> report
  funds --> report
  refusal --> report
  report --> score["Score, flags, fixes, English letter"]
  score --> tts["Cloud Text-to-Speech, Urdu"]
  score --> db[("Postgres, or SQLite in dev")]
```

The agent loop is forced tool-calling. Until the file is extracted, the only allowed call is `submit_extracted_file`. Then the four checks. Then `submit_report`. If the model skips a check, the runtime runs that same function and the trace says so. Score and findings always come from the tools. The model's prose is kept only when it does not contradict a critical finding.

On the results page, **Agent trace** lists every call: the tool name, whether Gemini or the TypeScript runtime invoked it, the duration, and the JSON result.

### The tools

| Tool | What it decides |
| --- | --- |
| `detect_money_parking` | Lowest balance across the 28-day window, not the closing balance. A large credit inside that window, especially cash, is a critical flag. Salary-sized credits are not. |
| `check_cross_document_consistency` | Names are normalised and compared with Levenshtein distance. CNIC and passport numbers must match exactly. A one-digit CNIC slip still fails, and the distance is shown so the slip is visible. |
| `check_funds_against_subsistence` | Converts the seasoned PKR balance at the file's stated rate and compares it with the UK Student total or the France daily reference. A statement older than 31 days is flagged. Schengen files without insurance are flagged. |
| `map_refusal_clauses` | Maps the refusal text onto known paragraphs: V 4.2, deception, Appendix Finance, Appendix Student, and Schengen "means of subsistence". No letter in the file is reported as information, not as a clean history. |

Deductions are fixed: critical 22, major 10, minor 4. Information findings do not change the score.

## How Google Cloud is used

Google Cloud is the model and the voice. Both are optional at runtime so the demo still runs, and both are the path you turn on for judging.

| Service | Env | Role |
| --- | --- | --- |
| Vertex AI express mode | `GOOGLE_GENAI_USE_VERTEXAI=true` and `GEMINI_API_KEY` | Same agent, via `@google/genai` with `{ vertexai: true, apiKey }` against `https://aiplatform.googleapis.com/v1/publishers/google/models/{model}:generateContent` and header `x-goog-api-key`. An express-mode key does not work on `generativelanguage.googleapis.com`. `gemini-2.5-flash` returns 404 on that Vertex endpoint; `gemini-3.5-flash` returns 200. |
| Gemini API | `GEMINI_API_KEY` with the flag unset | AI Studio / `generativelanguage.googleapis.com`. |
| Vertex AI project | `GOOGLE_CLOUD_PROJECT` and `GOOGLE_CLOUD_LOCATION` | Same agent, using Application Default Credentials when no API key is set. |
| Model | `GEMINI_MODEL` | Default `gemini-3.5-flash`. Tool calling and inline PDF or image parts use this model. |
| Cloud Text-to-Speech | `GOOGLE_TTS_API_KEY` (preferred), or a service account, or `GEMINI_API_KEY` | Urdu `ur-IN-Wavenet-A` and English `en-IN-Wavenet-A`. The key is the `x-goog-api-key` header, never the URL. A refused call uses the browser voice. |
| Cloud Run | `Dockerfile` | Container build. Listens on `0.0.0.0:$PORT` (8080). |

If Cloud TTS is not configured, or the API key is not allowed to call it, the play button uses the browser `speechSynthesis` API with `ur-PK`. The Urdu text stays on screen either way. If Gemini is not configured, **Try Fatima's file** and **Try Hassan's file** still run the four tools on the bundled extraction and label the result as a demo.

## For judges

| Criterion | Where it shows up |
| --- | --- |
| Idea and uniqueness | The kitchen-table visa file is the job. An agent reads the pages. Fixed checks do the sums the agent must not change. |
| End-to-end | Upload a PDF or photo, or open Fatima or Hassan. You get a score, fixes, an English letter, Urdu you can play, a PDF report, and a saved reading. |
| UI/UX | The home page tells that story in order: the problem, the agents, then one action. See `docs/HCI.md`. |
| Shippability | `main` deploys on Vercel. `DATABASE_URL` is pooled Postgres. The table is migrated on first use under a Postgres advisory lock. |
| Use of agents | Planner, document reader (structured schema, then an allowlisted tool call if the schema is refused), risk agent (function calls into the four checks), rules agent (Google Search grounding, or the dated rules in `lib/requirements.ts` if the key refuses search), advisor (letter and Urdu). |
| Local solution | CNIC, NOC, PKR, Urdu for the parent, UK Student and France amounts Pakistani applicants actually file against. |
| Accessibility and inclusion | Urdu in Noto Nastaliq and RTL, large text, high contrast, keyboard, plain language, and spoken Urdu. Cloud TTS is tried and, if this key is refused, the browser voice plays and the text stays on screen. |

### Google Cloud usage

Credits on the Google Cloud project **Devfest buildathon** pay for Vertex AI Gemini 3.5 Flash in express mode (`GOOGLE_GENAI_USE_VERTEXAI=true`, `https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-3.5-flash:generateContent`, header `x-goog-api-key`). That call is multimodal (PDF and photos), uses function calling, and tries Google Search grounding for the rules agent. Token counts and latency for each agent are stored without the documents and shown on `/usage` and in **Behind the scenes**. Cloud Text-to-Speech was checked with this key and refuses it, so voice falls back to the browser. The key is not in the client bundle, `/api/health`, or git.

## Security and privacy

Uploads are identity documents. The server reads them in memory and does not store the file. CNIC and account numbers are masked before a reading is saved. Readings last 7 days, and the owner can delete one sooner. An audit id is 256 bits of randomness. A private reading also needs the `parwaaz_owner` cookie (`HttpOnly`, `SameSite=Lax`, `Secure` in production). History lists only that browser's readings. Practice files stay open because the people are fictional. Document text is untrusted data, tools are allowlisted, and model citations are kept only when the host is an official government site. See `SECURITY.md`.

## Accessibility

- Atkinson Hyperlegible for Latin text, Noto Nastaliq Urdu for Urdu, IBM Plex Mono for the model log.
- Base type is 18px, with a larger-text toggle.
- English / اردو toggles the interface and `dir`. Findings and the briefing exist in both languages. The embassy letter stays in English.
- A high-contrast theme: black, white, and yellow.
- Visible focus, 48px targets, a skip link, and the score exposed as text as well as a ring.
- The Urdu briefing is written in short sentences for listening, and it is printed on the page for anyone who cannot hear it.
- Installable PWA: manifest, icons, and a service worker. Offline, a short bilingual page explains that the audit itself lives on the server.

## Stack

- Next.js 15 App Router, TypeScript, Tailwind CSS 4, shadcn/ui kept for primitives
- `@google/genai` tool calling
- `@google-cloud/text-to-speech`
- Drizzle ORM. `DATABASE_URL` uses Postgres (Neon or Supabase, pooled). The Drizzle migration in `drizzle/` is applied on first use. With no URL, dev uses SQLite via libSQL under `./data` or `/tmp`.
- Uploads are read into memory and capped at 4 MB each. They go to Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set. When `DATABASE_URL` is set and Blob is not, nothing is written to local disk. Local disk is only the dev fallback.
- The audit route runs on the Node.js runtime with `maxDuration` of 60 seconds.

## Run it locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://127.0.0.1:43123](http://127.0.0.1:43123). You do not need a key to click **Try Fatima's file**.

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
| `GOOGLE_CLOUD_TTS_CREDENTIALS` | For Cloud TTS | Service-account JSON on one line. Best on Vercel when you have one. |
| `GOOGLE_APPLICATION_CREDENTIALS` | Alternative | Path to that JSON file. |
| `TTS_USE_ADC` | On Cloud Run | Set to `1` so TTS uses the runtime service account. |
| `DATABASE_URL` | For durable deploys | Pooled Postgres URL. Empty locally means SQLite. |
| `BLOB_READ_WRITE_TOKEN` | No | Vercel Blob. Empty with `DATABASE_URL` means in-memory uploads. |
| `DATA_DIR` | No | Override the SQLite and upload directory in local dev. |

Never commit `.env.local` or a credentials file. `.env.example` is the only env file in git.

## Demo, without keys

1. Open the app.
2. Click **Try Fatima's file**. The trace shows `load_sample_file` and the four tools, invoked by the runtime.
3. Read the score, the cash-deposit flag, the name and CNIC flags, and the V 4.2 refusal.
4. Press **Play the Urdu briefing**. With no Cloud TTS key, the browser speaks, or the text remains on screen.
5. Open Hassan for a file that is almost ready.
6. Or download a sample packet and upload it. The PDFs are marked `PARWAAZ-SAMPLE-V1`, so the local parser can read them without Gemini. A real bank PDF needs the API key.

The status row on the home page shows which of Gemini, TTS, the database, and blob storage this server can reach.

## Deploy

### Vercel

1. Import the Git repository. Framework preset: Next.js. Build command: `npm run build`. The audit route is Node.js with a 60 second `maxDuration`.
2. For a Vertex express-mode key, set `GOOGLE_GENAI_USE_VERTEXAI` to `true` and `GEMINI_API_KEY` to that key. Leave `GEMINI_MODEL` unset, or set `gemini-3.5-flash`. Do not point this key at the Gemini API.
3. For an AI Studio key instead, set only `GEMINI_API_KEY`. For project-based Vertex on Cloud Run, set `GOOGLE_CLOUD_PROJECT` and leave the API key empty.
4. Add a Neon Postgres database and set `DATABASE_URL` to the **pooled** connection string. The `audits` table is migrated on the first request. With `DATABASE_URL` set, the app does not write SQLite or uploads to the local disk.
5. Optional: create a Blob store and set `BLOB_READ_WRITE_TOKEN`. Without it, upload bytes stay in memory for that request (4 MB each).
6. Urdu audio tries Cloud TTS when a service account is set. Otherwise it tries `GEMINI_API_KEY` against Text-to-Speech, and the browser voice plays if that key is refused.
7. Deploy. Request bodies are limited to about 4.5 MB, so the app caps each file at 4 MB.

Vercel environment for the express-mode key:

| Variable | Value |
| --- | --- |
| `GOOGLE_GENAI_USE_VERTEXAI` | `true` |
| `GEMINI_API_KEY` | the express-mode key |
| `GEMINI_MODEL` | `gemini-3.5-flash` (optional; this is the default) |
| `DATABASE_URL` | Neon pooled connection string |
| `BLOB_READ_WRITE_TOKEN` | optional |
| `GOOGLE_CLOUD_TTS_CREDENTIALS` | optional; the API key is tried when this is empty |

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
