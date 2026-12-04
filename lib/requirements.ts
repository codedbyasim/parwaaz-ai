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
    title: "France short stay, means and insurance",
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
];

export function requirementsFor(destination: Destination): RequirementCard {
  return REQUIREMENTS.find((item) => item.destination === destination) ?? REQUIREMENTS[0];
}
