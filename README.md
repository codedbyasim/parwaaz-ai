<div align="center">

<img src="public/images/parwaaz-emblem.webp" alt="Parwaaz AI Emblem" width="84" height="84" />

# Parwaaz AI (پرواز)

### Global Visa-File Pre-Audit Desk for Every Pakistani Going Abroad

[![Live App](https://img.shields.io/badge/Live_App-parwaaz--ai.vercel.app-0B5C42?style=for-the-badge&logo=vercel&logoColor=white)](https://parwaaz-ai.vercel.app)
[![DevFest 2026](https://img.shields.io/badge/DevFest_Pakistan_2026-Agents_of_Change-C58B1B?style=for-the-badge)](https://github.com/codedbyasim/parwaaz-ai)
[![Vertex AI](https://img.shields.io/badge/Google_Cloud-Gemini_3.5_Flash-4285F4?style=for-the-badge&logo=googlecloud&logoColor=white)](https://cloud.google.com/vertex-ai)
[![Tests](https://img.shields.io/badge/Tests-30%2F30_Passing-0B5C42?style=for-the-badge)](#run-it-locally)

[**Live App**](https://parwaaz-ai.vercel.app) · [**Full Project Documentation**](docs/PROJECT_OVERVIEW.md) · [**Security & Pakistan Law Alignment**](SECURITY.md) · [**Accessibility & HCI Spec**](docs/HCI.md) · [**GCP Credits Proof**](demo-files/gcp-credits-proof.png)

</div>

---

- **Live App:** https://parwaaz-ai.vercel.app
- **GitHub Repository:** https://github.com/codedbyasim/parwaaz-ai
- **Full Shareable Documentation:** [`docs/PROJECT_OVERVIEW.md`](docs/PROJECT_OVERVIEW.md)
- **Google Cloud Project:** `gdp-event-4gcyeu` (Devfest buildathon) — proof at [`demo-files/gcp-credits-proof.png`](demo-files/gcp-credits-proof.png)
- **Demo Video:** `[Add recorded demo video link before submitting]`

**Parwaaz (پرواز)** is a mobile-first, bilingual (**Urdu RTL & English LTR**) global visa-file pre-audit built for **every Pakistani going abroad** — across the **UK (Student & Visitor), Schengen/Europe, Canada, the USA, Australia, the UAE & Gulf, and other international destinations**.

A **Google Gemini (`gemini-3.5-flash`)** agent reads PDFs and smartphone photos multimodally. **Deterministic TypeScript forensic tools** run the exact arithmetic a caseworker checks — catching unseasoned cash deposits ("money parking"), 28-day minimum-balance shortfalls, CNIC/passport/name slips, stale statements, missing Schengen travel insurance, and unaddressed previous refusals — **without allowing the LLM to alter a single number**.

The output is a **0–100 File-Health Score**, severity-ranked **Red Flags** with concrete fixes, an interactive **Action Checklist**, an honest **English Cover Letter**, a **3-page branded Consular PDF Report**, privacy-safe **WhatsApp sharing**, and **spoken English & Urdu audio briefings** via **Google Cloud Text-to-Speech** so both the applicant and their parents at home understand the file before paying non-refundable embassy fees.

> **Disclaimer:** This is a DevFest Pakistan 2026 Buildathon entry (*Theme: Agents of Change*). It is a pre-submission reading aid — **not legal advice**, not a visa agent, and **not a licensed Overseas Employment Promoter (OEP)** under Pakistan's Emigration Ordinance 1979. Embassies decide visas; verify work visas and promoters at [`beoe.gov.pk`](https://beoe.gov.pk).

---

## System Architecture

<p align="center">
  <img src="docs/assets/parwaaz-architecture.png" alt="Parwaaz AI — Hybrid Multi-Agent & Deterministic Architecture" width="100%" />
</p>

### 5-Stage Hybrid Agent Pipeline (`lib/agents.ts`)

| Stage | Component | What It Does |
| --- | --- | --- |
| **1. Planner** | `submit_plan` / Selected Wizard Route | Locks in the destination route and check plan. Skips redundant LLM planning when the user picks a destination in Step 1 to cut latency. |
| **2. Reader** | `submit_extracted_file` (`gemini-3.5-flash`) | Extracts structured `VisaFile` JSON via `responseSchema` (with forced tool-call fallback & automatic `429` retry to `gemini-3-flash-preview`). Reads digital PDFs via `unpdf` (>= 80 chars) and scanned PDFs/phone photos via multimodal vision. |
| **3. Risk & Forensics** | 4 Deterministic TypeScript Tools | `detect_money_parking`, `check_cross_document_consistency`, `check_funds_against_subsistence`, `map_refusal_clauses`. Score and math always come from pure TypeScript — never model guesses. |
| **4. Rules Grounding** | `rules_lookup` (Parallel) | Runs concurrently via Gemini **Google Search Grounding**, strictly filtering citations to **15 allowlisted official HTTPS government domains** (`.gov.uk`, `.europa.eu`, `.canada.ca`, `.gov.au`, `.state.gov`, `.u.ae`, plus Pakistan's `beoe.gov.pk`, `dgip.gov.pk`, `mofa.gov.pk`, `nadra.gov.pk`, `fbr.gov.pk`), falling back to dated curated rules in `lib/requirements.ts`. |
| **5. Advisor** | `submit_advice` + Anti-Contradiction Guard | Drafts the English summary, plain-Urdu briefing, and honest English cover letter. `lib/compose.ts` rejects any model prose that contradicts a critical/major finding or hides a shortfall. |

<details>
<summary><strong>View Mermaid Flow Diagram</strong></summary>

```mermaid
flowchart TD
  upload["Upload PDFs, auto-compressed phone photos, or sample packet"] --> plan["1. Planner: submit_plan or selected wizard route"]
  plan --> extract["2. Reader: structured schema / submit_extracted_file"]
  extract --> park["3. Risk: detect_money_parking"]
  extract --> names["3. Risk: check_cross_document_consistency"]
  extract --> funds["3. Risk: check_funds_against_subsistence"]
  extract --> refusal["3. Risk: map_refusal_clauses"]
  extract --> rules["4. Rules: rules_lookup (Google Search grounding / curated fallback)"]
  park --> advice["5. Advisor: submit_advice (summaries & honest cover letter)"]
  names --> advice
  funds --> advice
  refusal --> advice
  rules --> advice
  advice --> score["Score, flags, checklist, English letter, 3-page PDF report"]
  score --> tts["Google Cloud Text-to-Speech (ur-IN-Wavenet-A / en-IN-Wavenet-A)"]
  score --> db[("Neon Postgres (Masked PII, 7-day TTL) or SQLite in dev")]
```

</details>

---

## Product Screenshots

### Bilingual Language Gate & Home (English LTR + Urdu Nastaliq RTL)

| Language Gate (First Visit) | Home Screen — English (LTR) |
| :---: | :---: |
| <img src="docs/screenshots/01-language-gate.webp" alt="Language Gate" width="100%" /> | <img src="docs/screenshots/02-home-english.webp" alt="Home Page English" width="100%" /> |

| Home Screen — Urdu Nastaliq (RTL) | Mobile Responsive (390px) & High-Contrast Accessibility |
| :---: | :---: |
| <img src="docs/screenshots/03-home-urdu-rtl.webp" alt="Home Page Urdu RTL" width="100%" /> | <img src="docs/screenshots/12-high-contrast-mode.webp" alt="High Contrast Accessibility Mode" width="100%" /> |

### 8 Global Destinations & Privacy-First Upload Flow

| Step 1 — 8 Global Destinations | Step 2 — Upload, Photo Guide, Privacy Consent & Demo Packets |
| :---: | :---: |
| <img src="docs/screenshots/04-step-country-8-destinations.webp" alt="8 Global Destinations" width="100%" /> | <img src="docs/screenshots/05-step-papers-upload.webp" alt="Papers Upload and Photo Guide" width="100%" /> |

### Forensic Audit Results (English, Urdu RTL & Ready-to-Review)

| Fatima Noor — UK Student (`22/100 · Not ready to file`, English) | Fatima Noor — Full Urdu Nastaliq RTL Verdict & Family Briefing |
| :---: | :---: |
| <img src="docs/screenshots/06-audit-fatima-english.webp" alt="Fatima Audit Result English" width="100%" /> | <img src="docs/screenshots/07-audit-fatima-urdu.webp" alt="Fatima Audit Result Urdu RTL" width="100%" /> |

| Hassan Raza — France / Schengen (`96/100 · Ready to review`) | Mobile Home View (390px) |
| :---: | :---: |
| <img src="docs/screenshots/08-audit-hassan-ready.webp" alt="Hassan Audit Result Ready" width="100%" /> | <img src="docs/screenshots/11-mobile-390px-home.webp" alt="Mobile Responsive 390px Home" width="55%" /> |

### Private Browser History (with Clear All) & Vertex AI Usage Telemetry

| Past Readings (`/history`) with One-Click Clear All | Google Cloud Vertex AI Token Usage (`/usage`) |
| :---: | :---: |
| <img src="docs/screenshots/09-history-clear-all.webp" alt="History and Clear All Readings" width="100%" /> | <img src="docs/screenshots/10-usage-dashboard.webp" alt="Vertex AI Usage Dashboard" width="100%" /> |

---

## The Problem & Solution

Whether a Pakistani family is preparing a file for the UK, Schengen/Europe, Canada, the USA, Australia, or the UAE & Gulf, the application is still a pile of paper on the kitchen table: six months of bank statements, a CNIC, an employer NOC, an FBR tax return, and sometimes an old refusal letter. Avoidable refusals often stem from mechanical slips:

- **Late lump-sum cash credits ("Money Parking")** that have not sat untouched for 28 consecutive days.
- **Closing balance vs. lowest 28-day balance** confusion (and unpaid tuition omitted).
- **Silent name or 1-digit CNIC/passport mismatches** between an employer NOC and the identity card.
- **Stale statements** (> 31 days old), **missing €30,000+ Schengen insurance**, or **unaddressed prior refusals** (e.g., UK Appendix V 4.2).

### Deterministic Forensic Tools (`lib/tools.ts`)

| Tool | What It Decides (Pure TypeScript) |
| --- | --- |
| `detect_money_parking` | Reconstructs chronological daily balances (including newest-first statements), finds the true **lowest balance across the 28-day window**, and flags large late credits (especially cash) while allowing normal salary credits. |
| `check_cross_document_consistency` | Normalizes names across all documents using **Levenshtein edit distance** and enforces exact CNIC & passport matching (even a single-digit slip fails and displays the distance). |
| `check_funds_against_subsistence` | Converts seasoned PKR into the route's currency (`GBP`, `EUR`, `CAD`, `USD`, `AUD`, `AED`), compares against official maintenance/daily benchmarks + unpaid tuition, flags statements > 31 days old, and verifies Schengen medical insurance. |
| `map_refusal_clauses` | Maps prior refusal paragraphs (`V 4.2`, deception, `Appendix Finance`, `Appendix Student`, Schengen means of subsistence) and catches contradictions if a new visit plan claims "no prior refusals". |

**Scoring Formula (`lib/domain.ts`):** Starts at `100` → `-22` per critical, `-10` per major, `-4` per minor, `0` per info (`0–39` Not ready to file, `40–69` Needs work, `70–84` Nearly ready, `85–100` Ready to review).

### 8 Supported Destinations & 6 Currencies

| Route | Currency | Benchmark / Planning Estimate |
| --- | --- | --- |
| `uk-student` | `GBP` (`£`) | £1,570/mo (London) or £1,203/mo (outside London), up to 9 months + unpaid tuition (28 consecutive days; statement <= 31 days old, rules from 30 Nov 2026) |
| `uk-visitor` | `GBP` (`£`) | £100/day planning estimate + 28-day seasoning & V 4.2 refusal checks |
| `schengen` | `EUR` (`€`) | France published benchmark: €65/day (hotel), €32.50/day (*attestation d'accueil*), €120/day (no proof) + €30,000+ travel medical insurance |
| `canada` | `CAD` (`CA$`) | IRCC study benchmark CA$22,895/year outside Quebec + unpaid tuition (Study) or CA$100/day (Visit) |
| `australia` | `AUD` (`A$`) | A$29,710/year + unpaid tuition (Study) or A$120/day (Visit) |
| `usa` | `USD` (`US$`) | US$120/day planning estimate + bank seasoning & consistency checks |
| `uae-gulf` | `AED` (`AED `) | AED 300/day planning estimate + identity & liquid funds check |
| `other` | `USD` (`US$`) | US$100/day planning estimate + universal money-parking, CNIC/passport & refusal checks |

---

## Three Fictional Sample & Demo Packets

| Sample | What It Demonstrates | Score |
| --- | --- | :---: |
| **Fatima Noor** *(Built-in: Try Fatima's file)* | UK Student visa (University of Bristol). Late PKR 3.2M cash deposit, 28-day maintenance shortfall, NOC name & CNIC mismatch, and prior V 4.2 visitor refusal. | **22** |
| **Hassan Raza** *(Built-in: Try Hassan's file)* | France/Schengen 12-day visit (Lyon). Steady salary trail, matching identity, funds above reference amount, missing travel medical insurance. | **96** |
| **Rashid Mehmood Chaudhry** *(6 files in [`demo-files/`](demo-files/README.md))* | UK Visit live multimodal packet (5 PDFs + 1 phone-photo JPEG CNIC). Late PKR 2.8M cash deposit, NOC spelling mismatch, contradicted V 4.2 refusal letter. | **~14** |

---

## How Google Cloud Is Used

| Service | Env | Role |
| --- | --- | --- |
| **Vertex AI Express Mode** | `GOOGLE_GENAI_USE_VERTEXAI=true` + `GEMINI_API_KEY` | Multimodal PDF/photo reading, function calling, and Google Search Grounding via `@google/genai` (`gemini-3.5-flash` with automatic `429` fallback to `gemini-3-flash-preview`). |
| **Gemini API / ADC Vertex** | `GEMINI_API_KEY` (flag unset) or `GOOGLE_CLOUD_PROJECT` | Alternative AI Studio or Cloud Run ADC paths. |
| **Cloud Text-to-Speech** | `GOOGLE_TTS_API_KEY` (`x-goog-api-key` header) | Live WaveNet audio in Urdu (`ur-IN-Wavenet-A`) and English (`en-IN-Wavenet-A`) with parallel 420-char chunking + automatic browser `speechSynthesis` fallback. |
| **Cloud Run** | `Dockerfile` & `cloudbuild.yaml` | Standalone container build listening on `0.0.0.0:8080`. |

---

## Security, Privacy & Pakistan Legal Alignment

- **Zero Accounts & Memory-Only Uploads:** No signups, no passwords. Uploaded PDFs and photos are processed strictly in RAM (`lib/storage.ts`, `storage: "memory"`) and discarded immediately — **never stored on local disk, Postgres, or cloud object storage**.
- **Auto Client-Side Photo Compression:** Phone camera photos (5–12 MB) are automatically compressed in the browser to sharp `1600px` JPEGs (~200–350 KB) before upload so 6 phone photos fit cleanly under the 4 MB request cap.
- **PII Masking & Private Ownership:** CNIC (`3520*-*******-1`), passport, IBAN, NTN, and account numbers are masked before saving derived summaries. Private audits require a 256-bit random ID + `HttpOnly; SameSite=Lax; Secure` `parwaaz_owner` cookie.
- **Right to Erasure:** Automatic 7-day FK-safe purge, instant single-audit delete (`DELETE /api/audits/[id]`), and one-click **Clear all readings** (`DELETE /api/audits`, also expiring the owner cookie).
- **Strict Nonce CSP & Domain Allowlist:** Zero inline `style={{}}` attributes, magic-byte upload sniffing, prompt-injection fencing, and strict HTTPS allowlist of **15 official government domains** (including Pakistan's `beoe.gov.pk`, `dgip.gov.pk`, `mofa.gov.pk`, `nadra.gov.pk`, `fbr.gov.pk`).
- **Pakistan Regulatory Alignment:** Built in alignment with **PECA 2016** (§16 identity-info safeguards + upload authorization notice), **NADRA Ordinance 2000** & anti-forgery principles (PPC §463–471), **Emigration Ordinance 1979** (explicit non-OEP disclaimer directing work applicants to `beoe.gov.pk`), **Pakistan Personal Data Protection Bill (MOITT)**, and the **Legal Practitioners & Bar Councils Act, 1973**. See [`SECURITY.md`](SECURITY.md).

---

## Accessibility & Performance

- **Typography & Languages:** Atkinson Hyperlegible (LTR), Noto Nastaliq Urdu (RTL), IBM Plex Mono (traces); 18px base type, `A+` Larger Text, High-Contrast theme (black/white/yellow), 48px touch targets, keyboard shortcuts, and spoken + printed audio parity. See [`docs/HCI.md`](docs/HCI.md).
- **Performance Optimized:** 98% smaller WebP illustrations (`3.72 MB -> 68 KB`), fast Home SSR without cold-DB blocking, non-blocking background Postgres purge, 0 ms instant client language switching, and precached PWA offline page (`/offline.html`).

---

## Run It Locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://127.0.0.1:43123](http://127.0.0.1:43123). Even with no API keys set, **Try Fatima's file**, **Try Hassan's file**, PDF exports, and browser voice fallback work immediately.

```bash
npm test          # 30/30 unit & integration tests
npm run typecheck # TypeScript strict check
npm run lint      # ESLint
npm run build     # Production Next.js build
```

### Environment Variables (`.env.example`)

| Variable | Purpose |
| --- | --- |
| `GOOGLE_GENAI_USE_VERTEXAI` | Set to `true` for Vertex AI Express Mode (leave unset for Gemini API Studio) |
| `GEMINI_API_KEY` | Vertex Express Mode key or Gemini API key |
| `GEMINI_MODEL` | Optional; defaults to `gemini-3.5-flash` |
| `GOOGLE_CLOUD_PROJECT` / `GOOGLE_CLOUD_LOCATION` | Optional ADC Vertex AI project path when `GEMINI_API_KEY` is empty |
| `GOOGLE_TTS_API_KEY` | Google Cloud Text-to-Speech API key (`x-goog-api-key` header) |
| `GOOGLE_CLOUD_TTS_CREDENTIALS` / `TTS_USE_ADC` | Optional service-account JSON or Cloud Run ADC for TTS |
| `DATABASE_URL` | Pooled Postgres URL (Neon/Supabase). Empty locally = automatic SQLite under `./data` |
| `DATA_DIR` | Optional SQLite directory override in local dev (ignored when `DATABASE_URL` is set) |

---

## Deploy

### Vercel
1. Import the repository (`Framework: Next.js`, build command `npm run build`).
2. Add a pooled Neon Postgres `DATABASE_URL` plus `GOOGLE_GENAI_USE_VERTEXAI=true`, `GEMINI_API_KEY`, and `GOOGLE_TTS_API_KEY`.
3. Deploy — schema migration runs automatically on first cold start under a transaction-safe Postgres advisory lock.

### Google Cloud Run

```bash
gcloud run deploy parwaaz \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --port 8080 \
  --set-env-vars "GOOGLE_GENAI_USE_VERTEXAI=true,GEMINI_API_KEY=YOUR_KEY,DATABASE_URL=YOUR_POOLED_URL,TTS_USE_ADC=1"
```

Or build locally with Docker (`docker build -t parwaaz .`) or Cloud Build (`gcloud builds submit --config cloudbuild.yaml`).

---

## Out of Scope

No user accounts, no payments, no consultant inbox, no document storage. One audit is one packet. Confirm official requirements and exchange rates on the day you apply.
