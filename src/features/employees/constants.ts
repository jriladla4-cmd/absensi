import type { EmploymentStatus } from "@/types/user";

export const EMPLOYMENT_STATUS_LABELS: Record<EmploymentStatus, string> = {
  active: "Aktif",
  cuti: "Cuti",
  resign: "Resign",
  phk: "PHK",
  probation: "Probation",
};

export const EMPLOYMENT_STATUS_COLORS: Record<EmploymentStatus, string> = {
  active: "#10b981",
  cuti: "#3b82f6",
  resign: "#94a3b8",
  phk: "#ef4444",
  probation: "#f59e0b",
};
