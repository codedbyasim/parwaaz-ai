/**
 * Figures a caseworker would look up. Confirm them on the day of application.
 *
 * UK Student maintenance, for applications on or after 30 November 2026:
 * London £1,570 per month, outside London £1,203 per month, up to 9 months,
 * plus outstanding course fees on the CAS. Funds held for 28 consecutive days.
 * The end of that period must be within 31 days of the online application.
 * Source: gov.uk/student-visa/money and Appendix Student ST 12.3.
 *
 * France reference amounts for sufficient means (Schengen border practice):
 * €65 per day with a hotel booking, €32.50 with an attestation d'accueil,
 * €120 with no proof of accommodation. Medical insurance of at least €30,000
 * is expected for the whole stay. Source: france-visas.gouv.fr and the
 * European Commission reference-amounts table.
 */

export const UK_STUDENT = {
  londonMonthlyGbp: 1570,
  outsideLondonMonthlyGbp: 1203,
  maxMonths: 9,
  heldDays: 28,
  statementMaxAgeDays: 31,
  effectiveFrom: "2026-11-30",
  citation:
    "Appendix Student ST 12.3 and the maintenance amounts published for applications from 30 November 2026.",
} as const;

export const FRANCE_REFERENCE = {
  hotelPerDayEur: 65,
  hostPerDayEur: 32.5,
  nonePerDayEur: 120,
  insuranceMinimumEur: 30_000,
  citation:
    "France reference amounts: €65/day with a hotel booking, €32.50/day with an attestation d'accueil, €120/day with no accommodation proof. Confirm the current annex before you apply.",
} as const;

export const CANADA_REFERENCE = {
  livingYearCad: 22895,
  visitPerDayCad: 100,
  citation:
    "IRCC study-permit living-expense benchmark (CA$22,895/year outside Quebec) or CA$100/day planning estimate for visits. Confirm the current IRCC table before you apply.",
} as const;

export const AUSTRALIA_REFERENCE = {
  livingYearAud: 29710,
  visitPerDayAud: 120,
  citation:
    "Department of Home Affairs student living-cost benchmark (A$29,710/year) or A$120/day planning estimate for visits. Confirm the current Home Affairs requirement before you apply.",
} as const;

export const USA_REFERENCE = {
  visitPerDayUsd: 120,
  citation:
    "Planning estimate of US$120/day for a visit. The U.S. Department of State does not publish a fixed statutory daily bank-balance formula for B1/B2 visitors.",
} as const;

export const UAE_GULF_REFERENCE = {
  visitPerDayAed: 300,
  citation:
    "Planning estimate of AED 300/day for a UAE / Gulf visit. Confirm current sponsor or mission requirements before you apply.",
} as const;

export const OTHER_REFERENCE = {
  visitPerDayUsd: 100,
  citation:
    "General planning estimate of US$100/day. Confirm the destination embassy's published financial threshold before you apply.",
} as const;

export const FX_NOTE =
  "Illustrative rate for this audit, not a bank selling rate. Confirm the rate on the day you pay and the day you apply.";
