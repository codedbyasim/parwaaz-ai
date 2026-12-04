# Parwaaz AI — DevFest Buildathon 2026

## Project name

Parwaaz AI

## Google Cloud usage

Google Cloud credits on project **Devfest buildathon** run Vertex AI Gemini 3.5 Flash in express mode. The same key sends PDFs and photos, forced function calls, and a Google Search grounding attempt for current visa rules. If grounding is refused, the app says so and uses the dated official-source notes in the repo. Token totals are on `/usage`. Cloud Text-to-Speech refuses this key, so Urdu audio falls back to the browser and the text stays on the page.

## Description

Pakistani families lose months to visa refusals a careful reading would have caught: a lump sum parked for nine days, a CNIC digit that does not match the NOC, funds below the subsistence rule, or an old refusal nobody answered. Parwaaz is a mobile PWA with a Gemini agent at the centre of that check. The applicant uploads a bank statement, CNIC, NOC, tax return and any refusal letter. Gemini 3.5 Flash reads the pages and calls deterministic TypeScript tools for money-parking, Levenshtein name and number checks, funds against the UK Student or France reference amounts, and refusal-clause mapping. The result is a file-health score, a fix for each flag, an English cover letter that admits a shortfall, and a plain-Urdu briefing via Cloud Text-to-Speech so a parent can hear it. High-contrast type, an Urdu interface, and two fictional packets let a judge run the whole path without real documents.

## Demo video script (about 2 minutes 30 seconds)

**0:00 — Home, phone width.**  
"This is Parwaaz. A Pakistani visa file usually fails for a reason someone could have seen on the kitchen table: the money arrived too late, the name does not match, or an old refusal was never answered. We rebuilt that check around an agent."

Point at the status row.  
"Gemini and Cloud Text-to-Speech light up when the keys are present. Without them, the demo still runs, and it says so."

**0:25 — Try Fatima's file.**  
"Fatima Noor is fictional. She wants a UK Student visa for Bristol. Watch the tools."

On the result, hold on the score.  
"Twenty-two out of a hundred. Not ready to file."

**0:45 — Flags.**  
Tap the cash-deposit flag.  
"On 21 November a large cash credit landed. The 28-day window on this statement starts on 3 November, so that money was not there the whole time. The tool uses the lowest balance in the window, not the closing number."

Then the name and the CNIC.  
"The NOC says Fatima Noureen, and the CNIC is off by one digit. Levenshtein distance is on the trace. Identity numbers still have to match exactly."

Then the refusal.  
"She was refused a visitor visa in August under V 4.2. The letter does not pretend that did not happen."

**1:25 — Urdu audio.**  
Switch the language toggle to اردو, then press Play.  
"The same findings, in short Urdu, for the parent who will not read the embassy letter. Cloud Text-to-Speech when the key is set. The browser voice, and the text on screen, when it is not."

**1:45 — Letter and trace.**  
Scroll to the cover letter.  
"The draft tells the officer the balance is short. We do not generate a letter that claims the rule is met."

Open the agent trace.  
"Each row is a real tool call. With a Gemini key, the Invoked-by line says Gemini. The arithmetic is still TypeScript."

**2:10 — Hassan, then upload.**  
Go back and open Hassan.  
"Same agent, a cleaner France file. Ninety-six. The gap is travel insurance."

If time remains, upload `fatima-packet.txt` or the sample PDFs.  
"Judges can also upload the packet. Real scans need the Gemini key. The sample format runs either way."

**2:30 — Close.**  
"Parwaaz does not decide the visa. It makes the file honest before the fee is paid, in the language the family actually speaks."
