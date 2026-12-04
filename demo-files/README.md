# Demo Files — Rashid Mehmood Chaudhry (UK Visit) & GCP Proof

This directory contains a complete 6-document fictional applicant packet (**Rashid Mehmood Chaudhry**, applying for a **UK Standard Visitor visa**) designed to exercise Parwaaz AI's live multimodal PDF + phone-photo extraction, plus the Google Cloud credits proof screenshot.

## Files in this folder

| File | Description |
| --- | --- |
| `01-visit-plan-and-invitation.pdf` | 21-day UK Standard Visitor travel plan (18 Jan 2027 – 8 Feb 2027), daughter Hira Rashid Chaudhry's University of Manchester invitation letter, and form declaration stating `Previous UK visa refusals: NONE`. |
| `02-bank-statement-indus-crescent.pdf` | 6-month Indus Crescent Bank salary statement (`01-Jun-2026` to `30-Nov-2026`). Opening balance `PKR 396,000`, regular monthly `PKR 185,000` salary credits, closing balance `PKR 3,118,150` after a **PKR 2,800,000 cash deposit on `19-Nov-2026`**. |
| `03-cnic-photo-phone.jpg` | Realistic phone-captured JPEG photo of Rashid Mehmood Chaudhry's CNIC (`33100-5829461-3`) for multimodal vision extraction. |
| `04-employer-noc-leave-letter.pdf` | Employer NOC and leave confirmation from Ravi Agro Industries (Pvt) Ltd (`PKR 185,000`/month salary), spelling his name as **`Rasheed Mehmood Chaudhary`**. |
| `05-income-tax-return-tax-year-2026.pdf` | Tax Year 2026 salaried income tax return (`PKR 2,220,000` declared annual salary income; NTN `4829153-6`). |
| `06-previous-uk-visa-refusal-letter.pdf` | UKVI Entry Clearance Decision Notice dated `12 March 2026` refusing a Standard Visitor visa under **Appendix V paragraphs V 4.2 (a) and V 4.2 (c)** (and warning about **V 3.6** non-disclosure). |
| `gcp-credits-proof.png` | Screenshot showing GDG Devfest Buildathon Google Cloud credits on project **`gdp-event-4gcyeu`** (**Devfest buildathon**). |

## How to test on the live app

1. Open [https://parwaaz-ai.vercel.app](https://parwaaz-ai.vercel.app) and choose `English` or `اردو`.
2. Tap **Check the file**, select **UK Visit** (`uk-visitor`), and tap **Next** to reach **Papers**.
3. Upload the **6 Rashid files together** (`01-visit-plan-and-invitation.pdf` through `06-previous-uk-visa-refusal-letter.pdf`, including `03-cnic-photo-phone.jpg` — do **not** upload `gcp-credits-proof.png`).
4. Tap **Audit these files**.

## Expected red flags

- **Late PKR 2.8M cash deposit inside the 28-day window (`unseasoned-lump-sum`, Critical):** On `19 November 2026` (11 days before the `30 November 2026` statement end), a `PKR 2,800,000` cash deposit lands inside the 28-day window (`03-Nov-2026` to `30-Nov-2026`). While the closing balance is `PKR 3,118,150`, the lowest balance in the 28-day window is **`PKR 355,050`** (below the 21-day UK Visit planning estimate of `£2,100` at 372 PKR/GBP).
- **NOC spelling mismatch (`name-mismatch`, Major):** `04-employer-noc-leave-letter.pdf` spells the applicant's name **`Rasheed Mehmood Chaudhary`**, which differs from **`Rashid Mehmood Chaudhry`** on `03-cnic-photo-phone.jpg` (`33100-5829461-3`), the bank statement, tax return, and visit plan.
- **Contradicted UKVI Appendix V refusal (`refusal-contradicted`, Critical + `refusal-v42`, Major):** `01-visit-plan-and-invitation.pdf` states `Previous UK visa refusals: NONE`, which directly contradicts `06-previous-uk-visa-refusal-letter.pdf` (`12 March 2026` refusal under Appendix V paragraphs **V 4.2 (a)** and **V 4.2 (c)**).
