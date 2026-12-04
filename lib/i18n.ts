export interface Copy {
  skip: string;
  brand: string;
  tagline: string;
  eyebrow: string;
  heroTitle: string;
  heroBody: string;
  notAdvice: string;
  fictional: string;
  fatimaTitle: string;
  fatimaBody: string;
  fatimaCta: string;
  hassanTitle: string;
  hassanBody: string;
  hassanCta: string;
  downloadPacket: string;
  downloadPdfs: string;
  uploadTitle: string;
  uploadBody: string;
  uploadButton: string;
  uploadHint: string;
  howTitle: string;
  step1: string;
  step2: string;
  step3: string;
  toolsTitle: string;
  tool1: string;
  tool2: string;
  tool3: string;
  tool4: string;
  statusTitle: string;
  geminiOn: string;
  geminiExpress: string;
  geminiVertex: string;
  geminiOff: string;
  ttsOn: string;
  ttsKey: string;
  ttsOff: string;
  recentTitle: string;
  recentEmpty: string;
  historyLink: string;
  recorderTitle: string;
  recorderEmpty: string;
  familyTitle: string;
  noFileChosen: string;
  liveGemini: string;
  fallbackDemo: string;
  reading: string;
  agent: string;
  tools: string;
  saving: string;
  failed: string;
  langEn: string;
  langUr: string;
  contrast: string;
  textSize: string;
  playUrdu: string;
  stopAudio: string;
  letterTitle: string;
  letterNote: string;
  checklistTitle: string;
  traceTitle: string;
  traceIntro: string;
  fundsTitle: string;
  flagsTitle: string;
  clearTitle: string;
  back: string;
  documentsTitle: string;
  consistencyTitle: string;
  copyLetter: string;
  copied: string;
  missingTitle: string;
  missingBody: string;
  seasoned: string;
  closing: string;
  required: string;
  footer: string;
  opening: string;
  checkedOn: string;
  bandNotReady: string;
  bandNeedsWork: string;
  bandNearly: string;
  bandReady: string;
  severityCritical: string;
  severityMajor: string;
  severityMinor: string;
  severityInfo: string;
  invokedGemini: string;
  invokedRuntime: string;
  invokedFixture: string;
  dbPostgres: string;
  dbSqlite: string;
  dbDown: string;
  blobVercel: string;
  blobMemory: string;
  blobLocal: string;
  audioCloud: string;
  audioBrowser: string;
  noUrduVoice: string;
}

const en: Copy = {
  skip: "Skip to content",
  brand: "Parwaaz",
  tagline: "Visa file audit",
  eyebrow: "GDG DevFest Buildathon 2026 · Agents of Change",
  heroTitle: "Read the file before the embassy does.",
  heroBody:
    "Parwaaz is for a Pakistani applicant preparing a UK, Schengen, or student visa. A Gemini agent reads the bank statement, CNIC, NOC, tax return and any refusal letter. Deterministic checks then flag parked money, names that do not match, and funds that fall short. You get a score, the fixes, a cover letter, and a plain-Urdu briefing you can play aloud.",
  notAdvice:
    "Not legal advice, and not a decision by UKVI or any embassy. Sample people are fictional. Do not upload a real CNIC to a public demo.",
  fictional: "Fictional sample",
  fatimaTitle: "Fatima Noor · UK Student visa",
  fatimaBody:
    "A Bristol MSc file. Salary credits are steady, then a large cash deposit lands late. The NOC spells her name differently, and a visitor refusal from August is in the packet.",
  fatimaCta: "Try Fatima's file",
  hassanTitle: "Hassan Raza · France, 12 days",
  hassanBody:
    "A Lyon holiday. The salary trail is even and the names match. Travel insurance is the gap.",
  hassanCta: "Try Hassan's file",
  downloadPacket: "Download the text packet",
  downloadPdfs: "Download the PDFs",
  uploadTitle: "Or upload a packet",
  uploadBody:
    "PDF, photo, or the sample .txt. Up to 6 files, 4 MB each. Without a Gemini key, only the bundled sample format can be read.",
  uploadButton: "Audit these files",
  uploadHint: "Bank statement, CNIC, NOC, tax return, refusal letter.",
  howTitle: "What happens to the file",
  step1: "The agent reads the pages and calls submit_extracted_file with the names, balances and dates.",
  step2: "Four TypeScript tools run. The model cannot change their arithmetic.",
  step3: "You get a score, the fixes, an English draft letter, and Urdu audio.",
  toolsTitle: "The tools",
  tool1: "detect_money_parking — closing balance, the 28-day minimum, and lump sums.",
  tool2: "check_cross_document_consistency — names by Levenshtein distance, numbers exactly.",
  tool3: "check_funds_against_subsistence — UK Student maintenance, or the France daily reference.",
  tool4: "map_refusal_clauses — an old refusal mapped onto the paragraph that has to be answered.",
  statusTitle: "What this server can reach",
  geminiOn: "Gemini API connected",
  geminiExpress: "Vertex AI express mode connected",
  geminiVertex: "Vertex AI connected",
  geminiOff: "Gemini key not set. Demo still runs.",
  ttsOn: "Cloud Text-to-Speech configured",
  ttsKey: "Cloud Text-to-Speech will try the API key, then the browser voice",
  ttsOff: "Urdu audio will use the browser voice",
  recentTitle: "Past readings",
  recentEmpty: "No file has been read on this desk yet.",
  historyLink: "Readings",
  recorderTitle: "Recorder",
  recorderEmpty: "Calls appear here while a file is being read.",
  familyTitle: "For the family",
  noFileChosen: "Choose a PDF or a photo first.",
  liveGemini: "Live Gemini",
  fallbackDemo: "Demo fallback",
  reading: "Reading the documents",
  agent: "Asking the agent to call the tools",
  tools: "Running the checks",
  saving: "Saving the audit",
  failed: "The audit stopped.",
  langEn: "English",
  langUr: "اردو",
  contrast: "Contrast",
  textSize: "Larger",
  playUrdu: "Play the Urdu briefing",
  stopAudio: "Stop audio",
  letterTitle: "Draft cover letter",
  letterNote: "The letter is in English, for the embassy. Read it. Do not send a fact you cannot prove.",
  checklistTitle: "Before you apply",
  traceTitle: "Agent trace",
  traceIntro:
    "Each row is a tool the audit actually ran. Gemini is shown when the model made the call. Runtime means the TypeScript check ran on the extracted file.",
  fundsTitle: "Funds against the rule",
  flagsTitle: "Red flags",
  clearTitle: "In order",
  back: "All audits",
  documentsTitle: "Documents in this audit",
  consistencyTitle: "Name and number pairs",
  copyLetter: "Copy letter",
  copied: "Copied",
  missingTitle: "This audit is not on the server",
  missingBody: "It may have been created on another machine. Run the demo again.",
  seasoned: "Lowest balance in the 28-day window",
  closing: "Closing balance",
  required: "Amount the rule asks for",
  footer:
    "Parwaaz AI · a DevFest Buildathon 2026 entry. Built for applicants and the parents who help them. Confirm every rule on gov.uk or the consulate site the day you apply.",
  opening: "Opening the file",
  checkedOn: "Checked as of",
  bandNotReady: "Not ready to file",
  bandNeedsWork: "Needs work",
  bandNearly: "Nearly ready",
  bandReady: "Ready to review",
  severityCritical: "Critical",
  severityMajor: "Major",
  severityMinor: "Minor",
  severityInfo: "In order",
  invokedGemini: "Called by Gemini",
  invokedRuntime: "TypeScript runtime",
  invokedFixture: "Bundled sample",
  dbPostgres: "Postgres",
  dbSqlite: "SQLite on this machine",
  dbDown: "Database unavailable",
  blobVercel: "Vercel Blob",
  blobMemory: "Held in memory for this reading",
  blobLocal: "Files stored locally",
  audioCloud: "Voice: Google Cloud Text-to-Speech, ur-IN-Wavenet-A",
  audioBrowser: "Voice: this browser's Urdu speech. Cloud Text-to-Speech did not return audio.",
  noUrduVoice: "This browser has no Urdu voice. The briefing is on screen.",
};

const ur: Copy = {
  skip: "مواد پر جائیں",
  brand: "پرواز",
  tagline: "ویزا فائل کا جائزہ",
  eyebrow: "جی ڈی جی ڈیو فیسٹ 2026 · ایجنٹس آف چینج",
  heroTitle: "فائل سفارت خانے سے پہلے خود دیکھ لیں۔",
  heroBody:
    "پرواز پاکستانی درخواست گزار کے لیے ہے، چاہے ویزا برطانیہ کا ہو، شینگن کا، یا طالب علم کا۔ جیمنائی ایجنٹ بینک اسٹیٹمنٹ، شناختی کارڈ، این او سی، ٹیکس اور انکار کا خط پڑھتا ہے۔ پھر مقررہ جانچیں بتاتی ہیں کہ رقم دیر سے آئی، نام نہیں ملتا، یا فنڈ کم ہیں۔ آپ کو اسکور، حل، کور لیٹر، اور سادہ اردو بریفنگ ملتی ہے جسے آپ سن بھی سکتے ہیں۔",
  notAdvice:
    "یہ قانونی مشورہ نہیں، اور نہ یو کے وی آئی یا کسی سفارت خانے کا فیصلہ ہے۔ نمونے کے لوگ فرضی ہیں۔ عوامی ڈیمو پر اصل شناختی کارڈ نہ لگائیں۔",
  fictional: "فرضی نمونہ",
  fatimaTitle: "فاطمہ نور · برطانیہ طالب علم ویزا",
  fatimaBody:
    "برسٹل کی ایم ایس سی فائل۔ تنخواہ برابر آتی ہے، پھر دیر سے بڑی نقد رقم جمع ہوتی ہے۔ این او سی پر نام مختلف ہے، اور اگست کا وزیٹر انکار بھی فائل میں ہے۔",
  fatimaCta: "فاطمہ کی فائل آزمائیں",
  hassanTitle: "حسن رضا · فرانس، بارہ دن",
  hassanBody: "لیوں کی چھٹی۔ تنخواہ برابر ہے اور نام ملتے ہیں۔ سفری بیمہ نہیں لگا۔",
  hassanCta: "حسن کی فائل آزمائیں",
  downloadPacket: "متنی پیکٹ ڈاؤن لوڈ کریں",
  downloadPdfs: "پی ڈی ایف ڈاؤن لوڈ کریں",
  uploadTitle: "یا اپنی فائل لگائیں",
  uploadBody:
    "پی ڈی ایف، تصویر، یا نمونے کی ٹیکسٹ فائل۔ زیادہ سے زیادہ چھ فائلیں، ہر ایک چار ایم بی۔ جیمنائی کی کنجی کے بغیر صرف نمونہ پڑھا جا سکتا ہے۔",
  uploadButton: "ان فائلوں کا جائزہ لیں",
  uploadHint: "بینک اسٹیٹمنٹ، شناختی کارڈ، این او سی، ٹیکس، انکار کا خط۔",
  howTitle: "فائل کے ساتھ کیا ہوتا ہے",
  step1: "ایجنٹ صفحات پڑھ کر submit_extracted_file بلاتا ہے: نام، بیلنس، تاریخیں۔",
  step2: "چار ٹائپ اسکرپٹ ٹول چلتے ہیں۔ ماڈل ان کا حساب نہیں بدل سکتا۔",
  step3: "آپ کو اسکور، حل، انگریزی خط، اور اردو آواز ملتی ہے۔",
  toolsTitle: "ٹولز",
  tool1: "detect_money_parking — آخری بیلنس، اٹھائیس دن کی کم ترین رقم، اور اچانک بڑی جمع۔",
  tool2: "check_cross_document_consistency — نام لیونشتائن فاصلے سے، نمبر حرف بہ حرف۔",
  tool3: "check_funds_against_subsistence — برطانیہ کی رہائش کی رقم، یا فرانس کی روزانہ حوالہ رقم۔",
  tool4: "map_refusal_clauses — پرانا انکار اس پیراگراف سے جو جواب مانگتا ہے۔",
  statusTitle: "یہ سرور کس سے جڑا ہے",
  geminiOn: "جیمنائی اے پی آئی جڑی ہے",
  geminiExpress: "ورٹیکس ایکسپریس موڈ جڑا ہے",
  geminiVertex: "ورٹیکس اے آئی جڑی ہے",
  geminiOff: "جیمنائی کی کنجی نہیں۔ ڈیمو پھر بھی چلتا ہے۔",
  ttsOn: "کلاؤڈ ٹیکسٹ ٹو اسپیچ تیار ہے",
  ttsKey: "کلاؤڈ آواز کنجی سے کوشش کرے گی، ورنہ براؤزر بولے گا",
  ttsOff: "اردو آواز براؤزر سے چلے گی",
  recentTitle: "پہلے جائزے",
  recentEmpty: "اس میز پر ابھی کوئی فائل نہیں پڑھی گئی۔",
  historyLink: "جائزے",
  recorderTitle: "ریکارڈر",
  recorderEmpty: "فائل پڑھتے وقت کالیں یہاں آئیں گی۔",
  familyTitle: "گھر والوں کے لیے",
  noFileChosen: "پہلے پی ڈی ایف یا تصویر چنیں۔",
  liveGemini: "لائیو جیمنائی",
  fallbackDemo: "ڈیمو متبادل",
  reading: "دستاویزات پڑھی جا رہی ہیں",
  agent: "ایجنٹ سے ٹولز بلوائے جا رہے ہیں",
  tools: "جانچیں چل رہی ہیں",
  saving: "جائزہ محفوظ ہو رہا ہے",
  failed: "جائزہ رک گیا۔",
  langEn: "English",
  langUr: "اردو",
  contrast: "امتیاز",
  textSize: "بڑا",
  playUrdu: "اردو بریفنگ سنیں",
  stopAudio: "آواز روکیں",
  letterTitle: "کور لیٹر کا مسودہ",
  letterNote: "خط انگریزی میں ہے، سفارت خانے کے لیے۔ پڑھ لیں۔ جو بات ثابت نہ کر سکیں وہ نہ بھیجیں۔",
  checklistTitle: "درخواست سے پہلے",
  traceTitle: "ایجنٹ کا نشان",
  traceIntro:
    "ہر قطار وہ ٹول ہے جو واقعی چلا۔ اگر ماڈل نے بلایا تو جیمنائی لکھا ہے۔ رن ٹائم کا مطلب ہے حساب ٹائپ اسکرپٹ نے کیا۔",
  fundsTitle: "رقم بمقابلہ قاعدہ",
  flagsTitle: "سرخ جھنڈے",
  clearTitle: "جو ٹھیک ہے",
  back: "تمام جائزے",
  documentsTitle: "اس جائزے کی دستاویزات",
  consistencyTitle: "نام اور نمبر کے جوڑے",
  copyLetter: "خط نقل کریں",
  copied: "نقل ہو گیا",
  missingTitle: "یہ جائزہ سرور پر نہیں",
  missingBody: "شاید کسی اور مشین پر بنا تھا۔ ڈیمو دوبارہ چلائیں۔",
  seasoned: "اٹھائیس دن میں سب سے کم بیلنس",
  closing: "آخری بیلنس",
  required: "قاعدے کی مطلوبہ رقم",
  footer:
    "پرواز اے آئی · ڈیو فیسٹ بلڈاتھون 2026۔ درخواست گزاروں اور ان کے والدین کے لیے۔ جس دن درخواست دیں، قاعدہ gov.uk یا قونصل خانے کی ویب سائٹ پر دوبارہ دیکھ لیں۔",
  opening: "فائل کھل رہی ہے",
  checkedOn: "جائزے کی تاریخ",
  bandNotReady: "ابھی جمع نہ کریں",
  bandNeedsWork: "کام باقی ہے",
  bandNearly: "قریب قریب تیار",
  bandReady: "دوبارہ پڑھنے کے قابل",
  severityCritical: "شدید",
  severityMajor: "اہم",
  severityMinor: "ہلکا",
  severityInfo: "ٹھیک",
  invokedGemini: "جیمنائی نے بلایا",
  invokedRuntime: "ٹائپ اسکرپٹ رن ٹائم",
  invokedFixture: "نمونے کی فائل",
  dbPostgres: "پوسٹگریس",
  dbSqlite: "اس مشین پر ایس کیو لائٹ",
  dbDown: "ڈیٹابیس دستیاب نہیں",
  blobVercel: "ورسل بلب",
  blobMemory: "اس جائزے کے لیے میموری میں",
  blobLocal: "فائلیں مقامی ڈسک پر",
  audioCloud: "آواز: گوگل کلاؤڈ ٹیکسٹ ٹو اسپیچ، ur-IN-Wavenet-A",
  audioBrowser: "آواز: اس براؤزر کی اردو اسپیچ۔ کلاؤڈ نے آواز نہیں دی۔",
  noUrduVoice: "اس براؤزر میں اردو آواز نہیں۔ بریفنگ اسکرین پر لکھی ہے۔",
};

export const copy = { en, ur };
