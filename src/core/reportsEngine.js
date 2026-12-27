import { calculateNonSickBalances, calculateSickBalances, getQuarterFromDate } from "./leaveEngine.js";
import { summarizeExitPermits, summarizeMissions, summarizeOvertime } from "./timeLogsEngine.js";

function escapeCsvCell(value) {
  const str = String(value ?? "");
  const safe = /^[=+-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildExcel2013Csv(headers, rows) {
  const BOM = "\uFEFF";
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ];
  return BOM + lines.join("\r\n");
}

export function buildReportsBundle({
  year = 2027,
  leaves = [],
  holidays = [],
  missions = [],
  overtimeLogs = [],
  exitPermits = [],
  auditLogs = [],
  settings = {},
}) {
  const nonSick = calculateNonSickBalances(leaves);
  const sickByQuarter = calculateSickBalances(leaves);

  const monthlyLeaves = {};
  for (let m = 1; m <= 12; m += 1) {
    const key = `${year}-${String(m).padStart(2, "0")}`;
    monthlyLeaves[key] = { planned: 0, executed: 0, cancelled: 0, count: 0 };
  }
  for (const leave of leaves) {
    for (const iso of leave.deductedDates || []) {
      const key = iso.slice(0, 7);
      if (!monthlyLeaves[key]) continue;
      monthlyLeaves[key].count += 1;
      if (leave.status === "executed") monthlyLeaves[key].executed += 1;
      else if (leave.status === "planned") monthlyLeaves[key].planned += 1;
      else if (leave.status === "cancelled") monthlyLeaves[key].cancelled += 1;
    }
  }

  const movements = [
    ...leaves.map((l) => ({ date: l.startDate, category: "إجازة", title: l.type, status: l.status, reason: l.reason || "", amount: `${(l.deductedDates || []).length} يوم` })),
    ...missions.map((m) => ({ date: m.date, category: "مأمورية", title: m.entity || "", status: m.status || "", reason: m.reason || "", amount: `${m.durationMinutes || 0} د` })),
    ...overtimeLogs.map((o) => ({ date: o.date, category: "إضافي", title: o.workNature || "", status: o.crossesMidnight ? "عابر لمنتصف الليل" : "عادي", reason: o.reason || "", amount: `${o.durationMinutes || 0} د` })),
    ...exitPermits.map((p) => ({ date: p.date, category: "تصريح خروج", title: "تصريح", status: "مسجل", reason: p.reason || "", amount: `${p.durationMinutes || 0} د` })),
    ...auditLogs.map((a) => ({ date: (a.changedAt || "").slice(0, 10), category: "تعديل سجل", title: a.action, status: a.leaveId, reason: "سجل تدقيق", amount: "-" })),
  ].sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  return {
    year,
    annualSummary: { nonSick, sickByQuarter, totalLeavesCount: leaves.length },
    monthlyLeaves,
    byLeaveType: nonSick.byType,
    sickQuarterlyReport: Object.entries(sickByQuarter).map(([quarter, data]) => ({ quarter, ...data })),
    holidaysReport: holidays.map((h) => ({
      title: h.title,
      occasionDate: h.occasionDate || "-",
      officialDate: h.officialDate || "-",
      actualUserDate: h.actualUserDate || "-",
      confirmationStatus: h.confirmationStatus,
      source: h.source || "-",
      notes: h.notes || "",
    })),
    missionsReport: summarizeMissions(missions),
    overtimeReport: summarizeOvertime(overtimeLogs, { overtimeToLeavePolicy: Boolean(settings.overtimeToLeavePolicy) }),
    exitPermitsReport: summarizeExitPermits(exitPermits),
    movementsLedger: movements.map((item) => ({ ...item, quarter: item.date ? getQuarterFromDate(item.date) : "-" })),
  };
}
