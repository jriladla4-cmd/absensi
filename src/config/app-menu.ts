import type { LucideIcon } from "lucide-react";
import {
  BarChart2,
  ClipboardList,
  FileText,
  Users,
  Calendar,
  Megaphone,
  Receipt,
  Wallet,
  Clock,
  Settings,
  TrendingUp,
  UserPlus,
  User,
  GraduationCap,
  LineChart,
  MapPin,
  History,
  CalendarDays,
  Timer,
  Shield,
  Building2,
  Briefcase,
  FileCheck,
  CalendarCheck,
  MessageSquare,
  Bell,
  Target,
  Award,
  Search,
  BookOpen,
  Download,
  Plane,
  Laptop,
  LogOut,
  RefreshCw,
  Lock,
} from "lucide-react";

export type UserRole = "admin" | "employee";

export type NavRoute =
  | "dashboard"
  | "attendance.check-in"
  | "attendance.check-out"
  | "attendance.gps"
  | "attendance.history"
  | "request.izin"
  | "request.sakit"
  | "request.cuti"
  | "request.wfh"
  | "request.lembur"
  | "request.dinas"
  | "request.history"
  | "request.reimburse"
  | "payroll.slip"
  | "payroll.history"
  | "payroll.components"
  | "payroll.allowance"
  | "payroll.bonus"
  | "payroll.deduction"
  | "payroll.tax"
  | "payroll.bpjs"
  | "payroll.thr"
  | "employees.list"
  | "employees.add"
  | "employees.my-profile"
  | "employees.directory"
  | "employees.org"
  | "employees.my-status"
  | "employees.my-contracts"
  | "employees.my-documents"
  | "employees.my-files"
  | "employees.organization"
  | "employees.hr-files"
  | "employees.departments"
  | "employees.positions"
  | "employees.divisions"
  | "employees.status"
  | "employees.contracts"
  | "employees.documents"
  | "schedule.work"
  | "schedule.morning"
  | "schedule.night"
  | "schedule.rotation"
  | "schedule.calendar"
  | "schedule.holidays"
  | "leave.balance"
  | "leave.apply"
  | "leave.calendar"
  | "leave.approval"
  | "leave.history"
  | "comms.broadcast"
  | "comms.announcements"
  | "comms.chat"
  | "comms.events"
  | "comms.notifications"
  | "kpi.review"
  | "kpi.targets"
  | "kpi.monthly"
  | "kpi.reward"
  | "kpi.ranking"
  | "recruit.jobs"
  | "recruit.candidates"
  | "recruit.interview"
  | "recruit.status"
  | "recruit.onboarding"
  | "training.courses"
  | "training.cert"
  | "training.materials"
  | "training.progress"
  | "training.exam"
  | "report.attendance"
  | "report.late"
  | "report.payroll"
  | "report.leave"
  | "report.overtime"
  | "report.export-excel"
  | "report.export-pdf"
  | "settings.roles"
  | "settings.permissions"
  | "settings.office"
  | "settings.work-hours"
  | "settings.holidays"
  | "settings.api"
  | "settings.notifications";

export interface AppMenuItem {
  id: string;
  label: string;
  icon: LucideIcon;
  route?: NavRoute;
  roles?: UserRole[];
  children?: AppMenuItem[];
  implemented?: boolean;
  description?: string;
}

const ALL: UserRole[] = ["admin", "employee"];
const ADMIN: UserRole[] = ["admin"];
const EMPLOYEE: UserRole[] = ["employee"];

export const APP_MENU: AppMenuItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: BarChart2,
    route: "dashboard",
    roles: ALL,
    implemented: true,
    description: "Ringkasan aktivitas harian sesuai peran Anda.",
  },
  {
    id: "attendance",
    label: "Absensi",
    icon: ClipboardList,
    roles: ALL,
    children: [
      // Karyawan: absen masuk/pulang sendiri
      { id: "att-check-in", label: "Check In", icon: Clock, route: "attendance.check-in", roles: EMPLOYEE, implemented: true },
      { id: "att-check-out", label: "Check Out", icon: LogOut, route: "attendance.check-out", roles: EMPLOYEE, implemented: true },
      { id: "att-gps", label: "Live GPS Location", icon: MapPin, route: "attendance.gps", roles: EMPLOYEE, implemented: true },
      // Admin: pantau riwayat (bukan absen pribadi)
      { id: "att-history", label: "Riwayat Absensi", icon: History, route: "attendance.history", implemented: true },
    ],
  },
  {
    id: "request",
    label: "Permohonan",
    icon: FileText,
    roles: ALL,
    children: [
      { id: "req-izin", label: "Izin", icon: FileText, route: "request.izin", implemented: true },
      { id: "req-sakit", label: "Sakit", icon: FileCheck, route: "request.sakit", implemented: true },
      { id: "req-cuti", label: "Cuti", icon: CalendarCheck, route: "request.cuti", implemented: true },
      { id: "req-wfh", label: "Work From Home", icon: Laptop, route: "request.wfh", implemented: true },
      { id: "req-lembur", label: "Lembur", icon: Timer, route: "request.lembur", implemented: true },
      { id: "req-dinas", label: "Dinas Luar", icon: Plane, route: "request.dinas", implemented: true },
      { id: "req-reimburse", label: "Reimburse", icon: Receipt, route: "request.reimburse", implemented: true },
      { id: "req-history", label: "Riwayat Permohonan", icon: History, route: "request.history", implemented: true },
    ],
  },
  {
    id: "payroll",
    label: "Payroll",
    icon: Wallet,
    roles: ALL,
    children: [
      { id: "pay-slip", label: "Slip Gaji", icon: Receipt, route: "payroll.slip", implemented: false },
      { id: "pay-history", label: "Riwayat Gaji", icon: History, route: "payroll.history", implemented: false },
      { id: "pay-components", label: "Komponen Gaji", icon: FileText, route: "payroll.components", implemented: false },
      { id: "pay-allowance", label: "Tunjangan", icon: Wallet, route: "payroll.allowance", implemented: false },
      { id: "pay-bonus", label: "Bonus", icon: Award, route: "payroll.bonus", implemented: false },
      { id: "pay-deduction", label: "Potongan", icon: FileText, route: "payroll.deduction", implemented: false },
      { id: "pay-tax", label: "Pajak", icon: FileText, route: "payroll.tax", implemented: false },
      { id: "pay-bpjs", label: "BPJS", icon: Shield, route: "payroll.bpjs", implemented: false },
      { id: "pay-thr", label: "THR", icon: Award, route: "payroll.thr", implemented: false },
    ],
  },
  {
    id: "employees",
    label: "Karyawan",
    icon: Users,
    roles: ALL,
    children: [
      // Employee — 3 item
      { id: "emp-my", label: "Profil Saya", icon: User, route: "employees.my-profile", roles: EMPLOYEE, implemented: true },
      { id: "emp-dir", label: "Direktori", icon: Users, route: "employees.directory", roles: EMPLOYEE, implemented: true },
      { id: "emp-files", label: "Dokumen & Kontrak", icon: FileText, route: "employees.my-files", roles: EMPLOYEE, implemented: true },
      // Admin — 4 item (Tambah akun = tombol di Data Karyawan)
      { id: "emp-list", label: "Data Karyawan", icon: Users, route: "employees.list", roles: ADMIN, implemented: true },
      { id: "emp-org", label: "Organisasi", icon: Building2, route: "employees.organization", roles: ADMIN, implemented: true },
      { id: "emp-status", label: "Status Karyawan", icon: FileCheck, route: "employees.status", roles: ADMIN, implemented: true },
      { id: "emp-hr-files", label: "Dokumen & Kontrak", icon: FileText, route: "employees.hr-files", roles: ADMIN, implemented: true },
    ],
  },
  /* Jadwal & Shift — belum dipakai
  {
    id: "schedule",
    label: "Jadwal & Shift",
    icon: Calendar,
    roles: ALL,
    children: [
      { id: "sch-work", label: "Jadwal Kerja", icon: Calendar, route: "schedule.work", implemented: false },
      { id: "sch-morning", label: "Shift Pagi", icon: Clock, route: "schedule.morning", implemented: false },
      { id: "sch-night", label: "Shift Malam", icon: Clock, route: "schedule.night", implemented: false },
      { id: "sch-rotation", label: "Rotasi Shift", icon: RefreshCw, route: "schedule.rotation", implemented: false },
      { id: "sch-calendar", label: "Kalender Kerja", icon: CalendarDays, route: "schedule.calendar", implemented: false },
      { id: "sch-holidays", label: "Hari Libur Nasional", icon: CalendarCheck, route: "schedule.holidays", implemented: false },
    ],
  },
  */
  /* Leave Management — diganti menu Permohonan per jenis
  {
    id: "leave-mgmt",
    label: "Leave Management",
    icon: CalendarCheck,
    roles: ALL,
    children: [
      { id: "leave-balance", label: "Sisa Cuti", icon: CalendarCheck, route: "leave.balance", implemented: false },
      { id: "leave-apply", label: "Pengajuan Cuti", icon: FileText, route: "leave.apply", implemented: true },
      { id: "leave-cal", label: "Kalender Cuti", icon: Calendar, route: "leave.calendar", implemented: false },
      { id: "leave-approval", label: "Approval Cuti", icon: FileCheck, route: "leave.approval", roles: ADMIN, implemented: true },
      { id: "leave-history", label: "Riwayat Cuti", icon: History, route: "leave.history", implemented: true },
    ],
  },
  */
  {
    id: "comms",
    label: "Pengumuman",
    icon: Megaphone,
    roles: ALL,
    children: [
      /* { id: "com-broadcast", label: "Broadcast", icon: Megaphone, route: "comms.broadcast", implemented: false }, */
      { id: "com-announce", label: "Pengumuman", icon: Bell, route: "comms.announcements", implemented: true },
      { id: "com-chat", label: "Chat Internal", icon: MessageSquare, route: "comms.chat", implemented: true },
      /* { id: "com-events", label: "Event Perusahaan", icon: Calendar, route: "comms.events", implemented: false }, */
      /* { id: "com-notif", label: "Notifikasi", icon: Bell, route: "comms.notifications", implemented: true }, */
    ],
  },
  /* Performance / KPI — sementara disembunyikan
  {
    id: "kpi",
    label: "Performance / KPI",
    icon: TrendingUp,
    roles: ALL,
    children: [
      { id: "kpi-review", label: "Penilaian Karyawan", icon: Target, route: "kpi.review", implemented: false },
      { id: "kpi-targets", label: "KPI & Target Kerja", icon: Target, route: "kpi.targets", implemented: false },
      { id: "kpi-monthly", label: "Review Bulanan", icon: Calendar, route: "kpi.monthly", implemented: false },
      { id: "kpi-reward", label: "Reward", icon: Award, route: "kpi.reward", implemented: false },
      { id: "kpi-rank", label: "Ranking", icon: LineChart, route: "kpi.ranking", implemented: false },
    ],
  },
  */
  /* Recruitment — belum dipakai
  {
    id: "recruit",
    label: "Recruitment",
    icon: UserPlus,
    roles: ADMIN,
    children: [
      { id: "rec-jobs", label: "Lowongan", icon: Briefcase, route: "recruit.jobs", implemented: false },
      { id: "rec-candidates", label: "Kandidat", icon: Users, route: "recruit.candidates", implemented: false },
      { id: "rec-interview", label: "Interview", icon: MessageSquare, route: "recruit.interview", implemented: false },
      { id: "rec-status", label: "Status Pelamar", icon: Search, route: "recruit.status", implemented: false },
      { id: "rec-onboard", label: "Onboarding", icon: UserPlus, route: "recruit.onboarding", implemented: false },
    ],
  },
  */
  /* Training — belum dipakai
  {
    id: "training",
    label: "Training",
    icon: GraduationCap,
    roles: ALL,
    children: [
      { id: "tr-courses", label: "Kursus", icon: BookOpen, route: "training.courses", implemented: false },
      { id: "tr-cert", label: "Sertifikasi", icon: Award, route: "training.cert", implemented: false },
      { id: "tr-materials", label: "Materi", icon: FileText, route: "training.materials", implemented: false },
      { id: "tr-progress", label: "Progress Pembelajaran", icon: TrendingUp, route: "training.progress", implemented: false },
      { id: "tr-exam", label: "Ujian", icon: FileCheck, route: "training.exam", implemented: false },
    ],
  },
  */
  /* Laporan — belum dipakai
  {
    id: "reports",
    label: "Laporan",
    icon: LineChart,
    roles: ALL,
    children: [
      { id: "rep-att", label: "Laporan Absensi", icon: ClipboardList, route: "report.attendance", implemented: true },
      { id: "rep-late", label: "Laporan Keterlambatan", icon: Clock, route: "report.late", implemented: false },
      { id: "rep-payroll", label: "Laporan Payroll", icon: Wallet, route: "report.payroll", implemented: false },
      { id: "rep-leave", label: "Laporan Cuti", icon: CalendarCheck, route: "report.leave", implemented: false },
      { id: "rep-ot", label: "Laporan Lembur", icon: Timer, route: "report.overtime", implemented: false },
      { id: "rep-excel", label: "Export Excel", icon: Download, route: "report.export-excel", implemented: true },
      { id: "rep-pdf", label: "Export PDF", icon: Download, route: "report.export-pdf", implemented: false },
    ],
  },
  */
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    roles: ADMIN,
    children: [
      { id: "set-roles", label: "Role Management", icon: Shield, route: "settings.roles", implemented: true },
      { id: "set-perm", label: "Permission", icon: Lock, route: "settings.permissions", implemented: true },
      { id: "set-office", label: "Lokasi Kantor", icon: MapPin, route: "settings.office", implemented: true },
      { id: "set-hours", label: "Jam Kerja", icon: Clock, route: "settings.work-hours", implemented: true },
      { id: "set-holidays", label: "Hari Libur", icon: Calendar, route: "settings.holidays", implemented: true },
    ],
  },
];

export function filterMenuByRole(items: AppMenuItem[], role: UserRole): AppMenuItem[] {
  return items
    .filter((item) => !item.roles || item.roles.includes(role))
    .map((item) => ({
      ...item,
      children: item.children ? filterMenuByRole(item.children, role) : undefined,
    }))
    .filter((item) => item.route || (item.children && item.children.length > 0));
}

export function findMenuItemByRoute(items: AppMenuItem[], route: NavRoute): AppMenuItem | null {
  for (const item of items) {
    if (item.route === route) return item;
    if (item.children) {
      const found = findMenuItemByRoute(item.children, route);
      if (found) return found;
    }
  }
  return null;
}

export function findParentIds(items: AppMenuItem[], route: NavRoute, trail: string[] = []): string[] | null {
  for (const item of items) {
    const next = [...trail, item.id];
    if (item.route === route) return trail;
    if (item.children) {
      const found = findParentIds(item.children, route, next);
      if (found) return found;
    }
  }
  return null;
}
