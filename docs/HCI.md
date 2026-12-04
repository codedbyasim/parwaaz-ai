# How the interface follows HCI

Parwaaz is a global visa-file pre-check for **every Pakistani going abroad** — across the UK, Schengen/Europe, Canada, the USA, Australia, the UAE & Gulf, and other international destinations — designed for both the applicant and the parent who will hear the result. The visual language is a paper file on a desk: Atkinson Hyperlegible, Noto Nastaliq Urdu, Gemini-generated illustrations (`/images/parwaaz-emblem.webp`, `/images/hero-parwaaz.webp`, `/images/global-flight.webp`, `/images/good-photo-guide.webp`), crisp `lucide-react` icons, and a green/red/amber traffic-light system. No glassmorphism, decorative emoji, or inline style attributes.

## Nielsen

1. **Visibility of status.** Live status chips on the Home screen show whether the AI reader (`gemini-3.5-flash`), Cloud Text-to-Speech (`Cloud TTS` / browser fallback), and storage (`Postgres` / `SQLite`) are reachable. While a check runs, four stages stay on screen: sending, reading, working out the sums, saving. Each is Waiting, Happening now, or Done. Tool rows appear as the agents finish, with what they found. The region is `aria-live="polite"`.
2. **Match with the real world.** The words are fee, CNIC, NOC, bank statement, refusal, and score. Urdu uses Nastaliq and short sentences. The Home global destinations card (`/images/global-flight.webp`) and Step 1 **8-destination grid** frame routes from Pakistan to the UK, Europe/Schengen, Canada, the USA, Australia, the UAE & Gulf, and Other countries.
3. **User control.** Escape or Stop ends the wait. Clear all and per-file remove buttons manage the chosen papers. Back leaves a step or result. Delete asks for a second press.
4. **Consistency.** One green primary button, one outline button, the same 3-step stepper (`Country` -> `Papers` -> `Result`), and the same CSP-safe `<progress>` score meter and pill badge on results.
5. **Error prevention.** The browser and the server both reject more than six files, single or combined uploads over 4 MB, and anything that is not PDF, JPEG, PNG, or WebP. Delete is a two-step control.
6. **Recognition.** Fatima (UK Student, score 22) and Hassan (France/Schengen, score 96) are visible practice files on Step 2 (**Papers**), alongside a 6-document UK Visit packet in `demo-files/` (Rashid Mehmood Chaudhry) for live upload testing. Chosen filenames and sizes stay listed. The pipeline is shown rather than recalled.
7. **Flexibility.** Escape stops a check. EN / اردو, contrast, and larger text stay in the header. Copy letter, WhatsApp share, Listen/Stop audio, and PDF report download are single actions on the result.
8. **Minimal design.** An 8px spacing grid, one column on a phone, type size for hierarchy, `lucide-react` iconography in uniform badges, and Gemini-generated illustrations (`/images/...`) purpose-built for the hero, global routes, and good-photo guide.
9. **Recovery.** Errors say what to do next: a smaller PDF, a clearer photo, or Fatima's practice file. A missing reading explains that it may have expired after 7 days.
10. **Help.** The privacy note sits on the Home and Papers views. Technical details (voice engine, grounding sources, token usage, and agent trace) sit behind a `<details>` disclosure on the result page. The cover letter reminds the applicant to verify every fact before sending.

## Gestalt, hierarchy, F and Z

The hero (with `/images/hero-parwaaz.webp`), the four feature tiles, the global destinations showcase (`/images/global-flight.webp`), and the kitchen-table story are grouped cleanly with bordered cards. The title is the largest type. On a wide screen the hero illustration sits beside the lead text and status chips (a Z). On a phone the same order stacks (an F down the page). Related checks sit in one pipeline list.

## Fitts and Hick

The primary actions (**Check the file** on Home, **Next** on Step 1 Country, and **Audit these files** on Step 2 Papers) are filled buttons at least 44–48px tall. **Stop this check** is the same size while work is running. Practice files (**Try Fatima's file** and **Try Hassan's file**) are outline buttons, not a second primary. Server technical details and long tool traces are disclosed, not piled on the first view.

## WCAG 2.2 AA

Ink `#1a1714` on paper `#fbf8f2` is the body pair. The green button uses cream text. Errors use dark text on a pale red panel, not red text alone. Focus is a 3px ring. The skip link, headings, labels, `role="radiogroup"` on the 8-destination grid, and live region are real semantic HTML. The score uses both numeric text and a CSP-safe native `<progress>` bar (`.meter-bar` with zero inline `style` attributes) styled per band (`not-ready`, `needs-work`, `nearly-ready`, `ready`) and high-contrast mode. Urdu sets `dir="rtl"` and `lang="ur"`. Latin names, CNICs, and money stay `dir="ltr"`. `prefers-reduced-motion` removes animation. High contrast and larger text are persistent toggles.

## Designing for Pakistan

About 85% of the people who will use this are not technical. The screen follows patterns they already know from everyday Pakistani apps.

| Pattern | Borrowed from | What we did |
| --- | --- | --- |
| Big language cards before anything else | JazzCash, Easypaisa, Daraz language gates | The first screen is two large cards, اردو and English, paired with `/images/parwaaz-emblem.webp`. Urdu is listed first. Roman Urdu sits under Nastaliq headings. |
| Icon tiles with a short label | JazzCash and Easypaisa home grids, Foodpanda category chips | The problem is four `lucide-react` icon tiles (money short, name differs, old refusal, what to fix), not a wall of text. |
| 8-destination selector grid | Travel & remittance country pickers | Step 1 presents an 8-destination responsive grid (`UK Study`, `UK Visit`, `Europe / Schengen`, `Canada`, `United States`, `Australia`, `UAE & Gulf`, `Other Country`) with `lucide-react` icons. |
| One step, one button | NADRA Pak ID and bank onboarding | A stepper says `1 Country`, `2 Papers`, `3 Result` (`1 ملک`, `2 کاغذ`, `3 نتیجہ`). The bottom dock on a phone keeps a clear 48px primary button. |
| Camera first | WhatsApp and Careem document photos | "Take a photo" opens the back camera (`capture="environment"`). The Gemini-generated `/images/good-photo-guide.webp` shows a flat, bright page with all four corners, paired with a WhatsApp-photo hint. |
| Traffic-light result | Meezan and HBL alerts, Careem trip status | Red, amber, and green cards with `lucide-react` severity icons. The score uses a CSP-safe `<progress>` meter. Each card has **Listen** (سنیں) powered by Cloud TTS with browser fallback. |
| Share on WhatsApp | How families actually forward a result | One button opens WhatsApp with the score, top flags, and link (or private-check note). No full CNIC is included. |
| Trust badge | Easypaisa and bank lock marks | A lock badge says the papers are not saved. Help opens a short Urdu FAQ, the way a helpline script is written. |
| Money and dates | Local receipts | Amounts are `Rs 125,000` (plus destination currencies like `GBP`, `EUR`, `CAD`, `USD`, `AUD`, `AED`). Dates are `DD-MM-YYYY`. The CNIC example on the help card is `35202-1234567-1`. Saved numbers stay masked. |

Nastaliq is loaded with `preload: false` and `display: swap` so a cheap phone on slow 3G can read the page before the Urdu font arrives. Latin text stays in Atkinson Hyperlegible, which is small. Judges still open token counts under Technical details, and `/usage` stays available from the footer.

## Security and privacy in the interface

The form says papers are not stored, numbers are masked, and readings last 7 days. The result repeats that, offers delete, and downloads a PDF that contains findings only. History shows this browser's readings. A private reading opened without the owner cookie says it is not available, rather than showing someone else's CNIC.

## Story

1. The fee is paid, then the refusal names a late deposit, a bad digit, or an old refusal.
2. The pipeline shows the reader, the four checks, and the Urdu briefing.
3. The 8-destination wizard leads into Papers: Fatima (score 22) is the UK Student refusal story, Hassan (score 96) is the France/Schengen almost-ready story, and `demo-files/` (Rashid) demonstrates a real 6-document UK Visit upload.
4. The result continues the story: `<progress>` score meter, Cloud TTS Urdu audio, what to fix, English cover letter with one-tap copy, PDF report, WhatsApp share, agent trace, and token totals on `/usage`.
