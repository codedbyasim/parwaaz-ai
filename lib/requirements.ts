import type { Destination } from "@/lib/domain";

export interface RequirementCard {
  destination: Destination;
  title: string;
  summaryEn: string;
  summaryUr: string;
  asOf: string;
  sources: { title: string; url: string; asOf: string }[];
}

const AS_OF = "2026-12-04";

export const REQUIREMENTS: RequirementCard[] = [
  {
    destination: "uk-student",
    title: "UK Student visa, money",
    summaryEn:
      "For applications on or after 30 November 2026, UK Student maintenance is £1,570 a month in London and £1,203 outside London, for up to 9 months, plus unpaid course fees. The money must have been held for 28 consecutive days, and the statement must end within 31 days of the application.",
    summaryUr:
      "30 نومبر 2026 کے بعد برطانیہ کی طالب علم ویزا کے لیے لندن میں ہر مہینہ 1570 پاؤنڈ اور لندن سے باہر 1203 پاؤنڈ، زیادہ سے زیادہ نو مہینے۔ رقم 28 دن اکاؤنٹ میں رہنی چاہیے، اور اسٹیٹمنٹ درخواست سے 31 دن کے اندر ختم ہو۔",
    asOf: AS_OF,
    sources: [
      {
        title: "Student visa: money you need",
        url: "https://www.gov.uk/student-visa/money",
        asOf: AS_OF,
      },
    ],
  },
  {
    destination: "uk-visitor",
    title: "UK Visitor visa",
    summaryEn:
      "A visitor must show they can support themselves and will leave at the end of the visit. A large cash deposit that has not sat in the account, a name that does not match, or an old refusal under V 4.2 that the new letter ignores are common reasons a file fails.",
    summaryUr:
      "وزیٹر کو دکھانا ہوتا ہے کہ خرچ چل جائے گا اور وہ واپس آئے گا۔ دیر سے آئی بڑی رقم، نام کا فرق، یا پرانا انکار جس کا جواب نہیں، فائل کو روک دیتے ہیں۔",
    asOf: AS_OF,
    sources: [
      {
        title: "Visit visa guide",
        url: "https://www.gov.uk/standard-visitor",
        asOf: AS_OF,
      },
    ],
  },
  {
    destination: "schengen",
    title: "Schengen / Europe short stay, means and insurance",
    summaryEn:
      "France publishes reference amounts for a short stay: €65 a day with a hotel booking, €32.50 with an attestation d'accueil, and €120 with no accommodation proof. Travel medical insurance of at least €30,000 is expected for the whole stay. Confirm the annex on the day you apply.",
    summaryUr:
      "فرانس میں ہوٹل کے ساتھ روزانہ 65 یورو، میزبان کے ساتھ 32.50 یورو، اور رہائش کے ثبوت کے بغیر 120 یورو کا حوالہ ہے۔ پورے سفر کی انشورنس کم از کم 30 ہزار یورو ہونی چاہیے۔ درخواست والے دن رقم دوبارہ دیکھ لیں۔",
    asOf: AS_OF,
    sources: [
      {
        title: "France-Visas",
        url: "https://france-visas.gouv.fr/en/web/france-visas/",
        asOf: AS_OF,
      },
    ],
  },
  {
    destination: "canada",
    title: "Canada visa, funds and ties",
    summaryEn:
      "For a Canadian study permit outside Quebec, IRCC sets a baseline living-expense figure of CA$22,895 a year in addition to tuition. For a visitor visa, show seasoned funds that match the trip length and clear ties back to Pakistan.",
    summaryUr:
      "کینیڈا کے اسٹڈی پرمٹ کے لیے فیس کے علاوہ سالانہ 22,895 کینیڈین ڈالر رہائش کا حوالہ ہے۔ وزیٹر ویزا کے لیے سفر کے مطابق بینک بیلنس اور پاکستان واپسی کے مضبوط ثبوت دکھائیں۔",
    asOf: AS_OF,
    sources: [
      {
        title: "IRCC: Visit Canada eligibility",
        url: "https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/eligibility.html",
        asOf: AS_OF,
      },
    ],
  },
  {
    destination: "usa",
    title: "USA visa, ties and trip funding",
    summaryEn:
      "The U.S. visitor route does not set a fixed daily bank balance. Consular officers look at strong home ties, consistent income or tax history, and credible funding for the stated itinerary.",
    summaryUr:
      "امریکی وزیٹر ویزا میں روزانہ کی کوئی مقرر سرکاری رقم نہیں۔ قونصلر افسر پاکستان سے مضبوط تعلق، باقاعدہ آمدن یا ٹیکس ریکارڈ، اور سفر کے مطابق قابلِ بھروسہ فنڈز دیکھتے ہیں۔",
    asOf: AS_OF,
    sources: [
      {
        title: "U.S. Department of State: Visitor Visa",
        url: "https://travel.state.gov/content/travel/en/us-visas/tourism-visit/visitor.html",
        asOf: AS_OF,
      },
    ],
  },
  {
    destination: "australia",
    title: "Australia visa, financial capacity",
    summaryEn:
      "Australia sets a student living-cost benchmark of A$29,710 a year on top of tuition and travel, and checks genuine access to seasoned funds for both study and visitor applications.",
    summaryUr:
      "آسٹریلیا کے طالب علم ویزا کے لیے فیس کے علاوہ سالانہ 29,710 آسٹریلوی ڈالر رہائش کا معیار ہے، اور وزٹ یا تعلیم دونوں میں بینک بیلنس کا اصل اور پرانا ہونا دیکھا جاتا ہے۔",
    asOf: AS_OF,
    sources: [
      {
        title: "Department of Home Affairs: Visa listing",
        url: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing",
        asOf: AS_OF,
      },
    ],
  },
  {
    destination: "uae-gulf",
    title: "UAE / Gulf visit visa",
    summaryEn:
      "UAE and Gulf visit applications typically verify passport validity, confirmed return travel, accommodation or host details, and accessible funds for the stay.",
    summaryUr:
      "یو اے ای اور خلیجی ممالک کے وزٹ ویزا میں پاسپورٹ کی میعاد، واپسی کا ٹکٹ، رہائش یا میزبان کی تفصیل، اور قیام کے لیے قابلِ رسائی رقم دیکھی جاتی ہے۔",
    asOf: AS_OF,
    sources: [
      {
        title: "UAE Government: Visit visas",
        url: "https://u.ae/en/information-and-services/visa-and-emirates-id/visit-visas",
        asOf: AS_OF,
      },
    ],
  },
  {
    destination: "other",
    title: "Other country visa, general readiness",
    summaryEn:
      "Verify the destination embassy's official checklist on the day you apply. Consistent identity numbers, an explained 28-day bank balance, and honest disclosure of any past refusal apply across routes.",
    summaryUr:
      "درخواست کے دن متعلقہ سفارت خانے کی سرکاری فہرست ضرور دیکھیں۔ ہر ملک میں نام و شناختی نمبر کی مطابقت، واضح بینک اسٹیٹمنٹ، اور پرانے انکار کا سچ لکھنا ضروری ہوتا ہے۔",
    asOf: AS_OF,
    sources: [],
  },
];

export function requirementsFor(destination: Destination): RequirementCard {
  return REQUIREMENTS.find((item) => item.destination === destination) ?? REQUIREMENTS[0];
}
