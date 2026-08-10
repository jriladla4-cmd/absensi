export type PermissionAction = "view" | "create" | "edit" | "delete";

export type PermissionModule = {
  key: string;
  label: string;
  selfOnly?: boolean;
};

/** Modules aligned with real app menus (admin / employee). */
export const PERMISSION_MODULES: PermissionModule[] = [
  { key: "dashboard", label: "Dashboard" },
  { key: "attendance", label: "Absensi" },
  { key: "request", label: "Permohonan" },
  { key: "payroll", label: "Payroll", selfOnly: true },
  { key: "employees", label: "Karyawan" },
  { key: "comms", label: "Pengumuman & Chat" },
  { key: "settings", label: "Settings" },
];

/** Matches users.role: admin | employee */
export const SYSTEM_ROLE_SLUGS = ["admin", "employee"] as const;

export type SystemRoleSlug = (typeof SYSTEM_ROLE_SLUGS)[number];

/** Legacy seed slugs to remove / remap on migrate. */
export const LEGACY_ROLE_SLUGS = ["super_admin", "hr_admin", "manager"] as const;

export const NATIONAL_HOLIDAYS_2026: { dateKey: string; name: string }[] = [
  { dateKey: "2026-01-01", name: "Tahun Baru Masehi" },
  { dateKey: "2026-01-29", name: "Tahun Baru Imlek" },
  { dateKey: "2026-03-19", name: "Hari Suci Nyepi" },
  { dateKey: "2026-03-21", name: "Idul Fitri" },
  { dateKey: "2026-03-22", name: "Idul Fitri" },
  { dateKey: "2026-04-03", name: "Wafat Isa Almasih" },
  { dateKey: "2026-05-01", name: "Hari Buruh Internasional" },
  { dateKey: "2026-05-14", name: "Kenaikan Isa Almasih" },
  { dateKey: "2026-05-27", name: "Idul Adha" },
  { dateKey: "2026-06-01", name: "Hari Lahir Pancasila" },
  { dateKey: "2026-06-16", name: "Tahun Baru Islam" },
  { dateKey: "2026-08-17", name: "HUT RI" },
  { dateKey: "2026-12-25", name: "Hari Raya Natal" },
];
