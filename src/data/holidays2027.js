export const HOLIDAY_CONFIRMATION_STATUS = {
  CONFIRMED: "confirmed",
  TENTATIVE: "tentative",
  PENDING: "pending",
};

export const INITIAL_HOLIDAYS_2027 = [];

export function getConfirmedHolidayDatesSet(holidays = []) {
  const set = new Set();
  for (const h of holidays) {
    if (h.confirmationStatus !== HOLIDAY_CONFIRMATION_STATUS.CONFIRMED) continue;
    const effectiveDate = h.actualUserDate || h.officialDate || h.occasionDate;
    if (effectiveDate) set.add(effectiveDate);
  }
  return set;
}
