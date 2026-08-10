export * from "./attendance";
export * from "./leave";
export * from "./reimbursement";
export * from "./overtime";
export * from "./user";
export * from "./announcement";
export * from "./admin";
export * from "./navigation";

export const EMPTY_WEEKLY_CHART = [
  { day: "Sen", hadir: 0, telat: 0 },
  { day: "Sel", hadir: 0, telat: 0 },
  { day: "Rab", hadir: 0, telat: 0 },
  { day: "Kam", hadir: 0, telat: 0 },
  { day: "Jum", hadir: 0, telat: 0 },
  { day: "Sab", hadir: 0, telat: 0 },
  { day: "Min", hadir: 0, telat: 0 },
];

export const EMPTY_LEAVE_WEEKLY = [
  { day: "Sen", sakit: 0, izin: 0, cuti: 0, wfh: 0 },
  { day: "Sel", sakit: 0, izin: 0, cuti: 0, wfh: 0 },
  { day: "Rab", sakit: 0, izin: 0, cuti: 0, wfh: 0 },
  { day: "Kam", sakit: 0, izin: 0, cuti: 0, wfh: 0 },
  { day: "Jum", sakit: 0, izin: 0, cuti: 0, wfh: 0 },
];

export const EMPTY_MONTHLY_DATA = [
  { month: "Jan", value: 0 },
  { month: "Feb", value: 0 },
  { month: "Mar", value: 0 },
  { month: "Apr", value: 0 },
  { month: "Mei", value: 0 },
  { month: "Jun", value: 0 },
  { month: "Jul", value: 0 },
];
