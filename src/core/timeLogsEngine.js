export function timeToMinutes(timeStr) {
  const [h, m] = timeStr.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    throw new Error(`صيغة وقت غير صالحة: ${timeStr}`);
  }
  return h * 60 + m;
}

export function calculateDurationBetweenTimes(startTime, endTime) {
  const startMin = timeToMinutes(startTime);
  const endMin = timeToMinutes(endTime);
  if (endMin >= startMin) {
    return { durationMinutes: endMin - startMin, crossesMidnight: false };
  }
  return { durationMinutes: 24 * 60 - startMin + endMin, crossesMidnight: true };
}

export function formatMinutes(totalMinutes = 0) {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const minutes = safe % 60;
  return { hours, minutes, totalMinutes: safe, label: `${hours} س ${minutes} د` };
}

export function summarizeOvertime(logs = [], { overtimeToLeavePolicy = false } = {}) {
  const byDay = {};
  const byMonth = {};
  let totalMinutes = 0;
  let midnightCrossings = 0;

  for (const log of logs) {
    const mins = Number(log.durationMinutes) || 0;
    const date = log.date || "";
    const month = date.slice(0, 7);
    totalMinutes += mins;
    if (log.crossesMidnight) midnightCrossings += 1;
    if (date) byDay[date] = (byDay[date] || 0) + mins;
    if (month) byMonth[month] = (byMonth[month] || 0) + mins;
  }

  return {
    count: logs.length,
    total: formatMinutes(totalMinutes),
    midnightCrossings,
    byDay: Object.fromEntries(Object.entries(byDay).map(([k, v]) => [k, formatMinutes(v)])),
    byMonth: Object.fromEntries(Object.entries(byMonth).map(([k, v]) => [k, formatMinutes(v)])),
    autoConvertedToLeaveDays: overtimeToLeavePolicy ? undefined : 0,
    policyEnabled: Boolean(overtimeToLeavePolicy),
  };
}

export function summarizeMissions(missions = []) {
  const byMonth = {};
  const byStatus = { planned: 0, completed: 0, cancelled: 0 };
  let totalMinutes = 0;

  for (const m of missions) {
    const mins = Number(m.durationMinutes) || 0;
    totalMinutes += mins;
    const month = (m.date || "").slice(0, 7);
    if (month) {
      byMonth[month] = byMonth[month] || { count: 0, minutes: 0 };
      byMonth[month].count += 1;
      byMonth[month].minutes += mins;
    }
    if (m.status && Object.prototype.hasOwnProperty.call(byStatus, m.status)) byStatus[m.status] += 1;
  }

  return {
    count: missions.length,
    total: formatMinutes(totalMinutes),
    byStatus,
    byMonth: Object.fromEntries(
      Object.entries(byMonth).map(([k, v]) => [k, { count: v.count, total: formatMinutes(v.minutes) }])
    ),
  };
}

export function summarizeExitPermits(permits = []) {
  const byMonth = {};
  let totalMinutes = 0;
  for (const p of permits) {
    const mins = Number(p.durationMinutes) || 0;
    totalMinutes += mins;
    const month = (p.date || "").slice(0, 7);
    if (month) byMonth[month] = (byMonth[month] || 0) + mins;
  }
  return {
    count: permits.length,
    yearlyTotal: formatMinutes(totalMinutes),
    byMonth: Object.fromEntries(Object.entries(byMonth).map(([k, v]) => [k, formatMinutes(v)])),
  };
}
