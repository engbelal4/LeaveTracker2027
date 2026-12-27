import {
  INITIAL_BALANCES_2027,
  LEAVE_STATUS,
  LEAVE_TYPES,
  SICK_QUARTER_ALLOWANCE,
} from "./constants.js";

export function parseISODate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatISODate(dateObj) {
  const y = dateObj.getUTCFullYear();
  const m = String(dateObj.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getQuarterFromDate(dateStr) {
  const month = parseISODate(dateStr).getUTCMonth() + 1;
  if (month <= 3) return "Q1";
  if (month <= 6) return "Q2";
  if (month <= 9) return "Q3";
  return "Q4";
}

export function calculateDeductibleDates({
  startDate,
  endDate,
  weekendDays = [5, 6],
  confirmedHolidayDates = new Set(),
  existingOccupiedDates = new Set(),
  leaveType,
  carryoverExpiryDate = null,
}) {
  const start = parseISODate(startDate);
  const end = parseISODate(endDate);
  if (start > end) {
    return {
      deductedDates: [],
      skippedWeekend: [],
      skippedHoliday: [],
      skippedOverlap: [],
      skippedExpired: [],
    };
  }

  const weekendSet = new Set(weekendDays);
  const seenInRange = new Set();
  const deductedDates = [];
  const skippedWeekend = [];
  const skippedHoliday = [];
  const skippedOverlap = [];
  const skippedExpired = [];

  for (let cur = new Date(start); cur <= end; cur.setUTCDate(cur.getUTCDate() + 1)) {
    const iso = formatISODate(cur);
    if (seenInRange.has(iso)) continue;
    seenInRange.add(iso);

    if (weekendSet.has(cur.getUTCDay())) {
      skippedWeekend.push(iso);
      continue;
    }
    if (confirmedHolidayDates.has(iso)) {
      skippedHoliday.push(iso);
      continue;
    }
    if (leaveType === LEAVE_TYPES.CARRYOVER && carryoverExpiryDate && iso > carryoverExpiryDate) {
      skippedExpired.push(iso);
      continue;
    }
    if (existingOccupiedDates.has(iso)) {
      skippedOverlap.push(iso);
      continue;
    }
    deductedDates.push(iso);
  }

  return { deductedDates, skippedWeekend, skippedHoliday, skippedOverlap, skippedExpired };
}

export function buildOccupiedDatesSet(leaves, excludeLeaveId = null) {
  const set = new Set();
  for (const leave of leaves) {
    if (leave.id === excludeLeaveId || leave.status === LEAVE_STATUS.CANCELLED) continue;
    for (const d of leave.deductedDates || []) set.add(d);
  }
  return set;
}

export function calculateNonSickBalances(leaves, customInitials = INITIAL_BALANCES_2027) {
  const types = [LEAVE_TYPES.CARRYOVER, LEAVE_TYPES.ANNUAL, LEAVE_TYPES.GROUP, LEAVE_TYPES.CASUAL];
  const byType = {};
  let totalOriginal = 0, totalUsed = 0, totalPlanned = 0;

  for (const type of types) {
    const original = customInitials[type] ?? 0;
    let used = 0, planned = 0;
    for (const leave of leaves) {
      if (leave.type !== type) continue;
      const count = (leave.deductedDates || []).length;
      if (leave.status === LEAVE_STATUS.EXECUTED) used += count;
      else if (leave.status === LEAVE_STATUS.PLANNED) planned += count;
    }
    byType[type] = {
      original,
      used,
      remaining: original - used,
      planned,
      expectedRemaining: original - used - planned,
    };
    totalOriginal += original;
    totalUsed += used;
    totalPlanned += planned;
  }

  return {
    byType,
    totals: {
      original: totalOriginal,
      used: totalUsed,
      remaining: totalOriginal - totalUsed,
      planned: totalPlanned,
      expectedRemaining: totalOriginal - totalUsed - totalPlanned,
    },
  };
}

export function calculateSickBalances(leaves) {
  const quarters = {
    Q1: { allowance: SICK_QUARTER_ALLOWANCE, used: 0, planned: 0, remaining: SICK_QUARTER_ALLOWANCE, expectedRemaining: SICK_QUARTER_ALLOWANCE },
    Q2: { allowance: SICK_QUARTER_ALLOWANCE, used: 0, planned: 0, remaining: SICK_QUARTER_ALLOWANCE, expectedRemaining: SICK_QUARTER_ALLOWANCE },
    Q3: { allowance: SICK_QUARTER_ALLOWANCE, used: 0, planned: 0, remaining: SICK_QUARTER_ALLOWANCE, expectedRemaining: SICK_QUARTER_ALLOWANCE },
    Q4: { allowance: SICK_QUARTER_ALLOWANCE, used: 0, planned: 0, remaining: SICK_QUARTER_ALLOWANCE, expectedRemaining: SICK_QUARTER_ALLOWANCE },
  };

  for (const leave of leaves) {
    if (leave.type !== LEAVE_TYPES.SICK || leave.status === LEAVE_STATUS.CANCELLED) continue;
    for (const dateStr of leave.deductedDates || []) {
      const q = getQuarterFromDate(dateStr);
      if (leave.status === LEAVE_STATUS.EXECUTED) quarters[q].used += 1;
      else if (leave.status === LEAVE_STATUS.PLANNED) quarters[q].planned += 1;
    }
  }

  for (const q of Object.keys(quarters)) {
    quarters[q].remaining = quarters[q].allowance - quarters[q].used;
    quarters[q].expectedRemaining = quarters[q].remaining - quarters[q].planned;
  }
  return quarters;
}
