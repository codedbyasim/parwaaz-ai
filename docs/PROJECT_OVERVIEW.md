# Parwaaz AI (پرواز) — Complete Project Documentation

> **Live Application:** https://parwaaz-ai.vercel.app  
> **GitHub Repository:** https://github.com/codedbyasim/parwaaz-ai  
> **Event:** DevFest Pakistan 2026 Buildathon (*Theme: Agents of Change*)  
> **Google Cloud Project:** `gdp-event-4gcyeu` (Devfest buildathon)

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [The Problem It Solves](#2-the-problem-it-solves)
3. [Who Parwaaz AI Is Built For](#3-who-parwaaz-ai-is-built-for)
4. [Complete Feature Breakdown](#4-complete-feature-breakdown)
5. [Step-by-Step User Journey](#5-step-by-step-user-journey)
6. [AI Agent & Deterministic Architecture](#6-ai-agent--deterministic-architecture)
7. [Supported Destinations, Currencies & Benchmarks](#7-supported-destinations-currencies--benchmarks)
8. [Google Cloud & Technology Stack](#8-google-cloud--technology-stack)
9. [Security, Privacy & Accessibility](#9-security-privacy--accessibility)
10. [Pages, API Reference & Repository Layout](#10-pages-api-reference--repository-layout)
11. [Included Sample & Demo Packets](#11-included-sample--demo-packets)
12. [Local Setup, Testing & Deployment](#12-local-setup-testing--deployment)
13. [Scope & Legal Disclaimer](#13-scope--legal-disclaimer)

---

## 1. Executive Summary

**Parwaaz AI** (پرواز — Urdu for *"Flight"*) is a **mobile-first, bilingual (Urdu & English) global visa-file pre-audit web application** built for every Pakistani applying to travel, study, or visit abroad.

Before a family pays non-refundable embassy and VFS/Gerry's fees, Parwaaz AI lets them upload their supporting visa documents—bank statements, CNIC, employer NOC, tax returns, invitation or university letters, and any previous refusal letters—and runs a structured **5-stage AI + deterministic forensic check**:

1. **Google Gemini (`gemini-3.5-flash` on Vertex AI)** reads PDFs and phone photos multimodally and extracts structured facts.
2. **Deterministic TypeScript forensic engines** run exact arithmetic and string-matching checks that an LLM is never allowed to alter or hallucinate—catching unseasoned cash deposits ("money parking"), 28-day minimum-balance shortfalls, CNIC/passport/name mismatches, stale statements, missing insurance, and unaddressed past refusal paragraphs.
3. **Google Search Grounding** verifies guidance exclusively against official government domains.
4. **Actionable Outputs** are generated immediately: a **0–100 File-Health Score**, severity-ranked **Red Flags** with concrete fixes, a step-by-step **Document Checklist**, an honest **English Cover Letter** for the embassy, a **3-page printable Consular PDF Report**, privacy-safe **WhatsApp sharing**, and a **spoken plain-Urdu & English briefing** powered by **Google Cloud Text-to-Speech** so parents and family members at home can listen to the verdict clearly.

---

## 2. The Problem It Solves

Every year, thousands of Pakistani students, professionals, and parents prepare visa files on the kitchen table—often juggling six months of bank statements, CNIC photocopies, employer NOC letters, FBR tax returns, sponsorship letters, and old refusal notices.

Many avoidable visa refusals happen because of mechanical discrepancies that a careful pre-submission audit would catch immediately:

- **Late lump-sum cash deposits ("Money Parking"):** A large deposit enters the account days before printing the bank statement and has not sat untouched for the required 28 consecutive days.
- **Closing balance vs. lowest 28-day balance confusion:** Applicants look at the final closing balance instead of the *lowest daily balance* held across the 28-day seasoning window.
- **Silent identity typos:** An employer NOC or invitation letter misspells the applicant's name or flips a single digit of their CNIC or passport number compared to their ID card.
- **Stale statements or missing prerequisites:** A bank statement older than 31 days or a Schengen application without €30,000+ travel medical insurance.
- **Unanswered previous refusals:** A prior refusal (e.g., UK Appendix V 4.2 or Appendix Finance) is ignored or contradicted in the new cover letter instead of being addressed transparently.
- **The family language gap:** Consular jargon is in dense English, while parents or sponsors funding the trip often prefer clear, respectful Urdu explanations they can read or hear aloud.

Families typically discover these problems *after* paying hundreds of dollars in non-refundable fees and receiving a formal refusal stamp that harms future applications.

---

## 3. Who Parwaaz AI Is Built For

| Audience | How Parwaaz AI Helps |
| --- | --- |
| **Pakistani Students** | Checks UK Student (28-day London/outside-London maintenance + unpaid tuition), Canada (IRCC study benchmark), and Australia study files before CAS/offer submission. |
| **Visiting Parents & Families** | Offers a dedicated Urdu (`اردو`) Nastaliq interface, large text (`A+`), high contrast, and one-tap spoken Urdu explanations ("For the family") so parents do not have to decode consular English alone. |
| **Tourists & Business Travellers** | Audits UK Visitor, Schengen/Europe (including accommodation & travel insurance checks), USA, Canada, Australia, UAE & Gulf, and other international trips. |
| **Previously Refused Applicants** | Reads past refusal letters, maps the exact immigration clauses (such as V 4.2, Appendix Finance, deception, or Schengen means of subsistence), flags contradictions, and drafts an honest cover letter addressing the prior refusal. |
| **Mentors, Advisors & Community Helpers** | Generates a clean, printable 3-page PDF report and privacy-safe WhatsApp summary (never leaking CNIC or bank numbers) for quick review. |

---

## 4. Complete Feature Breakdown

### 4.1 Bilingual Urdu (RTL) & English (LTR) Interface
- First-visit **Language Gate** lets users choose `اردو` or `English` immediately; users can switch languages at any time from the top navigation bar (including live SSR refresh on `/history` and `/usage`).
- Urdu mode switches document direction to `dir="rtl"`, renders crisp **Noto Nastaliq Urdu**, and translates all UI labels, step prompts, findings, fixes, and family briefings.
- The formal **Embassy Cover Letter** always stays in clear, consular-ready English.
- Compact **`Aa` / `تحریر` Reading Controls menu** bundles **Larger Text (`A+`)** and **High-Contrast Mode** cleanly without overflowing 360px mobile screens, paired with an accessible **Help modal** (`Help` / `مدد`, keyboard `Escape` & backdrop dismiss).

### 4.2 Global 8-Destination Pre-Check Wizard & Custom Visuals
- Supports **8 destination routes** out of the box: **UK Student**, **UK Visitor**, **Schengen / Europe**, **Canada**, **USA**, **Australia**, **UAE & Gulf**, and **Other Country**.
- Simple 3-step guided flow: **1. Home** → **2. Country** → **3. Papers**, with live server status chips (Gemini AI, Voice Audio, Storage), `lucide-react` icons, and **4 custom Gemini-generated WebP illustrations** (`parwaaz-emblem.webp`, `hero-parwaaz.webp`, `global-flight.webp`, and `good-photo-guide.webp`).

### 4.3 Multimodal Document Ingestion (PDFs & Phone Photos)
- Accepts up to **6 files** per audit in **PDF, JPEG, PNG, or WebP** format (capped at **4 MB per file** and **4 MB combined**).
- **Hybrid Smart Reading:** Digital PDFs (with >= 80 extractable characters via `unpdf`) are sent as structured, prompt-fenced text for speed and accuracy, while scanned PDFs and phone camera photos (e.g., photographed CNICs) are sent directly to Gemini's multimodal vision pipeline as base64 inline data.
- Includes an illustrated **Good Photo Guide**, per-file remove & clear-all buttons, live combined 4 MB validation before upload, and non-dead-end error recovery buttons (retry with clearer photos or open a practice file).

### 4.4 Deterministic Financial & Identity Forensics
AI reads the documents, while pure TypeScript performs all calculations so numbers are never hallucinated:
- **`detect_money_parking`:** Reconstructs chronological balances (automatically handling newest-first bank statements), calculates the *true lowest balance* over the 28-day window, and flags unseasoned large credits—especially cash deposits—while allowing normal recurring salary credits.
- **`check_cross_document_consistency`:** Normalizes names across every uploaded paper and computes **Levenshtein edit distance** to surface spelling mismatches; enforces exact matching on **CNIC** and **passport** numbers (even a 1-digit slip is caught and displayed).
- **`check_funds_against_subsistence`:** Converts the seasoned PKR balance into the destination's local currency (`GBP`, `EUR`, `CAD`, `USD`, `AUD`, `AED`), compares it against the destination's maintenance/daily benchmark + unpaid tuition, flags statements older than 31 days, and checks mandatory Schengen travel medical insurance.
- **`map_refusal_clauses`:** Detects and maps prior refusal clauses (`V 4.2`, deception, `Appendix Finance`, `Appendix Student`, Schengen `means of subsistence`), and raises a critical flag if the current visit plan claims *"no prior refusals"* while a refusal letter exists in the packet.

### 4.5 Transparent File-Health Score, Financial Breakdown & Fee-at-Risk Estimate
- Starts at **100** and applies fixed, transparent deductions:
  - **Critical finding:** `-22` points
  - **Major finding:** `-10` points
  - **Minor finding:** `-4` points
  - **Info finding:** `0` points
- Maps scores into four clear readiness bands (`0–39` Not ready to file, `40–69` Needs work, `70–84` Nearly ready, `85–100` Ready to review) displayed numerically and via a CSP-safe native `<progress>` bar.
- **28-Day Financial Breakdown Card:** Side-by-side summary of the required amount (in destination currency), the true 28-day seasoned minimum balance (PKR), and the statement closing balance (PKR).
- **Visa Fee-at-Risk Estimate Card:** Displays the estimated non-refundable visa fee range in PKR (`feeLowPkr – feeHighPkr`) at stake if the applicant submits before fixing red flags.
- **Interactive Action Checklist:** Converts every red flag fix and verification reminder into an interactive checkbox list applicants can tick off while preparing corrected papers.

### 4.6 Spoken English & Urdu Audio Briefings (Cloud TTS)
- Dedicated **"For the family"** section explains the result in plain, clear language tailored to the active UI language—displaying **English (LTR)** in English mode and **plain Urdu (RTL Nastaliq)** in Urdu mode—written in short sentences designed for listening.
- Audio playback is available on the **Score Card**, inside **"For the family"**, and on **every individual Red Flag card** so users can listen to the full verdict or a single issue and its fix.
- Powered by **Google Cloud Text-to-Speech** (`en-IN-Wavenet-A` in English mode and `ur-IN-Wavenet-A` in Urdu mode) using **parallel 420-character sentence chunking** for fast playback without timeouts.
- Includes dedicated Play / Stop controls and **automatic fallback** to the browser's built-in `speechSynthesis` API if Cloud TTS is unconfigured or unavailable—while keeping the full written transcript visible on screen at all times.

### 4.7 Honest Embassy Cover Letter Generator
- Generates a structured, polite, factual English cover letter tailored to the applicant's destination, dates, employment/study details, and finances.
- **Anti-Contradiction Guard (`lib/compose.ts`):** If the AI model attempts to claim funds are sufficient or gloss over a critical/major finding, the runtime rejects the hallucinated prose and falls back to an honest deterministic draft that never hides a shortfall or refusal.
- Includes one-click **Copy Cover Letter**.

### 4.8 Branded 3-Page Printable Consular PDF Report
- Built with a zero-dependency vector PDF engine (`lib/pdf.ts` + `lib/report.ts`) in Parwaaz AI's emerald & gold consular design:
  - **Page 1:** Branded header, verdict score card, 4-KPI 28-day financial seasoning strip, and severity-coded red flag cards with exact evidence & fixes.
  - **Page 2:** Actionable vector `[ ]` document checklist and paginated English Cover Letter box.
  - **Page 3:** Verified official rules & grounding links, full agent execution trace, legal disclaimer, and `Page X of Y` footers.

### 4.9 Privacy-Safe WhatsApp Sharing & Local History
- **Share on WhatsApp:** Copies/opens a concise summary containing only the destination, score, and top action points—strictly excluding CNICs, passport numbers, and bank account details.
- **My Readings (`/history`) & One-Click Clear All:** Shows only readings belonging to the current browser's `HttpOnly` owner cookie, with instant single-audit delete, one-click **Clear all readings** (`DELETE /api/audits`, also clearing the owner cookie), and automatic 7-day expiry.

### 4.10 Live Agent Trace & Public Usage Dashboard
- **Technical Details** accordion on every audit displays: active voice engine, official rule grounding links, per-stage Gemini model calls (tokens + latency in ms), and the complete **Agent Trace** (showing whether each step was executed by Gemini, TypeScript runtime, or Bundled sample).
- **`/usage` Dashboard:** Shows aggregate server-wide call counts and Vertex AI token metrics with zero personal data or documents.

### 4.11 Installable PWA & Offline Support
- Ships with a Web App Manifest (`app/manifest.ts`), custom Gemini-generated brand illustrations, and a Service Worker (`public/sw.js`) that precaches a bilingual `/offline.html` screen explaining that live audits require an internet connection.

---

## 5. Step-by-Step User Journey

1. **Choose Language:** On first visit, the user taps `اردو` or `English` on the clean Language Gate.
2. **Home Overview:** Displays the hero illustration, live system status chips (Gemini AI, Voice Audio, Storage), and a single primary CTA: **Check the file** (plus quick access to History, Help, High Contrast, and `A+` Large Text).
3. **Select Destination:** User chooses one of the **8 global destinations** (e.g., UK Student, UK Visitor, Schengen, Canada, USA, Australia, UAE & Gulf, Other).
4. **Upload Papers, Pick Report Language & Check the File:**
   - User drags/drops or selects up to 6 PDFs/photos (or uses their phone camera); uploaded files appear immediately below the upload buttons with a **Choose report language (`English` / `اردو`)** toggle and a prominent **Check the file** button right underneath; **OR**
   - User clicks **Try Fatima's file** or **Try Hassan's file** to explore a complete instant demo with zero setup.
5. **Live Streaming Audit Progress:** `POST /api/audits` streams real-time NDJSON progress events as the agent reads each file, runs the four forensic checks, verifies official rules, and composes the briefing.
6. **Review Results (`/audit/[id]`):**
   - See the **File-Health Score** and readiness verdict.
   - Tap **Listen** to play the spoken English or Urdu briefing for parents/family (matching your active language), or play audio on any individual red flag.
   - Inspect every **Red Flag** (Critical / Major / Minor / Info) alongside its exact numerical evidence and step-by-step fix.
   - Work through the **Action Checklist**, copy the **English Cover Letter**, download the **3-page PDF Report**, or share a redacted summary on **WhatsApp**.
   - Optionally expand **Technical details** to inspect official links and the full AI agent trace, or click **Delete this reading** to remove it immediately.

---

## 6. AI Agent & Deterministic Architecture

Parwaaz AI separates **document comprehension** (where LLMs excel) from **financial arithmetic and identity matching** (where deterministic code must guarantee 100% precision).

![Parwaaz AI — Hybrid Multi-Agent & Deterministic Architecture](assets/parwaaz-architecture.png)

```mermaid
flowchart TD
  upload["User Uploads PDFs / Photos or Selects Sample"] --> plan["Stage 1: Planner (Selected Wizard Route or submit_plan)"]
  plan --> reader["Stage 2: Reader Agent (Gemini 3.5 Flash Multimodal / unpdf Text)"]
  reader --> risk["Stage 3: Risk Agent + 4 Deterministic TypeScript Tools"]
  reader --> rules["Stage 4: Rules Lookup (Gemini Google Search Grounding)"]

  risk --> t1["detect_money_parking"]
  risk --> t2["check_cross_document_consistency"]
  risk --> t3["check_funds_against_subsistence"]
  risk --> t4["map_refusal_clauses"]

  t1 --> advisor["Stage 5: Advisor Agent (submit_advice + Anti-Contradiction Guard)"]
  t2 --> advisor
  t3 --> advisor
  t4 --> advisor
  rules --> advisor

  advisor --> out["Score, Red Flags, Checklist, Cover Letter, 3-Page PDF"]
  out --> tts["Google Cloud TTS (Parallel Chunked Urdu & English MP3)"]
  out --> db[("Neon Postgres / Local SQLite (Masked PII, 7-Day TTL)")]
```

### How Each Stage Works (`lib/agents.ts`)

| Stage | Component | Responsibility & Resilience |
| --- | --- | --- |
| **1. Planner** | `submit_plan` / Wizard Route | Locks in the destination route and audit plan. Skips redundant LLM planning when the user explicitly chose a destination in the wizard to save latency and tokens. |
| **2. Reader** | `submit_extracted_file` | Extracts structured `VisaFile` JSON via Gemini `responseSchema` (with forced function-call fallback). Uses `unpdf` for digital PDFs (>= 80 chars) and base64 inline vision for scanned PDFs/photos. Includes automatic `429` rate-limit retry + `gemini-3-flash-preview` fallback. |
| **3. Risk** | 4 Deterministic Tools | Gemini invokes `detect_money_parking`, `check_cross_document_consistency`, `check_funds_against_subsistence`, and `map_refusal_clauses`. If the model skips any tool or the time budget is tight, the TypeScript runtime executes it directly and logs `TypeScript runtime` in the trace. |
| **4. Rules** | `rules_lookup` | Runs **in parallel** with Stage 3 using Gemini Google Search Grounding. Strictly filters citations to **10 allowlisted official HTTPS government domains**, falling back to curated dated rules in `lib/requirements.ts` if search is unavailable. |
| **5. Advisor** | `submit_advice` | Produces the English summary, plain-Urdu family briefing, and English cover letter using verified figures injected from Stage 3. `lib/compose.ts` validates the prose and rejects any false reassurance that contradicts a critical or major finding. |

---

## 7. Supported Destinations, Currencies & Benchmarks

Figures follow published official benchmarks where available and clearly labelled planning estimates elsewhere. Users are always reminded to confirm official requirements and daily exchange rates on the day they apply.

| Route ID | Destination | Currency | Maintenance / Subsistence Rule | Additional Checks |
| --- | --- | --- | --- | --- |
| `uk-student` | UK Student Visa | `GBP` (`£`) | £1,570/month (London) or £1,203/month (outside London), up to 9 months + unpaid tuition | 28 consecutive days held; statement <= 31 days old |
| `uk-visitor` | UK Standard Visitor | `GBP` (`£`) | £100/day planning estimate | 28-day balance seasoning, lump-sum cash checks, V 4.2 refusal mapping |
| `schengen` | Schengen / Europe | `EUR` (`€`) | France published benchmark: €65/day (hotel), €32.50/day (*attestation d'accueil*), €120/day (no accommodation proof) | Mandatory €30,000+ travel medical insurance check |
| `canada` | Canada (Study / Visit) | `CAD` (`CA$`) | IRCC benchmark: CA$22,895/year outside Quebec + unpaid tuition (Study) or CA$100/day (Visit) | Tuition currency conversion, 28-day seasoning |
| `australia` | Australia (Study / Visit) | `AUD` (`A$`) | A$29,710/year + unpaid tuition (Study) or A$120/day (Visit) | Tuition currency conversion, 28-day seasoning |
| `usa` | United States (B1/B2 / Study) | `USD` (`US$`) | US$120/day planning estimate | Bank seasoning, employment & tie consistency |
| `uae-gulf` | UAE & Gulf | `AED` (`AED `) | AED 300/day planning estimate | Identity consistency & liquid funds check |
| `other` | Other Country | `USD` (`US$`) | US$100/day planning estimate | Universal money-parking, CNIC/passport & refusal checks |

---

## 8. Google Cloud & Technology Stack

### Google Cloud Services
- **Vertex AI Express Mode (`@google/genai`):** Default `gemini-3.5-flash` (with automatic `429` fallback to `gemini-3-flash-preview`) over `https://aiplatform.googleapis.com/v1/publishers/google/models/{model}:generateContent` using `x-goog-api-key`. Also supports standard Gemini API (`GEMINI_API_KEY`) or ADC Vertex AI projects (`GOOGLE_CLOUD_PROJECT`).
- **Gemini Multimodal Vision & Function Calling:** Reads scanned PDFs and smartphone photos alongside structured tool calling.
- **Gemini Google Search Grounding:** Grounded rule verification restricted to official government domains.
- **Google Cloud Text-to-Speech:** Live WaveNet synthesis (`ur-IN-Wavenet-A` and `en-IN-Wavenet-A`) via `x-goog-api-key` header (never in query strings), parallel 420-char chunking, plus `@google-cloud/text-to-speech` service-account/ADC support.
- **Google Cloud Run Ready:** Includes production `Dockerfile` (`output: "standalone"`, listening on `0.0.0.0:8080`) and `cloudbuild.yaml`.

### Web & Data Stack
- **Framework:** Next.js 15 (`15.5.29`, App Router, Node.js runtime with 60s `maxDuration` / 55s internal pipeline deadline), React 19, TypeScript 5.
- **Styling & UI:** Tailwind CSS 4, `lucide-react` icons, `@base-ui/react` / shadcn primitives, custom Gemini-generated artwork in `public/images/`.
- **Database:** Drizzle ORM with **Neon Postgres** (pooled connection, automatic first-request migration protected by transaction-scoped `pg_advisory_xact_lock`) and automatic **SQLite via libSQL** fallback for zero-config local development.
- **Document & Schema Tools:** `unpdf` (digital PDF text extraction), `zod` (strict runtime schema validation), custom zero-dependency vector PDF generator (`lib/pdf.ts`).

---

## 9. Security, Privacy & Accessibility

### Security & Privacy (`SECURITY.md`)
- **Memory-Only Document Processing:** Uploaded identity documents are read strictly in RAM (`lib/storage.ts`, `storage: "memory"`), hashed with SHA-256 for audit reference, and immediately discarded. Files are **never written to local disk or cloud object storage**.
- **PII Redaction at Rest:** CNIC numbers, passport numbers, IBANs, NTNs, and bank account numbers are masked (`maskPii` in `lib/security.ts`) before audit summaries are saved to the database.
- **Private Access Control:** Every audit receives a **256-bit random ID** (`pw_<64 hex>`) bound to an `HttpOnly`, `SameSite=Lax`, `Secure` `parwaaz_owner` cookie. Only the creating browser can view or delete its private readings (built-in fictional samples remain open).
- **7-Day Auto-Purge & Instant Erasure:** Old readings and their linked usage events are automatically purged in foreign-key-safe order after 7 days, or wiped immediately via single-audit delete (`DELETE /api/audits/[id]`) or one-click **Clear all readings** (`DELETE /api/audits`).
- **File Validation & Rate Limiting:** Strict magic-byte verification (PDF, JPEG, PNG, WebP), pre-buffer size guards (4 MB max per file & total), and separate per-IP rate-limit buckets per 10 minutes (Demo: 40, Live Audit: 20, Voice TTS: 60).
- **Prompt-Injection Defense & Official Allowlist:** Document text is wrapped in untrusted data fences; tools are strictly allowlisted; web citations are discarded unless their HTTPS hostname matches one of 15 official government domains (`gov.uk`, `europa.eu`, `france-visas.gouv.fr`, `canada.ca`, `homeaffairs.gov.au`, `state.gov`, `usembassy.gov`, `u.ae`, `gov.ae`, `auswaertiges-amt.de`, plus Pakistan portals `beoe.gov.pk`, `dgip.gov.pk`, `mofa.gov.pk`, `nadra.gov.pk`, `fbr.gov.pk`).
- **Strict Nonce CSP:** Middleware (`middleware.ts`) issues per-request nonces (`style-src 'self' 'nonce-...'`) with zero inline `style={{}}` attributes anywhere in the codebase, plus production HSTS.
- **Government of Pakistan Legal Alignment:** Designed in alignment with **PECA 2016** (identity-information protection & upload authorization notice), **NADRA Ordinance 2000** & anti-forgery safeguards (never stores CNIC scans; instructs re-issuance instead of hand edits), **Emigration Ordinance 1979** (explicit non-OEP / non-consultant notice pointing work applicants to `beoe.gov.pk`), **Pakistan Personal Data Protection Bill (MOITT)** principles (data minimization, cross-border Google Cloud AI disclosure, right to erasure), and the **Legal Practitioners & Bar Councils Act, 1973** (not legal advice).

### Accessibility & Inclusion (`docs/HCI.md`)
- **Readable Typography:** **Atkinson Hyperlegible** for Latin text, **Noto Nastaliq Urdu** for Urdu RTL, and **IBM Plex Mono** for technical traces—starting at an accessible **18px base font size** with an instant `A+` **Larger Text** toggle.
- **High-Contrast Mode:** Dedicated black/white/yellow high-contrast theme (`html.hc`) with distinct border patterns per finding severity so color is never the sole indicator.
- **Mobile & Keyboard Ready:** Verified down to **360px** mobile screens with 48px touch targets, skip-to-content link, visible focus rings, and accessible modals (`aria-modal="true"`, Escape & backdrop dismiss).
- **Audio + Text Parity:** Every spoken briefing is paired with the full readable Urdu text on screen.

---

## 10. Pages, API Reference & Repository Layout

### Web Pages

| Route | Purpose |
| --- | --- |
| `/` | Language Gate + 3-step Visa Pre-Check Wizard (Home, Country Selection, Document Upload / Practice Files) |
| `/audit/[id]` | Complete Audit Verdict: Score, Family Urdu Audio Briefing, Red Flags & Fixes, Checklist, Cover Letter, PDF Export, WhatsApp Share, Technical Trace, Delete |
| `/history` | Owner-scoped list of past readings from the current browser (auto-syncs language on switch) |
| `/usage` | Server-wide anonymous Gemini agent call counts and token telemetry |
| `/offline.html` | Precached bilingual PWA fallback page when offline |

### REST API Endpoints

| Method & Path | Description |
| --- | --- |
| `POST /api/audits` | Runs a live multimodal audit (`multipart/form-data`) or demo packet (`application/json`) and streams real-time NDJSON progress events + final audit ID |
| `DELETE /api/audits` | Clears all saved readings and linked usage telemetry owned by the current browser cookie and expires `parwaaz_owner` |
| `GET /api/audits/[id]` | Fetches a saved audit JSON (enforces `parwaaz_owner` cookie for private audits) |
| `DELETE /api/audits/[id]` | Permanently deletes an audit and its linked telemetry (owner-only) |
| `GET /api/audits/[id]/report` | Streams a freshly rendered 3-page branded consular PDF report (`application/pdf`) |
| `POST /api/tts` | Synthesizes Urdu (`ur-IN-Wavenet-A`) or English (`en-IN-Wavenet-A`) audio via parallel-chunked Google Cloud TTS (`audio/mpeg`), or returns structured fallback signal |
| `GET /api/health` | Returns service readiness (Gemini, TTS, DB status); returns HTTP `503` if database is unreachable |

### Key Project Directories

```text
parwaaz-ai/
├── app/                   # Next.js 15 App Router pages, layout, manifest & API routes
│   ├── api/               # /audits, /audits/[id], /audits/[id]/report, /tts, /health
│   ├── audit/[id]/        # Audit results page & error boundary
│   ├── history/           # Private browser history page
│   └── usage/             # Aggregate Vertex AI token usage page
├── components/            # UI shell, 3-step wizard, audit view, voice player, prefs & graphics
├── lib/                   # Core backend & forensic engine
│   ├── agents.ts          # 5-stage Gemini + tool-calling + Search Grounding orchestrator
│   ├── audit.ts           # Upload validation, unpdf extraction & streaming runner
│   ├── tools.ts           # 4 deterministic forensic checks (money parking, CNIC/names, funds, refusals)
│   ├── domain.ts          # Destinations, currencies, score formula & readiness bands
│   ├── requirements.ts    # Curated dated official rules fallback for all 8 routes
│   ├── compose.ts         # Advice templates & anti-contradiction prose guards
│   ├── pdf.ts / report.ts # Custom multi-page vector PDF engine & 3-page consular report layout
│   ├── tts.ts             # Parallel-chunked Google Cloud Text-to-Speech client
│   ├── security.ts        # Magic-byte sniffing, PII masking, CSP, domain allowlist & IP resolution
│   ├── storage.ts         # Memory-only SHA-256 intake (never writes uploads to disk)
│   ├── i18n.ts            # Full English & Urdu translation dictionary
│   └── db/                # Drizzle schema, Postgres/SQLite adapter, migrations & repository
├── demo-files/            # Rashid Mehmood Chaudhry's 6-file uploadable demo packet & GCP proof
├── public/                # Gemini WebP illustrations (/images), PWA icons, Service Worker & offline fallback
├── drizzle/               # SQL database migration files
└── docs/                  # Architecture diagram, screenshots, HCI spec & full project overview
```

---

## 11. Included Sample & Demo Packets

Parwaaz AI includes **three completely fictional Pakistani packets** to test every path (no real personal data is used):

| Fictional Applicant | Type & Destination | What It Demonstrates | Expected Score |
| --- | --- | --- | --- |
| **Fatima Noor** | Built-in instant demo (`Try Fatima's file`) — UK Student, University of Bristol | Late unseasoned cash deposit, 28-day maintenance shortfall, NOC name & CNIC mismatch, and prior V 4.2 visitor refusal | **22** *(Not ready to file)* |
| **Hassan Raza** | Built-in instant demo (`Try Hassan's file`) — France / Schengen, 12-day visit | Steady salary history, consistent identity across documents, funds above France reference amount, and missing €30,000 travel insurance | **96** *(Ready to review)* |
| **Rashid Mehmood Chaudhry** | Live 6-file upload packet in `demo-files/` (5 PDFs + 1 phone-photo JPEG CNIC) — UK Visit | Full end-to-end multimodal reading (PDF text + CNIC vision), late PKR 2.8M cash deposit, NOC spelling mismatch, contradicted V 4.2 refusal letter | **~14** *(Not ready to file)* |

---

## 12. Local Setup, Testing & Deployment

### Run Locally in 3 Steps

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open **http://127.0.0.1:43123**. Even with no API keys configured, you can immediately test **Try Fatima's file**, **Try Hassan's file**, PDF report downloads, and browser voice fallback.

### Key Environment Variables (`.env.local`)

| Variable | Purpose |
| --- | --- |
| `GOOGLE_GENAI_USE_VERTEXAI` | Set to `true` for Vertex AI Express Mode (leave unset for Gemini API Studio key) |
| `GEMINI_API_KEY` | Vertex Express Mode key or Gemini API key |
| `GEMINI_MODEL` | Optional; defaults to `gemini-3.5-flash` |
| `GOOGLE_TTS_API_KEY` | Google Cloud Text-to-Speech key for live Urdu/English WaveNet audio (`x-goog-api-key` header) |
| `DATABASE_URL` | Pooled Neon/Supabase Postgres URL (leave empty locally to use SQLite automatically) |

### Verification Commands

```bash
npm test          # Runs all 30 unit & integration tests (engine, security, budget, reader, TTS, runtime)
npm run typecheck # Zero-error TypeScript check
npm run lint      # ESLint verification
npm run build     # Production Next.js build
```

### Production Deployment
- **Vercel:** Connect the GitHub repository, set the environment variables above with a pooled Neon `DATABASE_URL`, and deploy. Migrations run automatically on first request under a transaction-safe Postgres advisory lock.
- **Google Cloud Run:** Deploy directly via `gcloud run deploy parwaaz --source . --region asia-south1 --port 8080` or build the included `Dockerfile` (`cloudbuild.yaml` also provided).

---

## 13. Scope & Legal Disclaimer

Parwaaz AI is an independent **pre-submission document reading and preparation aid**. It is **not legal or immigration advice**, does not submit visa applications, does not store user accounts or collect payments, and does not predict or guarantee embassy decisions. Visa caseworkers—and the official immigration rules published on the day an applicant applies—always make the final decision.
