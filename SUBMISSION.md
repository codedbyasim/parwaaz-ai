# Parwaaz AI — DevFest Buildathon 2026

- **Live App:** https://parwaaz-ai.vercel.app
- **GitHub Repository:** https://github.com/codedbyasim/parwaaz-ai
- **Google Cloud Project:** `gdp-event-4gcyeu` (Devfest buildathon) — proof screenshot at [`demo-files/gcp-credits-proof.png`](demo-files/gcp-credits-proof.png)
- **Demo Video:** `[Add recorded demo video link before submitting]`

## Project name

Parwaaz AI

## Google Cloud usage

Google Cloud credits on project **Devfest buildathon** run Vertex AI Gemini 3.5 Flash in express mode (`GOOGLE_GENAI_USE_VERTEXAI=true`). The same model path sends multimodal PDFs and photos, forced function calls, and a Google Search grounding attempt for current visa rules (falling back to the dated official-source notes in `lib/requirements.ts` if grounding is refused). Token totals and latencies are logged without personal documents on `/usage`. **Google Cloud Text-to-Speech is live and working** (`ur-IN-Wavenet-A` for Urdu and `en-IN-Wavenet-A` for English via `GOOGLE_TTS_API_KEY`, sent in the `x-goog-api-key` header), with automatic browser `speechSynthesis` fallback whenever Cloud TTS is unconfigured or refused.

## Description

Pakistani families lose months to visa refusals a careful reading would have caught: a lump sum parked for nine days, a CNIC digit that does not match the NOC, funds below the subsistence rule, or an old refusal nobody answered. Parwaaz is a mobile-first PWA built for **every Pakistani going abroad** — covering **UK Study, UK Visit, Schengen/Europe, Canada, the USA, Australia, UAE & Gulf, and Other international destinations** — with a Gemini agent at the centre of that check. The applicant selects a destination and uploads up to 6 PDFs or photos (bank statement, CNIC, NOC, tax return, and any refusal letter). Gemini 3.5 Flash reads the pages and calls deterministic TypeScript tools for money-parking, Levenshtein name and number checks, funds against the destination's subsistence benchmark or planning estimate, and refusal-clause mapping. The result is a file-health score, a fix for each flag, an English cover letter that admits any shortfall, a downloadable PDF report, and a plain-Urdu briefing spoken via live Google Cloud Text-to-Speech so a parent can hear it. High-contrast type, an `اردو` / `English` interface, built-in Fatima (UK Student, score 22) and Hassan (France/Schengen, score 96) practice files, and the 6-document Rashid Mehmood Chaudhry UK Visit upload packet in `demo-files/` let a judge run both the zero-key demo path and full live multimodal extraction.

## Demo video script (about 2 minutes 30 seconds)

**0:00 — Language gate & Home screen, phone width.**  
Open the app on the language gate (`اردو` and `English`), tap `English` (or `اردو`), and land on the Home screen showing the Gemini-generated hero illustration, live status chips (**AI Reader: gemini-3.5-flash**, **Urdu Voice: Cloud TTS**, **Storage: Postgres**), the global destinations card, and **Check the file**.  
"This is Parwaaz. Whether a Pakistani family is applying to the UK, Europe, Canada, the USA, Australia, or the Gulf, a visa file usually fails for something someone could have spotted on the kitchen table: the money arrived too late, the name does not match, or an old refusal was never answered. You can see Gemini 3.5 Flash, Google Cloud Text-to-Speech, and Postgres live right here."

**0:25 — Step 1 Country & Step 2 Papers.**  
Tap **Check the file** to open Step 1 (**Country**), showing the 8-destination grid (`UK Study`, `UK Visit`, `Europe / Schengen`, `Canada`, `United States`, `Australia`, `UAE & Gulf`, `Other Country`). Select a route and tap **Next** to reach Step 2 (**Papers**), showing the Gemini good-photo guide (`good-photo-guide.png`), the PDF/camera upload buttons, and the **Try Fatima's file** / **Try Hassan's file** practice buttons.  
"We pick the destination, then reach the Papers step with a clear WhatsApp-style photo guide. Judges can either upload PDFs or photos directly, or run the built-in fictional packets."

**0:45 — Try Fatima's file (Score 22 & Red Flags).**  
Tap **Try Fatima's file**. Show the live progress stages and land on the audit result page with the score displaying **22 / 100 · Not ready to file** and the CSP-safe `<progress>` bar. Scroll through the red flags: the late 21 November cash deposit inside the 28-day window, the NOC spelling (`Fatima Noureen`) and one-digit CNIC mismatch via Levenshtein distance, and the August UK Visitor refusal under `V 4.2`.  
"Fatima Noor is fictional—applying for a UK Student visa at Bristol. Twenty-two out of a hundred, not ready to file. The deterministic TypeScript tools catch the parked cash deposit using the lowest 28-day balance, the one-digit CNIC slip, and the V 4.2 refusal the cover letter must address."

**1:25 — Live Cloud TTS Urdu audio, Cover Letter, & 3-Page Consular PDF.**  
While still viewing the page in English, tap **Listen** directly inside the **"For the family"** Urdu card to play live Urdu audio (`ur-IN-Wavenet-A`; toggle to **Stop audio**). Scroll to **Draft cover letter** and tap **Copy letter**, then tap **Download the PDF report** to show the upgraded 3-page consular PDF report (and point out **Send on WhatsApp**).  
"Even while viewing the app in English, tapping Listen inside the For the family card plays the plain-Urdu briefing aloud via Google Cloud Text-to-Speech `ur-IN-Wavenet-A`—with automatic browser voice fallback if unconfigured—so a parent can hear every finding. Below, the honest English cover letter copies in one tap, and Download the PDF report generates a styled 3-page consular audit PDF."

**1:50 — Technical details, `/usage`, Hassan (96), & Rashid upload (`demo-files/`).**  
Expand **Technical details** to show the voice engine status, grounding sources, per-call token/latency rows, and full **Agent trace**, then briefly show `/usage`. Go back to **Papers**: tap **Try Hassan's file** (France/Schengen, **96 / 100**, flagging missing travel insurance) and/or select **UK Visit** and upload all 6 Rashid Mehmood Chaudhry files from `demo-files/` (`01-visit-plan-and-invitation.pdf` through `06-previous-uk-visa-refusal-letter.pdf`, including `03-cnic-photo-phone.jpg`).  
"Every tool call, token count, and latency is logged in the Agent trace under Technical details and on `/usage`. Hassan's France file scores 96, flagging only missing travel insurance. And with live Gemini enabled, uploading Rashid's 6-document PDF and phone-photo CNIC packet from `demo-files/` runs full multimodal extraction end to end."

**2:30 — Close.**  
"Parwaaz does not decide the visa. It helps any Pakistani going abroad catch costly mistakes before the embassy fee is paid, in the language the whole family speaks."
