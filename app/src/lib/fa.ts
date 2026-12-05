// Persian formatting helpers: digits, Jalali dates, relative time.

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

export function faNum(input: number | string): string {
  return String(input).replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);
}

/** Persian or Arabic digits → Latin digits (for inputs like national ID and phone). */
export function toLatinDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

/** Number with the Persian thousands separator «٬». */
export function faNumber(n: number, digits = 0): string {
  const fixed = n.toFixed(digits);
  const [int, dec] = fixed.split(".");
  const withSep = int.replace(/\B(?=(\d{3})+(?!\d))/g, "٬");
  return faNum(dec ? `${withSep}٫${dec}` : withSep);
}

export function faPercent(n: number): string {
  return `${faNum(Math.round(n))}٪`;
}

// ───── dates ─────
// The prototype computes everything relative to "today", so seeded data never goes stale.
export const DAY = 24 * 60 * 60 * 1000;

export function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function dayOffset(offset: number, hours = 9, minutes = 0): Date {
  const d = startOfToday();
  d.setDate(d.getDate() + offset);
  d.setHours(hours, minutes, 0, 0);
  return d;
}

export function daysBetween(a: Date | number, b: Date | number): number {
  const da = new Date(a);
  const db = new Date(b);
  da.setHours(0, 0, 0, 0);
  db.setHours(0, 0, 0, 0);
  return Math.round((db.getTime() - da.getTime()) / DAY);
}

const fmtLong = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "long", year: "numeric" });
const fmtDayMonth = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "long" });
const fmtWeekday = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { weekday: "long" });
const fmtTime = new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit", hour12: false });
const fmtParts = new Intl.DateTimeFormat("en-u-ca-persian-nu-latn", { day: "numeric", month: "numeric", year: "numeric" });
const fmtMonthName = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { month: "long" });

/** «۱۱ آذر ۱۴۰۵» */
export function faDate(d: Date | number): string {
  return fmtLong.format(new Date(d));
}
/** «۱۱ آذر» */
export function faDayMonth(d: Date | number): string {
  return fmtDayMonth.format(new Date(d));
}
export function faWeekday(d: Date | number): string {
  return fmtWeekday.format(new Date(d));
}
export function faTime(d: Date | number): string {
  return fmtTime.format(new Date(d));
}
/** «۱۴۰۵/۰۹/۱۱» */
export function faNumericDate(d: Date | number): string {
  const p = jalaliParts(d);
  return faNum(`${p.year}/${String(p.month).padStart(2, "0")}/${String(p.day).padStart(2, "0")}`);
}
export function faMonthName(d: Date | number): string {
  return fmtMonthName.format(new Date(d));
}

export function jalaliParts(d: Date | number): { year: number; month: number; day: number } {
  const parts = fmtParts.formatToParts(new Date(d));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return { year: get("year"), month: get("month"), day: get("day") };
}

/** Index of the weekday in a Persian week (شنبه = ۰ … جمعه = ۶). */
export function persianWeekIndex(d: Date): number {
  return (d.getDay() + 1) % 7;
}

/** Day-level relative label (the product works with dates, not clock times): «امروز»، «دیروز»، «۳ روز پیش»، «۲ هفته پیش» */
export function relativeTime(d: Date | number): string {
  const n = daysBetween(d, startOfToday());
  if (n === 0) return "امروز";
  if (n === 1) return "دیروز";
  if (n === -1) return "فردا";
  const abs = Math.abs(n);
  let text: string;
  if (abs < 14) text = `${faNum(abs)} روز`;
  else if (abs < 60) text = `${faNum(Math.round(abs / 7))} هفته`;
  else text = `${faNum(Math.round(abs / 30))} ماه`;
  return n < 0 ? `${text} دیگر` : `${text} پیش`;
}

/** Start (Saturday) of the Persian week containing d. */
export function startOfPersianWeek(d: Date | number = Date.now()): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - persianWeekIndex(x));
  return x;
}

/** Relative day label for deadlines: «امروز»، «فردا»، «۳ روز دیگر»، «۲ روز تأخیر» */
export function dueLabel(due: Date | number): { text: string; tone: "danger" | "warning" | "neutral" } {
  const n = daysBetween(startOfToday(), due);
  if (n < 0) return { text: `${faNum(-n)} روز تأخیر`, tone: "danger" };
  if (n === 0) return { text: "مهلت امروز", tone: "warning" };
  if (n === 1) return { text: "مهلت فردا", tone: "warning" };
  if (n <= 2) return { text: `${faNum(n)} روز تا مهلت`, tone: "warning" };
  return { text: `${faNum(n)} روز تا مهلت`, tone: "neutral" };
}

/** Collaboration length, e.g. «۱ سال و ۲ ماه» */
export function durationLabel(from: Date | number, to: Date | number = Date.now()): string {
  const days = Math.max(0, daysBetween(from, to));
  const years = Math.floor(days / 365);
  const months = Math.floor((days % 365) / 30);
  if (years && months) return `${faNum(years)} سال و ${faNum(months)} ماه`;
  if (years) return `${faNum(years)} سال`;
  if (months) return `${faNum(months)} ماه`;
  return `${faNum(days)} روز`;
}

/** Add working days, skipping Fridays (spec 14.7 default). */
export function addWorkingDays(from: Date, n: number): Date {
  const d = new Date(from);
  let left = n;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 5) left -= 1;
  }
  return d;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return (parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "");
}
