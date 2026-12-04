import {
  addDays,
  daysBetween,
  formatLong,
  formatMoney,
  formatPkr,
  normalizeDateISO,
  type Finding,
  type FundsView,
  type ParkingView,
  type ConsistencyView,
  type VisaFile,
} from "@/lib/domain";
import {
  levenshtein,
  normDigits,
  normName,
  normPassport,
  similarity,
} from "@/lib/levenshtein";
import {
  AUSTRALIA_REFERENCE,
  CANADA_REFERENCE,
  FRANCE_REFERENCE,
  OTHER_REFERENCE,
  UAE_GULF_REFERENCE,
  UK_STUDENT,
  USA_REFERENCE,
} from "@/lib/rules";

export interface ToolOutput<T> {
  findings: Finding[];
  summaryEn: string;
  summaryUr: string;
  data: T;
}

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

function balanceOn(
  opening: number,
  transactions: { date: string; balanceAfterPkr: number }[],
  day: string,
): number {
  let balance = opening;
  for (const tx of transactions) {
    if (tx.date <= day) balance = tx.balanceAfterPkr;
    else break;
  }
  return balance;
}

export function detectMoneyParking(file: VisaFile): ToolOutput<ParkingView | null> {
  const tool = "detect_money_parking";
  if (!file.bank) {
    const finding: Finding = {
      id: "missing-bank",
      tool,
      severity: "critical",
      titleEn: "No bank statement in the file",
      titleUr: "فائل میں بینک اسٹیٹمنٹ نہیں",
      detailEn:
        "The maintenance check needs a statement that shows the balance on every day of a 28-day window. There is no statement to read.",
      detailUr:
        "رقم کے قاعدے کے لیے ایسی اسٹیٹمنٹ چاہیے جس میں اٹھائیس دن کا بیلنس نظر آئے۔ فائل میں اسٹیٹمنٹ نہیں۔",
      fixEn: "Add a bank statement that covers at least the last 28 days, with the closing date within 31 days of the application.",
      fixUr: "کم از کم آخری اٹھائیس دن کی بینک اسٹیٹمنٹ لگائیں، اور اس کی آخری تاریخ درخواست سے اکتیس دن کے اندر ہو۔",
    };
    return {
      findings: [finding],
      summaryEn: "No bank statement was in the file.",
      summaryUr: "بینک اسٹیٹمنٹ فائل میں نہیں تھی۔",
      data: null,
    };
  }

  const bank = file.bank;
  const baseTransactions =
    bank.transactions.length >= 2 && bank.transactions[0].date > bank.transactions[bank.transactions.length - 1].date
      ? [...bank.transactions].reverse()
      : [...bank.transactions];
  const transactions = baseTransactions.sort((a, b) => a.date.localeCompare(b.date));
  const windowEnd = normalizeDateISO(bank.periodEnd) || bank.periodEnd;
  const hasValidEnd = /^\d{4}-\d{2}-\d{2}$/.test(windowEnd);
  const windowStart = hasValidEnd ? addDays(windowEnd, -(UK_STUDENT.heldDays - 1)) : windowEnd;
  let seasoned = Number.POSITIVE_INFINITY;
  if (hasValidEnd && /^\d{4}-\d{2}-\d{2}$/.test(windowStart) && windowStart <= windowEnd) {
    for (let day = windowStart; day <= windowEnd; day = addDays(day, 1)) {
      seasoned = Math.min(seasoned, balanceOn(bank.openingBalancePkr, transactions, day));
    }
  }
  if (!Number.isFinite(seasoned)) seasoned = bank.openingBalancePkr;

  const salaryCredits = transactions.filter(
    (tx) => tx.direction === "credit" && /salary|payroll|wage/i.test(tx.description),
  );
  const credits = transactions.filter((tx) => tx.direction === "credit");
  const typical = median((salaryCredits.length ? salaryCredits : credits).map((tx) => tx.amountPkr));

  const largeDeposits = credits
    .filter((tx) => {
      const largeByIncome = typical > 0 && tx.amountPkr >= typical * 2;
      const largeByBalance = bank.closingBalancePkr > 0 && tx.amountPkr >= bank.closingBalancePkr * 0.4;
      return largeByIncome || largeByBalance;
    })
    .map((tx) => ({
      date: tx.date,
      amountPkr: tx.amountPkr,
      description: tx.description,
      daysBeforeEnd: daysBetween(tx.date, windowEnd),
      insideWindow: hasValidEnd && tx.date >= windowStart && tx.date <= windowEnd,
    }));

  const findings: Finding[] = [];
  let unseasonedCount = 0;
  for (const [idx, deposit] of largeDeposits.entries()) {
    const cashLike = /cash|counter|third party|unknown|gift|family/i.test(deposit.description);
    const unexplained =
      cashLike || (/deposit/i.test(deposit.description) && !/salary|payroll/i.test(deposit.description));
    const taxNote = file.tax
      ? `Declared income for ${file.tax.taxYear} is ${formatPkr(file.tax.declaredAnnualIncomePkr)}, which does not explain this credit.`
      : "No tax return was in the file to explain where this credit came from.";
    const taxNoteUr = file.tax
      ? `ٹیکس گوشوارے میں ${file.tax.taxYear} کی آمدن ${formatPkr(file.tax.declaredAnnualIncomePkr)} ہے، جو اس جمع رقم کی وضاحت نہیں کرتی۔`
      : "فائل میں ٹیکس گوشوارہ نہیں، اس لیے اس رقم کا منبع واضح نہیں۔";

    if (deposit.insideWindow && unexplained) {
      const id = unseasonedCount === 0 ? "unseasoned-lump-sum" : `unseasoned-lump-sum-${deposit.date}-${idx}`;
      unseasonedCount += 1;
      findings.push({
        id,
        tool,
        severity: "critical",
        titleEn: "A large cash credit was not held for 28 days",
        titleUr: "بڑی نقد رقم اٹھائیس دن اکاؤنٹ میں نہیں رہی",
        detailEn: `On ${formatLong(deposit.date)} the account received ${formatPkr(deposit.amountPkr)} (${deposit.description}). The 28-day window on this statement runs from ${formatLong(windowStart)} to ${formatLong(windowEnd)}. The credit falls inside that window, so the higher balance was not held for the whole 28 days. The lowest balance in the window is ${formatPkr(seasoned)}. The usual monthly credit is about ${formatPkr(typical)}. ${taxNote}`,
        detailUr: `${formatLong(deposit.date)} کو اکاؤنٹ میں ${formatPkr(deposit.amountPkr)} آئے (${deposit.description})۔ اس اسٹیٹمنٹ کی اٹھائیس دن کی مدت ${formatLong(windowStart)} سے ${formatLong(windowEnd)} ہے۔ یہ رقم اسی مدت کے اندر آئی، اس لیے بڑا بیلنس پورے اٹھائیس دن نہیں رہا۔ اس مدت کا سب سے کم بیلنس ${formatPkr(seasoned)} ہے۔ معمول کی ماہانہ آمد ${formatPkr(typical)} کے قریب ہے۔ ${taxNoteUr}`,
        fixEn:
          "Do not rely on this credit. Keep the balance you actually need in the account for 28 days in a row, and attach a paper trail for any large credit: sale deed, gift deed, and the sender's own statement.",
        fixUr:
          "اس رقم پر انحصار نہ کریں۔ جتنی رقم درکار ہے اسے لگاتار اٹھائیس دن اکاؤنٹ میں رکھیں، اور بڑی رقم کا ثبوت لگائیں: فروخت کے کاغذات، گفٹ ڈیڈ، اور بھیجنے والے کی اپنی اسٹیٹمنٹ۔",
        evidence: `${deposit.date} ${formatPkr(deposit.amountPkr)} held ${deposit.daysBeforeEnd} days before statement end`,
      });
    } else if (deposit.insideWindow) {
      findings.push({
        id: `lump-inside-window-${deposit.date}`,
        tool,
        severity: "major",
        titleEn: "A large credit sits inside the 28-day window",
        titleUr: "بڑی رقم اٹھائیس دن کی مدت کے اندر آئی",
        detailEn: `${formatPkr(deposit.amountPkr)} on ${formatLong(deposit.date)} (${deposit.description}) arrived after ${formatLong(windowStart)}. The balance you rely on has to be there for every day of the 28-day window.`,
        detailUr: `${formatPkr(deposit.amountPkr)} ${formatLong(deposit.date)} کو آئے۔ یہ رقم ${formatLong(windowStart)} کے بعد کی ہے۔ جس رقم پر انحصار ہو، وہ اٹھائیس دن کے ہر دن موجود ہونی چاہیے۔`,
        fixEn: "Wait until that credit is old enough to sit inside a full 28-day window, then print a new statement.",
        fixUr: "جب یہ رقم پورے اٹھائیس دن پرانی ہو جائے، نئی اسٹیٹمنٹ نکالیں۔",
        evidence: deposit.description,
      });
    } else if (unexplained) {
      findings.push({
        id: `source-of-funds-${deposit.date}`,
        tool,
        severity: "major",
        titleEn: "A large credit needs a source",
        titleUr: "بڑی رقم کا منبع لکھنا ہے",
        detailEn: `${formatPkr(deposit.amountPkr)} on ${formatLong(deposit.date)} is large next to the usual monthly credit of ${formatPkr(typical)}, and the narration does not show a salary. ${taxNote}`,
        detailUr: `${formatLong(deposit.date)} کی ${formatPkr(deposit.amountPkr)} معمول کی ماہانہ آمد ${formatPkr(typical)} سے بہت بڑی ہے، اور اس پر تنخواہ نہیں لکھی۔ ${taxNoteUr}`,
        fixEn: "Add a short source-of-funds letter and the documents behind the credit.",
        fixUr: "رقم کہاں سے آئی، اس کا مختصر خط اور دستاویز لگائیں۔",
        evidence: deposit.description,
      });
    }
  }

  if (!findings.length) {
    findings.push({
      id: "no-lump-sum",
      tool,
      severity: "info",
      titleEn: "No lump-sum parking on this statement",
      titleUr: "اس اسٹیٹمنٹ پر اچانک بڑی رقم نہیں",
      detailEn: `Credits sit near the usual monthly figure of ${formatPkr(typical)}. The lowest balance from ${formatLong(windowStart)} to ${formatLong(windowEnd)} is ${formatPkr(seasoned)}. Closing balance is ${formatPkr(bank.closingBalancePkr)}.`,
      detailUr: `آمدنی معمول کی ماہانہ رقم ${formatPkr(typical)} کے قریب ہے۔ ${formatLong(windowStart)} سے ${formatLong(windowEnd)} تک سب سے کم بیلنس ${formatPkr(seasoned)} ہے۔ آخری بیلنس ${formatPkr(bank.closingBalancePkr)} ہے۔`,
      fixEn: "Keep the statement's closing date within 31 days of the day you apply.",
      fixUr: "درخواست والے دن اسٹیٹمنٹ کی آخری تاریخ اکتیس دن سے پرانی نہ ہو۔",
    });
  }

  return {
    findings,
    summaryEn: findings[0]?.titleEn ?? "Balance check finished.",
    summaryUr: findings[0]?.titleUr ?? "بیلنس کی جانچ مکمل۔",
    data: {
      closingBalancePkr: bank.closingBalancePkr,
      seasonedMinPkr: seasoned,
      windowStart,
      windowEnd,
      typicalMonthlyCreditPkr: typical,
      largeDeposits,
    },
  };
}

export function checkCrossDocumentConsistency(
  file: VisaFile,
): ToolOutput<ConsistencyView> {
  const tool = "check_cross_document_consistency";
  const findings: Finding[] = [];
  const pairs: ConsistencyView["pairs"] = [];
  const named = file.identities.filter((item) => normName(item.name));
  const anchor = named.find((item) => item.source === "cnic") ?? named[0];

  if (anchor) {
    for (const other of named) {
      if (other === anchor) continue;
      const left = normName(anchor.name);
      const right = normName(other.name);
      const distance = levenshtein(left, right);
      const score = similarity(left, right);
      pairs.push({
        field: "name",
        left: anchor.name,
        right: other.name,
        leftSource: anchor.source,
        rightSource: other.source,
        distance,
        similarity: Number(score.toFixed(3)),
        exact: distance === 0,
      });
    }
    const outliers = pairs.filter((pair) => pair.field === "name" && pair.distance >= 3);
    if (outliers.length) {
      const described = outliers
        .map(
          (pair) =>
            `${sourceLabel(pair.leftSource)} "${pair.left}" and ${sourceLabel(pair.rightSource)} "${pair.right}"`,
        )
        .join("; ");
      findings.push({
        id: "name-mismatch",
        tool,
        severity: "major",
        titleEn: "A name does not match the identity card",
        titleUr: "ایک نام شناختی کارڈ سے نہیں ملتا",
        detailEn: `Names are compared after lower-casing and removing punctuation. ${described}. A caseworker can treat a different spelling as a different person until you show it is you.`,
        detailUr: `شناختی کارڈ پر نام ${anchor.name} ہے۔ ایک اور کاغذ پر نام مختلف لکھا ہے۔ جب تک دونوں نام ایک جیسے نہ ہوں، فائل میں دو شخص معلوم ہوتے ہیں۔`,
        fixEn: "Have the odd document reissued with the name copied from the CNIC, including spaces.",
        fixUr: "جو دستاویز الگ ہے، اسے دوبارہ بنوائیں، نام بالکل شناختی کارڈ جیسا۔",
        evidence: described,
      });
    } else if (pairs.length) {
      findings.push({
        id: "names-consistent",
        tool,
        severity: "info",
        titleEn: "Names match across the file",
        titleUr: "فائل میں نام آپس میں ملتے ہیں",
        detailEn: `The widest name gap against ${anchor.name} is ${Math.max(...pairs.map((pair) => pair.distance))} character edits.`,
        detailUr: `${anchor.name} کے مقابلے میں ناموں کا سب سے بڑا فرق ${Math.max(...pairs.map((pair) => pair.distance))} حروف کا ہے۔`,
        fixEn: "Still read the original documents. This check only sees the text it was given.",
        fixUr: "اصل دستاویز پھر بھی خود پڑھ لیں۔ یہ جانچ صرف دیے گئے متن پر ہے۔",
      });
    }
  }

  const cnics = file.identities.filter((item) => item.cnic);
  const cnicNorms = [...new Set(cnics.map((item) => normDigits(item.cnic ?? "")))].filter(Boolean);
  if (cnicNorms.length > 1) {
    const [first, second] = cnicNorms;
    const distance = levenshtein(first, second);
    const described = cnics
      .map((item) => `${sourceLabel(item.source)}`)
      .join(", ");
    findings.push({
      id: "cnic-mismatch",
      tool,
      severity: "major",
      titleEn: "CNIC numbers do not match exactly",
      titleUr: "شناختی کارڈ نمبر حرف بہ حرف نہیں ملتے",
      detailEn: `Identity numbers have to match exactly. Levenshtein distance between ${first} and ${second} is ${distance}. A one-digit slip still fails. Seen on: ${described}.`,
        detailUr: `شناختی نمبر ہر کاغذ پر حرف بہ حرف ایک جیسا ہونا چاہیے۔ ${first} اور ${second} ایک ہندسے سے مختلف ہیں۔ اتنا فرق بھی فائل روک دیتا ہے۔`,
      fixEn: "Correct the document that carries the wrong number. Do not overwrite a digit by hand.",
      fixUr: "غلط نمبر والی دستاویز درست کروائیں۔ ہندسے کو ہاتھ سے نہ بدلیں۔",
      evidence: described,
    });
    pairs.push({
      field: "cnic",
      left: first,
      right: second,
      leftSource: "file",
      rightSource: "file",
      distance,
      similarity: Number(similarity(first, second).toFixed(3)),
      exact: false,
    });
  } else if (cnics.length >= 2) {
    findings.push({
      id: "cnic-consistent",
      tool,
      severity: "info",
      titleEn: "CNIC numbers match",
      titleUr: "شناختی کارڈ نمبر ملتے ہیں",
      detailEn: `Every CNIC in the file is ${cnics[0]?.cnic}.`,
      detailUr: `فائل میں ہر شناختی نمبر ${cnics[0]?.cnic} ہے۔`,
      fixEn: "No change needed on the number itself.",
      fixUr: "نمبر میں تبدیلی کی ضرورت نہیں۔",
    });
  }

  const passports = file.identities.filter((item) => item.passport);
  const passportNorms = [...new Set(passports.map((item) => normPassport(item.passport ?? "")))].filter(Boolean);
  if (passportNorms.length > 1) {
    findings.push({
      id: "passport-mismatch",
      tool,
      severity: "major",
      titleEn: "Passport numbers do not match",
      titleUr: "پاسپورٹ نمبر نہیں ملتے",
      detailEn: `The file quotes more than one passport number: ${passportNorms.join(", ")}. Distance ${levenshtein(passportNorms[0], passportNorms[1])}.`,
      detailUr: `فائل میں ایک سے زیادہ پاسپورٹ نمبر ہیں: ${passportNorms.join(", ")}.`,
      fixEn: "Use one passport throughout and correct any document that quotes another.",
      fixUr: "ایک ہی پاسپورٹ استعمال کریں، اور جہاں دوسرا نمبر لکھا ہے اسے درست کروائیں۔",
      evidence: passportNorms.join(" vs "),
    });
  }

  const salaryCredits =
    file.bank?.transactions.filter(
      (tx) => tx.direction === "credit" && /salary|payroll|wage/i.test(tx.description),
    ) ?? [];
  if (file.noc?.statedMonthlySalaryPkr && salaryCredits.length) {
    const typical = median(salaryCredits.map((tx) => tx.amountPkr));
    const gap = Math.abs(file.noc.statedMonthlySalaryPkr - typical) / typical;
    if (gap > 0.15) {
      findings.push({
        id: "noc-salary",
        tool,
        severity: "minor",
        titleEn: "The NOC salary does not match the credits",
        titleUr: "این او سی کی تنخواہ بینک سے نہیں ملتی",
        detailEn: `The NOC states ${formatPkr(file.noc.statedMonthlySalaryPkr)} a month. The statement shows salary credits of ${formatPkr(typical)}. The gap is ${Math.round(gap * 100)}%.`,
        detailUr: `این او سی پر ماہانہ تنخواہ ${formatPkr(file.noc.statedMonthlySalaryPkr)} ہے۔ بینک میں تنخواہ ${formatPkr(typical)} نظر آتی ہے۔ فرق ${Math.round(gap * 100)} فیصد ہے۔`,
        fixEn:
          "Ask the employer to state the salary that actually reaches the account, or to explain the difference (tax, provident fund, or a cash component) in one sentence.",
        fixUr:
          "آجر سے وہ تنخواہ لکھوائیں جو واقعی اکاؤنٹ میں آتی ہے، یا فرق کی وجہ ایک جملے میں لکھوائیں، جیسے ٹیکس یا فنڈ۔",
        evidence: `NOC ${file.noc.statedMonthlySalaryPkr} vs bank ${typical}`,
      });
    }
  }

  if (!findings.length) {
    findings.push({
      id: "nothing-to-compare",
      tool,
      severity: "info",
      titleEn: "Not enough documents to compare",
      titleUr: "موازنے کے لیے دستاویز کم ہیں",
      detailEn: "Add the CNIC next to the bank statement so the name and number can be checked.",
      detailUr: "شناختی کارڈ بینک اسٹیٹمنٹ کے ساتھ لگائیں تاکہ نام اور نمبر ملتے ہوں۔",
      fixEn: "Upload the CNIC and any letter that quotes your name.",
      fixUr: "شناختی کارڈ اور وہ خط اپ لوڈ کریں جس پر آپ کا نام ہو۔",
    });
  }

  return {
    findings,
    summaryEn: findings.find((item) => item.severity !== "info")?.titleEn ?? "Names and numbers are consistent.",
    summaryUr: findings.find((item) => item.severity !== "info")?.titleUr ?? "نام اور نمبر آپس میں ملتے ہیں۔",
    data: { pairs },
  };
}

function sourceLabel(source: string): string {
  const labels: Record<string, string> = {
    cnic: "CNIC",
    noc: "NOC",
    bank_statement: "bank statement",
    application: "application",
    tax: "tax return",
    refusal: "refusal letter",
    itinerary: "itinerary",
  };
  return labels[source] ?? "document";
}

function studentMonths(file: VisaFile): number {
  if (file.durationDays && file.durationDays < UK_STUDENT.maxMonths * 30) {
    return Math.max(1, Math.ceil(file.durationDays / 30));
  }
  return UK_STUDENT.maxMonths;
}

export function checkFundsAgainstSubsistence(
  file: VisaFile,
  asOf: string,
  seasonedPkr: number | null,
): ToolOutput<FundsView | null> {
  const tool = "check_funds_against_subsistence";
  if (!file.bank || seasonedPkr == null) {
    return {
      findings: [],
      summaryEn: "Funds were not calculated because there is no statement.",
      summaryUr: "اسٹیٹمنٹ نہ ہونے کی وجہ سے رقم کا حساب نہیں ہوا۔",
      data: null,
    };
  }

  const findings: Finding[] = [];
  let currency: FundsView["currency"] = "GBP";
  let living = 0;
  let tuitionOutstanding = 0;
  let required = 0;
  let fx = file.fx.pkrPerGbp;
  let fxLabel = `${file.fx.pkrPerGbp} PKR per GBP`;
  let ruleEn = "";
  let ruleUr = "";
  let partial = false;

  if (file.destination === "schengen") {
    currency = "EUR";
    fx = file.fx.pkrPerEur;
    fxLabel = `${file.fx.pkrPerEur} PKR per EUR`;
    const daily =
      file.accommodation === "host"
        ? FRANCE_REFERENCE.hostPerDayEur
        : file.accommodation === "hotel"
          ? FRANCE_REFERENCE.hotelPerDayEur
          : FRANCE_REFERENCE.nonePerDayEur;
    const days = file.durationDays ?? 0;
    if (!days) partial = true;
    living = daily * days;
    required = living;
    const stay = file.accommodation === "hotel" ? "a hotel booking" : file.accommodation === "host" ? "a host attestation" : "no accommodation proof";
    ruleEn = `France reference amount of €${daily} per day with ${stay}, for ${days || "an unknown number of"} days. ${FRANCE_REFERENCE.citation}`;
    ruleUr = `فرانس کے لیے روزانہ ${daily} یورو، ${days || "نامعلوم"} دن۔ یہ حوالہ رقم ہے، ضمانت نہیں۔ درخواست سے پہلے تازہ جدول دیکھ لیں۔`;
  } else if (file.destination === "uk-visitor") {
    const days = file.durationDays ?? 0;
    if (!days) partial = true;
    const daily = 100;
    living = daily * days;
    required = living;
    ruleEn = `UK visit. No tuition is added. The 28-day minimum balance is compared with a planning estimate of £${daily} a day for ${days || "an unknown number of"} days (£${living.toLocaleString("en-GB")}). This is not a published Home Office daily rate.`;
    ruleUr = `برطانیہ کی زیارت۔ فیس شامل نہیں۔ 28 دن کی کم ترین رقم کا موازنہ سفر کے اندازے سے ہے: روزانہ ${daily} پاؤنڈ، ${days || "نامعلوم"} دن، کل ${living.toLocaleString("en-GB")} پاؤنڈ۔ یہ سرکاری روزانہ شرح نہیں۔`;
  } else if (file.destination === "canada") {
    currency = "CAD";
    fx = file.fx.pkrPerCad ?? 205;
    fxLabel = `${fx} PKR per CAD`;
    const isStudy = Boolean(file.course || file.institution || file.tuitionTotalGbp != null);
    if (isStudy) {
      const days = file.durationDays;
      living =
        days && days < 365
          ? Math.round((CANADA_REFERENCE.livingYearCad * days) / 365)
          : CANADA_REFERENCE.livingYearCad;
      const unpaidGbp =
        file.tuitionTotalGbp != null ? Math.max(0, file.tuitionTotalGbp - (file.tuitionPaidGbp ?? 0)) : 0;
      tuitionOutstanding = Math.round(unpaidGbp * (file.fx.pkrPerGbp / fx));
      required = living + tuitionOutstanding;
      ruleEn = `${CANADA_REFERENCE.citation} Living benchmark: ${formatMoney("CAD", living)}. Stated unpaid tuition: ${formatMoney("CAD", tuitionOutstanding)}${unpaidGbp > 0 ? " (converted from GBP at the illustrative cross-rate)" : ""}.`;
      ruleUr = `کینیڈا اسٹڈی پرمٹ کا معیار: رہائش ${formatMoney("CAD", living)} اور باقی فیس ${formatMoney("CAD", tuitionOutstanding)}۔ درخواست سے پہلے تازہ آئی آر سی سی جدول دیکھ لیں۔`;
    } else {
      const days = file.durationDays ?? 0;
      if (!days) partial = true;
      living = CANADA_REFERENCE.visitPerDayCad * days;
      required = living;
      ruleEn = `Canada visit. Planning estimate of CA$${CANADA_REFERENCE.visitPerDayCad} a day for ${days || "an unknown number of"} days (${formatMoney("CAD", living)}). ${CANADA_REFERENCE.citation}`;
      ruleUr = `کینیڈا وزیٹر۔ سفر کا اندازہ روزانہ ${CANADA_REFERENCE.visitPerDayCad} کینیڈین ڈالر، ${days || "نامعلوم"} دن، کل ${formatMoney("CAD", living)}۔`;
    }
  } else if (file.destination === "australia") {
    currency = "AUD";
    fx = file.fx.pkrPerAud ?? 185;
    fxLabel = `${fx} PKR per AUD`;
    const isStudy = Boolean(file.course || file.institution || file.tuitionTotalGbp != null);
    if (isStudy) {
      living = AUSTRALIA_REFERENCE.livingYearAud;
      const unpaidGbp =
        file.tuitionTotalGbp != null ? Math.max(0, file.tuitionTotalGbp - (file.tuitionPaidGbp ?? 0)) : 0;
      tuitionOutstanding = Math.round(unpaidGbp * (file.fx.pkrPerGbp / fx));
      required = living + tuitionOutstanding;
      ruleEn = `${AUSTRALIA_REFERENCE.citation} Living benchmark: ${formatMoney("AUD", living)}. Stated unpaid tuition: ${formatMoney("AUD", tuitionOutstanding)}${unpaidGbp > 0 ? " (converted from GBP at the illustrative cross-rate)" : ""}.`;
      ruleUr = `آسٹریلیا اسٹوڈنٹ ویزا معیار: رہائش ${formatMoney("AUD", living)} اور باقی فیس ${formatMoney("AUD", tuitionOutstanding)}۔`;
    } else {
      const days = file.durationDays ?? 0;
      if (!days) partial = true;
      living = AUSTRALIA_REFERENCE.visitPerDayAud * days;
      required = living;
      ruleEn = `Australia visit. Planning estimate of A$${AUSTRALIA_REFERENCE.visitPerDayAud} a day for ${days || "an unknown number of"} days (${formatMoney("AUD", living)}). ${AUSTRALIA_REFERENCE.citation}`;
      ruleUr = `آسٹریلیا وزیٹر۔ سفر کا اندازہ روزانہ ${AUSTRALIA_REFERENCE.visitPerDayAud} آسٹریلوی ڈالر، ${days || "نامعلوم"} دن، کل ${formatMoney("AUD", living)}۔`;
    }
  } else if (file.destination === "usa") {
    currency = "USD";
    fx = file.fx.pkrPerUsd ?? 280;
    fxLabel = `${fx} PKR per USD`;
    const days = file.durationDays ?? 0;
    if (!days) partial = true;
    living = USA_REFERENCE.visitPerDayUsd * days;
    required = living;
    ruleEn = `USA visit. Planning estimate of US$${USA_REFERENCE.visitPerDayUsd} a day for ${days || "an unknown number of"} days (${formatMoney("USD", living)}). ${USA_REFERENCE.citation}`;
    ruleUr = `امریکہ ویزا۔ سفر کا اندازہ روزانہ ${USA_REFERENCE.visitPerDayUsd} امریکی ڈالر، ${days || "نامعلوم"} دن۔ یہ صرف منصوبہ بندی کا اندازہ ہے، کوئی سرکاری روزانہ شرح نہیں۔`;
  } else if (file.destination === "uae-gulf") {
    currency = "AED";
    fx = file.fx.pkrPerAed ?? 76;
    fxLabel = `${fx} PKR per AED`;
    const days = file.durationDays ?? 0;
    if (!days) partial = true;
    living = UAE_GULF_REFERENCE.visitPerDayAed * days;
    required = living;
    ruleEn = `UAE / Gulf visit. Planning estimate of AED ${UAE_GULF_REFERENCE.visitPerDayAed} a day for ${days || "an unknown number of"} days (${formatMoney("AED", living)}). ${UAE_GULF_REFERENCE.citation}`;
    ruleUr = `یو اے ای / خلیج ویزا۔ سفر کا اندازہ روزانہ ${UAE_GULF_REFERENCE.visitPerDayAed} درہم، ${days || "نامعلوم"} دن، کل ${formatMoney("AED", living)}۔`;
  } else if (file.destination === "other") {
    currency = "USD";
    fx = file.fx.pkrPerUsd ?? 280;
    fxLabel = `${fx} PKR per USD`;
    const days = file.durationDays ?? 0;
    if (!days) partial = true;
    living = OTHER_REFERENCE.visitPerDayUsd * days;
    required = living;
    ruleEn = `Other country visa. Planning estimate of US$${OTHER_REFERENCE.visitPerDayUsd} a day for ${days || "an unknown number of"} days (${formatMoney("USD", living)}). ${OTHER_REFERENCE.citation}`;
    ruleUr = `دیگر ملک کا ویزا۔ سفر کا اندازہ روزانہ ${OTHER_REFERENCE.visitPerDayUsd} امریکی ڈالر، ${days || "نامعلوم"} دن۔ متعلقہ سفارت خانے کا قاعدہ ضرور دیکھیں۔`;
  } else {
    const monthly =
      file.studyLocation === "london"
        ? UK_STUDENT.londonMonthlyGbp
        : UK_STUDENT.outsideLondonMonthlyGbp;
    const months = studentMonths(file);
    living = monthly * months;
    if (file.tuitionTotalGbp == null) {
      partial = true;
      tuitionOutstanding = 0;
      findings.push({
        id: "tuition-unknown",
        tool,
        severity: "major",
        titleEn: "Outstanding tuition is not in the file",
        titleUr: "باقی فیس فائل میں نہیں",
        detailEn:
          "A Student application must show any unpaid course fees from the CAS, on top of living costs. This file does not say what is still unpaid, so the total is only the living-cost part.",
        detailUr:
          "طالب علم کی درخواست میں رہائش کے ساتھ وہ فیس بھی چاہیے جو ابھی ادا نہیں ہوئی۔ فائل میں باقی فیس نہیں لکھی، اس لیے یہ کل صرف رہائش کا ہے۔",
        fixEn: "Add the CAS figure for fees already paid and fees still due.",
        fixUr: "سی اے ایس پر لکھی ادا شدہ اور باقی فیس شامل کریں۔",
      });
    } else {
      tuitionOutstanding = Math.max(0, file.tuitionTotalGbp - (file.tuitionPaidGbp ?? 0));
    }
    required = living + tuitionOutstanding;
    const where = file.studyLocation === "london" ? "in London" : "outside London";
    ruleEn = `${UK_STUDENT.citation} Living costs ${where}: £${monthly} × ${months} months = £${living.toLocaleString("en-GB")}. Outstanding tuition: £${tuitionOutstanding.toLocaleString("en-GB")}.`;
    ruleUr = `برطانیہ میں رہائش ${where === "in London" ? "لندن میں" : "لندن سے باہر"}: ${monthly} پاؤنڈ ضرب ${months} مہینے، یعنی ${living.toLocaleString("en-GB")} پاؤنڈ۔ باقی فیس ${tuitionOutstanding.toLocaleString("en-GB")} پاؤنڈ۔ 30 نومبر 2026 کے بعد کی شرح۔`;
  }

  const closingForeign = file.bank.closingBalancePkr / fx;
  const seasonedForeign = seasonedPkr / fx;
  const shortfall = Math.max(0, required - seasonedForeign);
  const age = daysBetween(file.bank.periodEnd, asOf);

  if (age > UK_STUDENT.statementMaxAgeDays) {
    findings.push({
      id: "statement-stale",
      tool,
      severity: "major",
      titleEn: "The statement is older than 31 days",
      titleUr: "اسٹیٹمنٹ اکتیس دن سے پرانی ہے",
      detailEn: `The statement ends on ${formatLong(file.bank.periodEnd)}, which is ${age} days before ${formatLong(asOf)}. The end of the 28-day period has to fall within 31 days of the application.`,
      detailUr: `اسٹیٹمنٹ ${formatLong(file.bank.periodEnd)} کو ختم ہوتی ہے، جو ${formatLong(asOf)} سے ${age} دن پہلے ہے۔ اٹھائیس دن کی مدت کی آخری تاریخ درخواست کے اکتیس دن کے اندر ہونی چاہیے۔`,
      fixEn: "Print a fresh statement and apply while it is still inside 31 days.",
      fixUr: "نئی اسٹیٹمنٹ نکالیں اور اس وقت درخواست دیں جب وہ اکتیس دن کے اندر ہو۔",
      evidence: `${age} days`,
    });
  }

  if (!partial && shortfall > 0) {
    const ratio = required > 0 ? shortfall / required : 1;
    const isStudentCase =
      file.destination === "uk-student" ||
      ((file.destination === "canada" || file.destination === "australia") &&
        Boolean(file.course || file.institution || file.tuitionTotalGbp != null));
    const isVisitRoute = !isStudentCase;
    findings.push({
      id: "funds-shortfall",
      tool,
      severity: ratio > 0.2 ? "critical" : "major",
      titleEn: "The 28-day balance is below the requirement",
      titleUr: "اٹھائیس دن والا بیلنس مطلوبہ رقم سے کم ہے",
      detailEn: `The check uses the lowest balance in the 28-day window, not the closing balance. Required ${formatMoney(currency, required)}. Seasoned funds ${formatMoney(currency, seasonedForeign)} (${formatPkr(seasonedPkr)}). Closing balance ${formatMoney(currency, closingForeign)} (${formatPkr(file.bank.closingBalancePkr)}). Shortfall about ${formatMoney(currency, shortfall)} at ${fxLabel}, dated ${file.fx.asOf}. ${file.fx.note}`,
      detailUr: `حساب آخری بیلنس سے نہیں، اٹھائیس دن کے سب سے کم بیلنس سے ہوتا ہے۔ مطلوب ${formatMoney(currency, required)}۔ اٹھائیس دن والی رقم ${formatMoney(currency, seasonedForeign)} (${formatPkr(seasonedPkr)})۔ آخری بیلنس ${formatMoney(currency, closingForeign)}۔ کمی تقریباً ${formatMoney(currency, shortfall)}۔ شرح ${fxLabel}، تاریخ ${file.fx.asOf}۔ یہ شرح صرف اندازہ ہے، بینک کی شرح درخواست والے دن دیکھیں۔`,
      fixEn:
        isVisitRoute
          ? "Keep the 28-day minimum high enough for the trip, or shorten the trip so it matches the money you can show."
          : "Show a seasoned balance that covers the full requirement, or reduce what is unpaid (a tuition receipt) so the requirement falls to the money you can prove.",
      fixUr:
        isVisitRoute
          ? "28 دن کی کم ترین رقم سفر کے لیے کافی رکھیں، یا سفر چھوٹا کریں۔"
          : "پوری مطلوبہ رقم اٹھائیس دن اکاؤنٹ میں رکھیں، یا فیس کی رسید سے باقی فیس کم کروائیں تاکہ جتنی رقم ثابت ہو سکے اتنا ہی مطالبہ رہے۔",
      evidence: `shortfall ${Math.round(shortfall)} ${currency}`,
    });
  } else if (partial && !findings.some((item) => item.id === "tuition-unknown")) {
    findings.push({
      id: "funds-partial",
      tool,
      severity: "info",
      titleEn: "28-day seasoned balance checked (trip duration not stated)",
      titleUr: "اٹھائیس دن والا بیلنس دیکھ لیا گیا (سفر کے دن درج نہیں)",
      detailEn: `The trip duration was not stated in the papers, so no daily total was assumed. Lowest balance in the 28-day window is ${formatMoney(currency, seasonedForeign)} (${formatPkr(seasonedPkr)}), closing balance ${formatMoney(currency, closingForeign)} at ${fxLabel} on ${file.fx.asOf}.`,
      detailUr: `فائل میں سفر کے دن درج نہیں تھے اس لیے کل اندازہ نہیں لگایا گیا۔ اٹھائیس دن کی مدت میں کم ترین بیلنس ${formatMoney(currency, seasonedForeign)} (${formatPkr(seasonedPkr)}) اور آخری بیلنس ${formatMoney(currency, closingForeign)} ہے۔`,
      fixEn: "Confirm the exact trip length and check the destination's official funds rule before applying.",
      fixUr: "درخواست سے پہلے سفر کے دن اور متعلقہ ملک کا سرکاری مالی قاعدہ ضرور دیکھ لیں۔",
    });
  } else if (!findings.some((item) => item.id === "tuition-unknown")) {
    findings.push({
      id: "funds-ok",
      tool,
      severity: "info",
      titleEn: "Seasoned funds cover this reference amount",
      titleUr: "اٹھائیس دن والی رقم اس حوالہ رقم سے زیادہ ہے",
      detailEn: `Required ${formatMoney(currency, required)}. Lowest balance in the window ${formatMoney(currency, seasonedForeign)} (${formatPkr(seasonedPkr)}). Closing ${formatMoney(currency, closingForeign)}. Rate ${fxLabel} on ${file.fx.asOf}. ${file.fx.note}`,
      detailUr: `مطلوب ${formatMoney(currency, required)}۔ مدت کا کم ترین بیلنس ${formatMoney(currency, seasonedForeign)}۔ آخری بیلنس ${formatMoney(currency, closingForeign)}۔ شرح ${fxLabel}۔ یہ ضمانت نہیں، حوالہ رقم ہے۔`,
      fixEn: "Re-check the rate and the rule on the morning you apply.",
      fixUr: "جس صبح درخواست دیں، شرح اور قاعدہ دوبارہ دیکھ لیں۔",
    });
  }

  if (file.destination === "schengen" && !file.insuranceInFile) {
    findings.push({
      id: "insurance-missing",
      tool,
      severity: "minor",
      titleEn: "Travel medical insurance is not in the file",
      titleUr: "سفری طبی بیمہ فائل میں نہیں",
      detailEn: `France expects insurance for the whole stay, including repatriation, with cover of at least €${FRANCE_REFERENCE.insuranceMinimumEur.toLocaleString("en-GB")}. No insurance certificate was uploaded.`,
      detailUr: `فرانس کے لیے پورے سفر کا طبی بیمہ چاہیے، واپسی کے اخراجات سمیت، کم از کم ${FRANCE_REFERENCE.insuranceMinimumEur.toLocaleString("en-GB")} یورو۔ سرٹیفکیٹ فائل میں نہیں۔`,
      fixEn: "Buy a policy that matches the travel dates exactly and add the certificate.",
      fixUr: "سفر کی انہی تاریخوں کا بیمہ لیں اور سرٹیفکیٹ فائل میں رکھیں۔",
    });
  }

  const view: FundsView = {
    ruleEn,
    ruleUr,
    currency,
    required,
    living,
    tuitionOutstanding,
    seasonedForeign,
    closingForeign,
    shortfallForeign: shortfall,
    seasonedPkr,
    closingPkr: file.bank.closingBalancePkr,
    fx,
    fxLabel,
    statementAgeDays: age,
    partial,
  };

  return {
    findings,
    summaryEn: findings.find((item) => item.severity !== "info")?.titleEn ?? "Funds cover the reference amount.",
    summaryUr: findings.find((item) => item.severity !== "info")?.titleUr ?? "رقم حوالہ رقم سے زیادہ ہے۔",
    data: view,
  };
}

interface ClauseRule {
  id: string;
  test: RegExp;
  severity: Finding["severity"];
  titleEn: string;
  titleUr: string;
  detailEn: string;
  detailUr: string;
  fixEn: string;
  fixUr: string;
}

const CLAUSES: ClauseRule[] = [
  {
    id: "refusal-deception",
    test: /deception|false representation|320\s*\(7a\)|v\s*3\.6/i,
    severity: "critical",
    titleEn: "The old refusal alleges deception",
    titleUr: "پرانا انکار دھوکے کا الزام لگاتا ہے",
    detailEn:
      "A refusal that mentions deception or false representation is more serious than a funds refusal. A later application has to face it directly. Hiding it can make the next decision worse.",
    detailUr:
      "جس انکار میں دھوکا یا غلط بیان لکھا ہو، وہ صرف رقم والے انکار سے سنگین ہے۔ اگلی درخواست میں اس کا سامنا کرنا ہے۔ چھپانے سے اگلا فیصلہ مزید سخت ہو سکتا ہے۔",
    fixEn: "Take advice before you reapply. Do not omit the refusal, and do not send a letter that quarrels with the finding without evidence.",
    fixUr: "دوبارہ درخواست سے پہلے مشورہ کر لیں۔ انکار چھپائیں نہیں، اور بغیر ثبوت کے اس سے جھگڑا نہ کریں۔",
  },
  {
    id: "refusal-v42",
    test: /v\s*4\.2|appendix v|genuine visitor/i,
    severity: "major",
    titleEn: "A previous visitor refusal has to be answered",
    titleUr: "پرانے وزیٹر انکار کا جواب دینا ہے",
    detailEn:
      "Appendix V paragraph V 4.2 is the visitor rule about being a genuine visitor and having enough funds for the visit. A later student or work application does not erase it. Leaving the refusal out can be treated as failing to disclose.",
    detailUr:
      "وی 4.2 وزیٹر کا وہ قاعدہ ہے جس میں واپسی اور فنڈز دیکھے جاتے ہیں۔ بعد کی طالب علم درخواست اس انکار کو ختم نہیں کرتی۔ انکار چھپانا عدم انکشاف بن سکتا ہے۔",
    fixEn:
      "Attach the refusal letter. In the cover letter, say what has changed: the new purpose, the CAS or invitation, and a funds trail that answers the old doubt.",
    fixUr:
      "انکار کا خط ساتھ لگائیں۔ کور لیٹر میں لکھیں کہ اب کیا بدل گیا ہے: نیا مقصد، داخلے کا خط، اور فنڈز کا وہ ریکارڈ جو پرانے شبہے کا جواب دے۔",
  },
  {
    id: "refusal-finance-28",
    test: /28[\s-]*day|appendix finance|maintenance requirement|funds were not held/i,
    severity: "major",
    titleEn: "The old refusal turned on funds being held",
    titleUr: "پرانا انکار رقم کے ریکارڈ پر تھا",
    detailEn:
      "The earlier decision says the money was not shown in the way Appendix Finance expects, usually 28 consecutive days. The new statement has to meet that test, not merely show a larger closing balance.",
    detailUr:
      "پرانے فیصلے میں رقم اس طرح ثابت نہیں ہوئی جیسا مالیات کا ضمیمہ مانگتا ہے، عموماً لگاتار اٹھائیس دن۔ نئی اسٹیٹمنٹ میں یہ شرط پوری ہونی چاہیے، صرف بڑا اختتامی بیلنس کافی نہیں۔",
    fixEn: "Wait out a clean 28-day window and point the caseworker at the dates.",
    fixUr: "صاف اٹھائیس دن گزرنے دیں، اور خط میں تاریخیں لکھ دیں۔",
  },
  {
    id: "refusal-student",
    test: /245zv|appendix student|st\s*12/i,
    severity: "major",
    titleEn: "A previous student refusal is still on the record",
    titleUr: "پہلے طالب علم انکار کا ریکارڈ باقی ہے",
    detailEn:
      "The file quotes a student-route refusal. The new application should answer the paragraph that was used, with the CAS and the funds, and should not copy the old story.",
    detailUr:
      "فائل میں طالب علم ویزا کا پرانا انکار ہے۔ نئی درخواست میں اسی پیراگراف کا جواب دیں، داخلے کے خط اور فنڈز کے ساتھ۔",
    fixEn: "Quote the paragraph, then show the document that now answers it.",
    fixUr: "پیراگراف لکھیں، پھر وہ دستاویز دکھائیں جو اب اس کا جواب ہے۔",
  },
  {
    id: "refusal-schengen",
    test: /means of subsistence|article 32|purpose and conditions|justification for the purpose/i,
    severity: "major",
    titleEn: "A previous Schengen refusal needs an answer",
    titleUr: "پرانے شینگن انکار کا جواب چاہیے",
    detailEn:
      "Schengen refusals under the Visa Code often say the purpose was not justified or the means of subsistence were not shown. A new file should change the evidence, not only the covering letter.",
    detailUr:
      "شینگن انکار اکثر یہ کہتا ہے کہ سفر کا مقصد واضح نہیں تھا یا خرچ کا ثبوت نہیں تھا۔ نئی فائل میں ثبوت بدلیں، صرف خط نہیں۔",
    fixEn: "Attach the refusal, the new itinerary, insurance, and the bank evidence together.",
    fixUr: "انکار، نیا سفرنامہ، بیمہ، اور بینک کا ثبوت اکٹھے لگائیں۔",
  },
];

export function mapRefusalClauses(file: VisaFile): ToolOutput<{ matched: string[] }> {
  const tool = "map_refusal_clauses";
  if (!file.refusal) {
    return {
      findings: [
        {
          id: "no-refusal-on-file",
          tool,
          severity: "info",
          titleEn: "No refusal letter in the file",
          titleUr: "فائل میں انکار کا خط نہیں",
          detailEn:
            "Nothing in this upload is a refusal decision. If you have ever been refused a visa, you still have to disclose it. A missing letter is not the same as a clean history.",
          detailUr:
            "اس اپ لوڈ میں انکار کا فیصلہ نہیں۔ اگر کبھی ویزا مسترد ہوا ہو تو بتانا ضروری ہے۔ خط کا نہ ہونا یہ نہیں کہ ریکارڈ صاف ہے۔",
          fixEn: "If a refusal exists, add the letter. If none exists, say so honestly in the form.",
          fixUr: "اگر انکار ہوا ہو تو خط لگائیں۔ اگر کبھی نہیں ہوا تو فارم میں سچ لکھیں۔",
        },
      ],
      summaryEn: "No refusal letter was in the file.",
      summaryUr: "انکار کا خط فائل میں نہیں تھا۔",
      data: { matched: [] },
    };
  }

  const haystack = `${file.refusal.quotedClauses.join(" ")} ${file.refusal.excerpt} ${file.refusal.route}`;
  const matched = CLAUSES.filter((clause) => clause.test.test(haystack));
  const findings: Finding[] = [];
  const deniesHistory =
    file.statesNoPreviousRefusal === true ||
    /no (prior|previous|earlier) (visa )?refusals?|never been refused|have not been refused|no refusal history/i.test(
      `${file.purpose} ${file.destinationDetail}`,
    );
  if (deniesHistory) {
    findings.push({
      id: "refusal-contradicted",
      tool,
      severity: "critical",
      titleEn: "The visit plan denies a refusal that is in the file",
      titleUr: "سفر کے منصوبے میں انکار چھپا ہوا ہے",
      detailEn: `The visit plan says there were no prior refusals. ${file.refusal.authority} refused a ${file.refusal.route} application on ${formatLong(file.refusal.date)}. Those two cannot both be true.`,
      detailUr: `سفر کے منصوبے میں لکھا ہے کہ پہلے انکار نہیں ہوا۔ ${formatLong(file.refusal.date)} کو ${file.refusal.authority} نے درخواست مسترد کی تھی۔ دونوں باتیں ایک ساتھ درست نہیں۔`,
      fixEn: "Tell the truth about the refusal in the form and the visit plan, and attach the refusal letter.",
      fixUr: "فارم اور سفر کے منصوبے میں انکار سچ لکھیں، اور انکار کا خط ساتھ لگائیں۔",
      evidence: file.refusal.date,
    });
  }
  findings.push(...matched.map((clause) => ({
    id: clause.id,
    tool,
    severity: clause.severity,
    titleEn: clause.titleEn,
    titleUr: clause.titleUr,
    detailEn: `${file.refusal?.authority} refused a ${file.refusal?.route} application on ${formatLong(file.refusal?.date ?? "")}. ${clause.detailEn} Quoted text: ${file.refusal?.excerpt}`,
    detailUr: `${formatLong(file.refusal?.date ?? "")} کو ${file.refusal?.authority} نے ${file.refusal?.route} درخواست مسترد کی۔ ${clause.detailUr}`,
    fixEn: clause.fixEn,
    fixUr: clause.fixUr,
    evidence: file.refusal?.quotedClauses.join("; "),
  })));

  if (!findings.length) {
    findings.push({
      id: "refusal-unmapped",
      tool,
      severity: "major",
      titleEn: "A refusal is in the file but the clause was not recognised",
      titleUr: "انکار تو ہے، مگر شق پہچانی نہیں گئی",
      detailEn: `Read this decision yourself. Date ${formatLong(file.refusal.date)}, ${file.refusal.authority}, route ${file.refusal.route}. Excerpt: ${file.refusal.excerpt}`,
      detailUr: `یہ فیصلہ خود پڑھیں۔ تاریخ ${formatLong(file.refusal.date)}، ${file.refusal.authority}۔`,
      fixEn: "Quote the paragraph in your cover letter and answer that paragraph with a document.",
      fixUr: "کور لیٹر میں وہ پیراگراف لکھیں اور اس کا جواب کسی دستاویز سے دیں۔",
      evidence: file.refusal.excerpt.slice(0, 240),
    });
  }

  return {
    findings,
    summaryEn: findings[0]?.titleEn ?? "Refusal mapped.",
    summaryUr: findings[0]?.titleUr ?? "انکار کی شق مل گئی۔",
    data: { matched: findings.map((finding) => finding.id) },
  };
}

export interface ToolBundle {
  parking: ToolOutput<ParkingView | null>;
  consistency: ToolOutput<ConsistencyView>;
  funds: ToolOutput<FundsView | null>;
  refusal: ToolOutput<{ matched: string[] }>;
  findings: Finding[];
}

export function runTools(file: VisaFile, asOf: string): ToolBundle {
  const parking = detectMoneyParking(file);
  const consistency = checkCrossDocumentConsistency(file);
  const funds = checkFundsAgainstSubsistence(file, asOf, parking.data?.seasonedMinPkr ?? null);
  const refusal = mapRefusalClauses(file);
  const findings = [
    ...parking.findings,
    ...funds.findings,
    ...consistency.findings,
    ...refusal.findings,
  ];
  return { parking, consistency, funds, refusal, findings };
}
