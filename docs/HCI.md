# How the interface follows HCI

Parwaaz is a file check for a Pakistani applicant and the parent who will hear the result. The visual language is a paper file on a desk: Atkinson Hyperlegible, Noto Nastaliq Urdu, a green route mark, and a red stamp. No gradients, glass, emoji, or sparkle icons.

## Nielsen

1. **Visibility of status.** While a check runs, four stages stay on screen: sending, reading, the agent, saving. Each is Waiting, Happening now, or Done. Tool rows appear as the agents finish, with what they found. The region is `aria-live="polite"`.
2. **Match with the real world.** The words are fee, CNIC, NOC, bank statement, refusal, and score. Urdu uses Nastaliq and short sentences. The route drawing is Pakistan to the UK and Schengen.
3. **User control.** Escape or Stop ends the wait. Clear removes the chosen papers. Back and Check another file leave a result. Delete asks for a second press.
4. **Consistency.** One green primary button, one outline button, the same stage list, the same stamp for a score.
5. **Error prevention.** The browser and the server both reject more than six files, files over 4 MB, and anything that is not PDF, JPEG, PNG, or WebP. Delete is a two-step control.
6. **Recognition.** Fatima and Hassan are visible practice files, with a sentence about what each shows. Chosen filenames stay listed. The pipeline is drawn, not remembered.
7. **Flexibility.** Escape stops a check. EN / اردو, contrast, and larger text stay in the header. The PDF report is one action on the result.
8. **Minimal design.** An 8px spacing grid, one column on a phone, type size for hierarchy, and no decoration that does not name a document, a route, or a stamp.
9. **Recovery.** Errors say what to do next: a smaller PDF, a clearer photo, or Fatima's practice file. A missing reading explains that it may have expired after 7 days.
10. **Help.** The privacy note sits on the form. The status of Gemini, voice, and storage is behind a disclosure. The letter says to read it before sending.

## Gestalt, hierarchy, F and Z

The problem, the agents, and the form are three groups with a rule between them. The title is the largest type. On a wide screen the route drawing sits on the right of the title (a Z). On a phone the same order stacks (an F down the page). Related checks sit in one pipeline list.

## Fitts and Hick

The primary control, Check these papers, is a filled button at least 44px tall. Stop is the same size while work is running. Practice files are outline buttons, not a second primary. Server status and the long tool names are disclosed, not piled on the first view.

## WCAG 2.2 AA

Ink `#1a1714` on paper `#fbf8f2` is the body pair. The green button uses cream text. Errors use dark text on a pale red panel, not red text alone. Focus is a 3px ring. The skip link, headings, labels, and live region are real HTML. Urdu sets `dir="rtl"` and `lang="ur"`. Latin names and money stay `dir="ltr"`. `prefers-reduced-motion` removes animation. High contrast and larger text are persistent toggles.

## Security and privacy in the interface

The form says papers are not stored, numbers are masked, and readings last 7 days. The result repeats that, offers delete, and downloads a PDF that contains findings only. History shows this browser's readings. A private reading opened without the owner cookie says it is not available, rather than showing someone else's CNIC.

## Story

1. The fee is paid, then the refusal names a late deposit, a bad digit, or an old refusal.
2. The pipeline shows the reader, the four checks, and the Urdu briefing.
3. The form is the one next step. Fatima is the refusal story. Hassan is the almost-ready story.
4. The result continues the story: score, what to fix, what each agent found, then the tokens that prove the Vertex calls.
