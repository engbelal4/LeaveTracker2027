export const BACKUP_SCHEMA_VERSION = 1;
export const BACKUP_APP_ID = "ejazati-2027";

export function computeChecksum(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function createJsonBackup(statePayload) {
  const data = {
    settings: statePayload.settings ?? {},
    leaveBalances: statePayload.leaveBalances ?? [],
    leaves: statePayload.leaves ?? [],
    leaveAuditLogs: statePayload.leaveAuditLogs ?? [],
    holidays: statePayload.holidays ?? [],
    missions: statePayload.missions ?? [],
    overtimeLogs: statePayload.overtimeLogs ?? [],
    exitPermits: statePayload.exitPermits ?? [],
  };
  const checksum = computeChecksum(JSON.stringify(data));
  return JSON.stringify({
    appId: BACKUP_APP_ID,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    checksum,
    recordCounts: {
      leaves: data.leaves.length,
      holidays: data.holidays.length,
      missions: data.missions.length,
      overtimeLogs: data.overtimeLogs.length,
      exitPermits: data.exitPermits.length,
      leaveAuditLogs: data.leaveAuditLogs.length,
    },
    data,
  }, null, 2);
}

export function validateBackupJson(rawText) {
  const errors = [];
  let parsed;
  try { parsed = JSON.parse(rawText); } catch {
    return { valid: false, errors: ["ملف JSON تالف."], envelope: null };
  }
  if (!parsed || typeof parsed !== "object") return { valid: false, errors: ["بنية غير صالحة."], envelope: null };
  if (parsed.appId !== BACKUP_APP_ID) errors.push("معرّف التطبيق غير مطابق.");
  if (typeof parsed.schemaVersion !== "number" || parsed.schemaVersion > BACKUP_SCHEMA_VERSION) {
    errors.push("إصدار البنية غير مدعوم.");
  }
  if (!parsed.data || typeof parsed.data !== "object") {
    return { valid: false, errors: ["قسم data مفقود."], envelope: null };
  }
  for (const key of ["leaves", "holidays", "missions", "overtimeLogs", "exitPermits", "leaveAuditLogs"]) {
    if (!Array.isArray(parsed.data[key])) errors.push(`الحقل ${key} يجب أن يكون مصفوفة.`);
  }
  if (typeof parsed.checksum !== "string" || computeChecksum(JSON.stringify(parsed.data)) !== parsed.checksum) {
    errors.push("فشل التحقق من سلامة الملف.");
  }
  return { valid: errors.length === 0, errors, envelope: parsed };
}

export async function restoreBackupSafely({ rawText, confirmReplace = false, applyRestoreFn }) {
  const check = validateBackupJson(rawText);
  if (!check.valid) return { ok: false, reason: "validation_failed", errors: check.errors };
  if (!confirmReplace) {
    return { ok: false, requiresConfirmation: true, summary: check.envelope.recordCounts, exportedAt: check.envelope.exportedAt };
  }
  await applyRestoreFn(check.envelope.data);
  return { ok: true, restoredAt: new Date().toISOString(), summary: check.envelope.recordCounts };
}
