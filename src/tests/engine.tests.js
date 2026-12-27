import { INITIAL_BALANCES_2027, LEAVE_STATUS, LEAVE_TYPES } from "../core/constants.js";
import { buildOccupiedDatesSet, calculateDeductibleDates, calculateNonSickBalances, calculateSickBalances, getQuarterFromDate } from "../core/leaveEngine.js";
import { getCairoClockSnapshot, gregorianToCoptic } from "../core/egyptCalendarLite.js";
import { calculateDurationBetweenTimes, summarizeOvertime } from "../core/timeLogsEngine.js";
import { createJsonBackup, restoreBackupSafely, validateBackupJson } from "../db/backup.js";

function assert(condition, name) {
  if (!condition) throw new Error(`فشل: ${name}`);
  return `نجح: ${name}`;
}

export async function runAll16Tests() {
  const out = [];
  out.push(assert(calculateNonSickBalances([], INITIAL_BALANCES_2027).totals.original === 55, "1. الرصيد الابتدائي = 55"));
  const r1 = calculateDeductibleDates({ startDate: "2027-01-01", endDate: "2027-01-04", weekendDays: [5, 6], leaveType: LEAVE_TYPES.ANNUAL });
  out.push(assert(r1.deductedDates.length === 2 && r1.skippedWeekend.length === 2, "2-3. استبعاد الجمعة والسبت"));
  const r2 = calculateDeductibleDates({ startDate: "2027-01-03", endDate: "2027-01-05", confirmedHolidayDates: new Set(["2027-01-04"]), leaveType: LEAVE_TYPES.ANNUAL });
  out.push(assert(r2.deductedDates.length === 2 && r2.skippedHoliday.includes("2027-01-04"), "4. استبعاد العطلة المعتمدة"));
  const leaves = [
    { id: "1", type: LEAVE_TYPES.ANNUAL, status: LEAVE_STATUS.PLANNED, deductedDates: ["2027-02-01", "2027-02-02"] },
    { id: "2", type: LEAVE_TYPES.ANNUAL, status: LEAVE_STATUS.CANCELLED, deductedDates: ["2027-02-03"] },
    { id: "3", type: LEAVE_TYPES.ANNUAL, status: LEAVE_STATUS.EXECUTED, deductedDates: ["2027-02-07"] },
  ];
  const b = calculateNonSickBalances(leaves);
  out.push(assert(b.byType.annual.used === 1 && b.byType.annual.planned === 2 && b.byType.annual.remaining === 17 && b.byType.annual.expectedRemaining === 15, "5-7. المخططة والملغاة والمنفذة"));
  const splitSick = calculateDeductibleDates({ startDate: "2027-03-31", endDate: "2027-04-01", leaveType: LEAVE_TYPES.SICK });
  const sb = calculateSickBalances([{ id: "s1", type: LEAVE_TYPES.SICK, status: LEAVE_STATUS.EXECUTED, deductedDates: splitSick.deductedDates }]);
  out.push(assert(sb.Q1.used === 1 && sb.Q2.used === 1 && sb.Q3.remaining === 3, "8-10. المرضي الربع سنوي والامتداد"));
  out.push(assert(getQuarterFromDate("2027-07-05") === "Q3", "11. إعادة احتساب الربع"));
  const ov = calculateDeductibleDates({ startDate: "2027-02-07", endDate: "2027-02-08", existingOccupiedDates: buildOccupiedDatesSet(leaves), leaveType: LEAVE_TYPES.CASUAL });
  out.push(assert(ov.deductedDates.length === 1 && ov.skippedOverlap.includes("2027-02-07"), "12. منع التداخل"));
  const ns = calculateDurationBetweenTimes("22:30", "01:15");
  out.push(assert(ns.crossesMidnight && ns.durationMinutes === 165 && summarizeOvertime([{ date: "2027-05-10", ...ns }]).midnightCrossings === 1, "13. إضافي عابر لمنتصف الليل"));
  const raw = createJsonBackup({ leaves, holidays: [], missions: [], overtimeLogs: [], exitPermits: [], leaveAuditLogs: [] });
  const needsConfirm = await restoreBackupSafely({ rawText: raw, confirmReplace: false, applyRestoreFn: async () => {} });
  out.push(assert(validateBackupJson(raw).valid && needsConfirm.requiresConfirmation, "14. نسخ احتياطي واستعادة آمنة"));
  out.push(assert(Boolean(gregorianToCoptic("2027-01-07").monthName), "15. تحويل قبطي دون إنترنت"));
  const snap = getCairoClockSnapshot(new Date("2027-01-07T10:00:00Z"));
  out.push(assert(snap.timezone === "Africa/Cairo" && Boolean(snap.coptic.monthName), "16. توقيت القاهرة والتواريخ الثلاثة"));
  return out;
}
