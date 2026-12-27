import { TIMEZONE } from "./constants.js";
import { parseISODate } from "./leaveEngine.js";

export const COPTIC_MONTHS_AR = [
  "توت", "بابه", "هاتور", "كيهك", "طوبة", "أمشير",
  "برمهات", "برمودة", "بشنس", "بؤونة", "أبيب", "مسرى", "النسيء",
];

export function getLiteAgriculturalSeason(copticMonthIndex) {
  if ([1, 2, 3].includes(copticMonthIndex)) return "شتاء مبكر";
  if ([4, 5].includes(copticMonthIndex)) return "ذروة الشتاء";
  if ([6, 7, 8].includes(copticMonthIndex)) return "ربيع وحصاد";
  if ([9, 10, 11].includes(copticMonthIndex)) return "صيف";
  if (copticMonthIndex === 12) return "نسيء";
  return "تحضير زراعي";
}

export function gregorianToCoptic(dateStr) {
  const date = parseISODate(dateStr);
  const gYear = date.getUTCFullYear();
  const gMonth = date.getUTCMonth() + 1;
  const gDay = date.getUTCDate();

  const a = Math.floor((14 - gMonth) / 12);
  const y = gYear + 4800 - a;
  const m = gMonth + 12 * a - 3;
  const jdn =
    gDay +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045;

  const copticEpochJdn = 1825029.5;
  const daysSinceEpoch = Math.floor(jdn - copticEpochJdn);
  const cYear = Math.floor((daysSinceEpoch * 4 + 3) / 1461) + 1;
  const startOfCYearJdn = copticEpochJdn + 365 * (cYear - 1) + Math.floor((cYear - 1) / 4);
  const dayOfYear = Math.floor(jdn - startOfCYearJdn);
  const monthIndex = Math.min(Math.floor(dayOfYear / 30), 12);
  const day = (dayOfYear % 30) + 1;

  return {
    year: cYear,
    monthIndex,
    monthName: COPTIC_MONTHS_AR[monthIndex],
    day,
    seasonTag: getLiteAgriculturalSeason(monthIndex),
  };
}

export function getHijriDisplay(dateStr, locale = "ar-EG-u-ca-islamic-umalqura") {
  const date = parseISODate(dateStr);
  const formatted = new Intl.DateTimeFormat(locale, {
    timeZone: TIMEZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
  return { formatted, isEstimated: true, label: `${formatted} (تقديري)` };
}

export function getCairoClockSnapshot(now = new Date()) {
  const time = new Intl.DateTimeFormat("ar-EG", {
    timeZone: TIMEZONE, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true,
  }).format(now);
  const weekday = new Intl.DateTimeFormat("ar-EG", { timeZone: TIMEZONE, weekday: "long" }).format(now);
  const gregorian = new Intl.DateTimeFormat("ar-EG", {
    timeZone: TIMEZONE, day: "numeric", month: "long", year: "numeric",
  }).format(now);
  const isoDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE, year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now);

  return {
    timezone: TIMEZONE,
    time,
    weekday,
    gregorian,
    isoDate,
    coptic: gregorianToCoptic(isoDate),
    hijri: getHijriDisplay(isoDate),
  };
}
