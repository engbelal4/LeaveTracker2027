export const APP_YEAR = 2027;
export const TIMEZONE = "Africa/Cairo";

export const LEAVE_TYPES = {
  CARRYOVER: "carryover",
  ANNUAL: "annual",
  GROUP: "group",
  CASUAL: "casual",
  SICK: "sick",
};

export const LEAVE_STATUS = {
  PLANNED: "planned",
  EXECUTED: "executed",
  CANCELLED: "cancelled",
};

export const INITIAL_BALANCES_2027 = {
  [LEAVE_TYPES.CARRYOVER]: 18,
  [LEAVE_TYPES.ANNUAL]: 18,
  [LEAVE_TYPES.GROUP]: 12,
  [LEAVE_TYPES.CASUAL]: 7,
};

export const SICK_QUARTER_ALLOWANCE = 3;

export const DEFAULT_SETTINGS = {
  year: APP_YEAR,
  timezone: TIMEZONE,
  weekendDays: [5, 6],
  carryoverExpiryDate: null,
  overtimeToLeavePolicy: false,
  theme: "light",
};
