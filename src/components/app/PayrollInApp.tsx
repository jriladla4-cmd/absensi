"use client";

import { useState, useEffect, useRef, type ReactNode } from "react";
import {
  Home, ClipboardList, Clock, Bell, User, MapPin,
  CheckCircle, LogOut, Settings, Lock, Edit3,
  Search, BarChart2, Users, Eye, EyeOff, ArrowLeft,
  Moon, Sun, X, ChevronRight, Shield, Menu,
  TrendingUp, RefreshCw, Fingerprint,
  Mail, Building2, Phone, Receipt, Plus, Trash2,
  Send, FileText, AlertCircle, CheckSquare, XSquare,
  CalendarCheck, Calendar, Paperclip, FileUp, Clock3, UserPlus, Timer, Megaphone, Download,
  Camera,
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  ResponsiveContainer, Tooltip,
} from "recharts";
import { LoginHeroVisual } from "@/components/auth/LoginHeroVisual";
import { ThemedSelect } from "@/components/app/ThemedSelect";
import { AttendanceCamera } from "@/features/attendance/components/AttendanceCamera";
import { LocationMap } from "@/features/attendance/components/LocationMapLoader";
import {
  type GeoLocationData,
  formatLatitude,
  formatLongitude,
  getCurrentLocation,
} from "@/features/attendance/geolocation";
import {
  fetchAttendanceHistory,
  fetchAttendanceSummary,
  submitAttendance,
  type AttendanceHolidayMeta,
  type AttendanceWorkShiftMeta,
} from "@/services/attendance.service";
import {
  fetchNotifications,
  markAllNotificationsRead,
  fetchAdminDashboard,
  fetchAdminTodayAttendance,
} from "@/services/admin.service";
import {
  fetchLeaves,
  createLeave,
  updateLeaveDecision,
} from "@/services/leave.service";
import {
  fetchReimbursements,
  createReimbursement,
  updateReimbursement,
  updateReimbursementDecision,
  submitReimbursementDraft,
  fetchReimbursementDetail,
} from "@/services/reimbursement.service";
import { exportReimbursementExcel } from "@/lib/export-reimbursement-excel";
import {
  EMPTY_WEEKLY_CHART,
  EMPTY_LEAVE_WEEKLY,
  EMPTY_MONTHLY_DATA,
  type LeaveRequest,
  type LeaveType,
  type Reimburse,
  type ReimbursementAuditItem,
  type OvertimeRequest,
  type AttendanceRecord,
  type AdminDashboard,
  type AdminAttendanceRow,
  type AnnouncementItem,
  type HistFilter,
  type PublicUser,
  type EmployeeRecord,
  type DepartmentOption,
} from "@/types";
import { OFFICES } from "@/lib/office-config";
import {
  toDateKey,
  formatCheckIn,
  formatCheckOut,
  formatTimeRange,
  parseReqId,
  parseReimId,
  parseOvtId,
  calcOvertimeHours,
} from "@/features/attendance/utils";
import {
  filterAttendanceByPeriod,
} from "@/features/attendance/period";
import {
  loginApi,
  fetchProfile,
  logoutApi,
  getToken,
} from "@/services/api-client";
import {
  fetchEmployees,
  fetchDepartments,
  createEmployee,
  updateEmployee,
  deleteEmployee,
} from "@/services/users.service";
import {
  fetchOvertime,
  createOvertime,
  updateOvertimeDecision,
} from "@/services/overtime.service";
import {
  fetchAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  formatAnnouncementDate,
} from "@/services/announcements.service";
import {
  LEAVE_TYPE_TO_API,
  leaveCfgMap,
  leaveStatusCfg,
} from "@/features/leave/constants";
import {
  RequestListPage,
  RequestFormPage,
  RequestInboxPage,
  RequestHistoryPage,
  AttachmentBlock,
  calcRequestDuration,
  encodeRequestAttachment,
  encodeRequestAttachments,
  formScreenToKind,
  isRequestScreen,
  kindToFormScreen,
  kindToListScreen,
  listScreenToKind,
  ListPager,
  paginateList,
  readFileAsRequestAttachment,
  REQUEST_THEMES,
  type RequestAttachmentPayload,
  type RequestFormState,
  type RequestKind,
} from "@/features/requests";
import {
  EmployeeSelfPage,
  EmployeeDirectoryPage,
  EmployeeOrgPage,
  EmployeeMyContractsPage,
  EmployeeMyDocumentsPage,
  EmpHubTabs,
  AdminDepartmentsPage,
  AdminPositionsPage,
  AdminDivisionsPage,
  AdminStatusPage,
  AdminContractsPage,
  AdminDocumentsPage,
  ProfilePhotoCamera,
} from "@/features/employees";
import { exportAttendanceExcel } from "@/lib/export-attendance-excel";
import {
  fetchEmployeeDirectory,
  fetchEmployeeOrg,
  updateMyProfile,
  fetchMyContracts,
  fetchMyDocuments,
  uploadMyDocument,
  fetchContractFile,
  fetchDocumentFile,
  downloadDataFile,
  type DirectoryEmployee,
  type EmployeeContract,
  type EmployeeDocument,
} from "@/services/employees.service";
import {
  fetchAdminDepartments,
  createAdminDepartment,
  updateAdminDepartment,
  deleteAdminDepartment,
  fetchAdminPositions,
  createAdminPosition,
  updateAdminPosition,
  deleteAdminPosition,
  fetchAdminDivisions,
  createAdminDivision,
  updateAdminDivision,
  deleteAdminDivision,
  fetchAdminEmployeeStatuses,
  changeAdminEmployeeStatus,
  fetchStatusHistory,
  fetchAdminContracts,
  createAdminContract,
  deleteAdminContract,
  fetchAdminContractFile,
  fetchAdminDocuments,
  verifyAdminDocument,
  fetchAdminDocumentFile,
  type AdminPosition,
  type AdminDivision,
  type AdminEmployeeStatus,
  type StatusHistoryItem,
  type AdminContract,
  type AdminDocument,
} from "@/services/admin-employees.service";
import {
  fetchSettingsRoles,
  createSettingsRole,
  updateSettingsRole,
  deleteSettingsRole,
  fetchSettingsPermissions,
  updateSettingsPermission,
  fetchSettingsOffices,
  createSettingsOffice,
  updateSettingsOffice,
  deleteSettingsOffice,
  fetchSettingsWorkShifts,
  createSettingsWorkShift,
  updateSettingsWorkShift,
  deleteSettingsWorkShift,
  fetchSettingsHolidays,
  createSettingsHoliday,
  deleteSettingsHoliday,
  importSettingsNationalHolidays,
  type AppRole,
  type RolePermission,
  type OfficeRecord,
  type WorkShift,
  type Holiday,
} from "@/services/settings.service";
import {
  SettingsRolesPage,
  SettingsPermissionsPage,
  SettingsOfficesPage,
  SettingsWorkHoursPage,
  SettingsHolidaysPage,
} from "@/features/settings";
import { exportEmployeesExcel } from "@/lib/export-employees-excel";
import { ChatPage } from "@/features/chat";
import {
  fetchChatMessages,
  type ChatMessage,
  type ChatRoom,
} from "@/services/chat.service";
import {
  attendStatusCfg,
  overtimeStatusCfg,
  announcementPriorityCfg,
  announcementStatusCfg,
} from "@/features/attendance/constants";
import { reimStatusCfg, fmtRp } from "@/features/reimbursement/constants";
import {
  scanReceiptImage,
} from "@/features/reimbursement/receipt-ocr";
import { AppSidebar } from "@/components/app/AppSidebar";
import { ModulePlaceholder } from "@/components/app/ModulePlaceholder";
import {
  APP_MENU,
  filterMenuByRole,
  findMenuItemByRoute,
  findParentIds,
  type NavRoute,
} from "@/config/app-menu";
import { resolveNavRoute } from "@/lib/nav-routes";
import type { Screen } from "@/types/navigation";

type NotifItem = { type: string; title: string; body: string; time: string; read: boolean };

function LiveClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(iv);
  }, []);
  const timeStr = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
  const dateStr = now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return (
    <>
      <p className="text-5xl font-black text-white tracking-tight leading-none" style={{ fontFamily: "'JetBrains Mono',monospace" }}>{timeStr}</p>
      <p className="text-indigo-300 text-sm mt-2 capitalize">{dateStr}</p>
    </>
  );
}

// ══════════════════════════════════════════════════════════════
export default function PayrollInApp() {
  const [screen, setScreen]           = useState<Screen>("login");
  const [darkMode, setDarkMode]       = useState(true);
  const [showPw, setShowPw]           = useState(false);
  const [email, setEmail]             = useState("");
  const [password, setPassword]       = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError]   = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<PublicUser | null>(null);
  const [attSummary, setAttSummary]   = useState({ hadir: 0, telat: 0, izin: 0, cuti: 0, sakit: 0, absent: 0, wfh: 0 });
  const [notifList, setNotifList]     = useState<NotifItem[]>([]);
  const [activeTab, setActiveTab]     = useState("home");
  const [histFilter, setHistFilter]   = useState<HistFilter>("weekly");
  const [attendanceTab, setAttendanceTab] = useState<"absen" | "riwayat">("absen");
  const [absenType, setAbsenType]     = useState<"masuk"|"keluar">("masuk");
  const [currentGeo, setCurrentGeo]   = useState<GeoLocationData | null>(null);
  const [attendanceGeo, setAttendanceGeo] = useState<GeoLocationData | null>(null);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [geoLoading, setGeoLoading]   = useState(false);
  const [geoError, setGeoError]       = useState<string | null>(null);
  const [absenNotice, setAbsenNotice] = useState<string | null>(null);
  const [attDetail, setAttDetail] = useState<{
    record: AttendanceRecord;
    captureType?: "masuk" | "keluar";
    capturePhoto?: string;
    captureGeo?: GeoLocationData;
  } | null>(null);
  const [cameraBack, setCameraBack]   = useState<Screen>("attendance");
  const [historyList, setHistoryList] = useState<AttendanceRecord[]>([]);
  const [todayRecord, setTodayRecord]   = useState<AttendanceRecord | null>(null);
  const [todayHoliday, setTodayHoliday] = useState<AttendanceHolidayMeta | null>(null);
  const [todayWorkShift, setTodayWorkShift] = useState<AttendanceWorkShiftMeta | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [notifTab, setNotifTab]       = useState("all");
  const [searchQ, setSearchQ]         = useState("");
  const [reqSearchQ, setReqSearchQ]   = useState("");
  const [prevScreen, setPrevScreen]   = useState<Screen>("home");
  // Reimburse
  const [reimList, setReimList]       = useState<Reimburse[]>([]);
  const [reimFilter, setReimFilter]   = useState<"all"|"draft"|"in-progress"|"done">("all");
  const [reimPage, setReimPage] = useState(1);
  const [reimAdminPage, setReimAdminPage] = useState(1);
  const [expandReim, setExpandReim]   = useState<string|null>(null);
  const [reimForm, setReimForm]       = useState({
    date: "",
    project: "",
    purpose: "",
    advance: "",
    items: [{ desc: "", amount: "" }],
    receipt: "" as string,
    receiptName: "" as string,
    editingId: null as string | null,
  });
  const [adminReimNote, setAdminReimNote] = useState("");
  const [adminReimAudit, setAdminReimAudit] = useState<ReimbursementAuditItem[]>([]);
  const [reimAuditById, setReimAuditById] = useState<Record<string, ReimbursementAuditItem[]>>({});
  const [reimAuditLoadingId, setReimAuditLoadingId] = useState<string | null>(null);
  const [reimOcrLoading, setReimOcrLoading] = useState(false);
  const [reimOcrProgress, setReimOcrProgress] = useState(0);
  const [showReimCamera, setShowReimCamera] = useState(false);
  const reimReceiptRef = useRef<HTMLInputElement>(null);
  // Leave
  const [leaveList, setLeaveList]     = useState<LeaveRequest[]>([]);
  const [leaveFilter, setLeaveFilter] = useState<"all"|"draft"|"pending"|"approved"|"rejected">("all");
  const [leaveTypeF, setLeaveTypeF]   = useState<LeaveType|"all">("all");
  const [expandLeave, setExpandLeave] = useState<string|null>(null);
  const [adminView, setAdminView]     = useState(false);
  const [requestForm, setRequestForm] = useState<RequestFormState>({ startDate: "", endDate: "", reason: "", notes: "", destination: "" });
  const [requestAttachments, setRequestAttachments] = useState<RequestAttachmentPayload[]>([]);
  const [adminDashboard, setAdminDashboard] = useState<AdminDashboard | null>(null);
  const [adminAttendance, setAdminAttendance] = useState<AdminAttendanceRow[]>([]);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeNavRoute, setActiveNavRoute] = useState<NavRoute>("dashboard");
  const [expandedMenus, setExpandedMenus] = useState<Set<string>>(
    () => new Set(["dashboard", "attendance", "request"])
  );
  const [comingSoonMeta, setComingSoonMeta] = useState<{ title: string; description?: string } | null>(null);
  const [adminLeaveDetail, setAdminLeaveDetail] = useState<LeaveRequest | null>(null);
  const [adminReimDetail, setAdminReimDetail] = useState<Reimburse | null>(null);
  const [employeeList, setEmployeeList] = useState<EmployeeRecord[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [empSearch, setEmpSearch] = useState("");
  const [empStatusFilter, setEmpStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [empDeptFilter, setEmpDeptFilter] = useState("");
  const [empDivFilter, setEmpDivFilter] = useState("");
  const [empFormOpen, setEmpFormOpen] = useState(false);
  const [empEditId, setEmpEditId] = useState<number | null>(null);
  const [empDeleteId, setEmpDeleteId] = useState<number | null>(null);
  const [empForm, setEmpForm] = useState({
    employeeId: "",
    fullname: "",
    email: "",
    password: "",
    phone: "",
    nik: "",
    address: "",
    departmentId: "",
    positionId: "",
    divisionId: "",
    role: "employee" as "admin" | "employee",
    status: "active" as "active" | "inactive",
  });
  const [overtimeList, setOvertimeList] = useState<OvertimeRequest[]>([]);
  const [overtimeFilter, setOvertimeFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [overtimePage, setOvertimePage] = useState(1);
  const [overtimeAdminPage, setOvertimeAdminPage] = useState(1);
  const [expandOvertime, setExpandOvertime] = useState<string | null>(null);
  const [adminOvertimeDetail, setAdminOvertimeDetail] = useState<OvertimeRequest | null>(null);
  const [overtimeForm, setOvertimeForm] = useState({ date: "", startTime: "18:00", endTime: "21:00", reason: "" });
  const [overtimeAttachment, setOvertimeAttachment] = useState<RequestAttachmentPayload | null>(null);
  const overtimeFileRef = useRef<HTMLInputElement>(null);
  const [announcementList, setAnnouncementList] = useState<AnnouncementItem[]>([]);
  const [announcementFilter, setAnnouncementFilter] = useState<"all" | "published" | "draft" | "archived">("all");
  const [expandAnnouncement, setExpandAnnouncement] = useState<number | null>(null);
  const [announcementEditId, setAnnouncementEditId] = useState<number | null>(null);
  const [announcementDeleteId, setAnnouncementDeleteId] = useState<number | null>(null);
  const [announcementForm, setAnnouncementForm] = useState({
    title: "",
    body: "",
    priority: "normal" as "normal" | "important" | "urgent",
  });
  const [chatRoom, setChatRoom] = useState<ChatRoom | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [empDirectory, setEmpDirectory] = useState<DirectoryEmployee[]>([]);
  const [empDirectoryLoading, setEmpDirectoryLoading] = useState(false);
  const [empDirSearch, setEmpDirSearch] = useState("");
  const [empDirectoryTab, setEmpDirectoryTab] = useState<"kontak" | "struktur">("kontak");
  const [empFilesTab, setEmpFilesTab] = useState<"dokumen" | "kontrak">("dokumen");
  const [adminOrgTab, setAdminOrgTab] = useState<"departemen" | "jabatan" | "divisi">("departemen");
  const [adminHrFilesTab, setAdminHrFilesTab] = useState<"kontrak" | "dokumen">("kontrak");
  const [attExporting, setAttExporting] = useState<HistFilter | null>(null);
  const [attExportMenuOpen, setAttExportMenuOpen] = useState(false);
  const [empOrg, setEmpOrg] = useState<DepartmentOption[]>([]);
  const [empOrgLoading, setEmpOrgLoading] = useState(false);
  const [empContracts, setEmpContracts] = useState<EmployeeContract[]>([]);
  const [empContractsLoading, setEmpContractsLoading] = useState(false);
  const [empContractDownloading, setEmpContractDownloading] = useState<number | null>(null);
  const [empDocuments, setEmpDocuments] = useState<EmployeeDocument[]>([]);
  const [empDocumentsLoading, setEmpDocumentsLoading] = useState(false);
  const [empDocUploading, setEmpDocUploading] = useState(false);
  const [empDocDownloading, setEmpDocDownloading] = useState<number | null>(null);
  const [adminPositions, setAdminPositions] = useState<AdminPosition[]>([]);
  const [adminPositionsLoading, setAdminPositionsLoading] = useState(false);
  const [adminDivisions, setAdminDivisions] = useState<AdminDivision[]>([]);
  const [adminDivisionsLoading, setAdminDivisionsLoading] = useState(false);
  const [adminStatuses, setAdminStatuses] = useState<AdminEmployeeStatus[]>([]);
  const [adminStatusesLoading, setAdminStatusesLoading] = useState(false);
  const [adminStatusHistory, setAdminStatusHistory] = useState<StatusHistoryItem[]>([]);
  const [adminStatusHistoryLoading, setAdminStatusHistoryLoading] = useState(false);
  const [adminStatusUserId, setAdminStatusUserId] = useState<number | null>(null);
  const [adminContracts, setAdminContracts] = useState<AdminContract[]>([]);
  const [adminContractsLoading, setAdminContractsLoading] = useState(false);
  const [adminDocuments, setAdminDocuments] = useState<AdminDocument[]>([]);
  const [adminDocumentsLoading, setAdminDocumentsLoading] = useState(false);
  const [adminDocFilter, setAdminDocFilter] = useState<"all" | "pending" | "verified" | "rejected">("pending");
  const [adminEmpSaving, setAdminEmpSaving] = useState(false);
  const [adminDeptsLoading, setAdminDeptsLoading] = useState(false);
  const [settingsRoles, setSettingsRoles] = useState<AppRole[]>([]);
  const [settingsRolesLoading, setSettingsRolesLoading] = useState(false);
  const [settingsPermRoles, setSettingsPermRoles] = useState<AppRole[]>([]);
  const [settingsPermissions, setSettingsPermissions] = useState<RolePermission[]>([]);
  const [settingsPermLoading, setSettingsPermLoading] = useState(false);
  const [settingsOffices, setSettingsOffices] = useState<OfficeRecord[]>([]);
  const [settingsOfficesLoading, setSettingsOfficesLoading] = useState(false);
  const [settingsShifts, setSettingsShifts] = useState<WorkShift[]>([]);
  const [settingsShiftsLoading, setSettingsShiftsLoading] = useState(false);
  const [settingsHolidays, setSettingsHolidays] = useState<Holiday[]>([]);
  const [settingsHolidaysLoading, setSettingsHolidaysLoading] = useState(false);
  const [settingsHolidayYear, setSettingsHolidayYear] = useState(new Date().getFullYear());
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authBootstrapping, setAuthBootstrapping] = useState(true);

  const unreadCount = notifList.filter(n => !n.read).length;
  const isAdmin = currentUser?.role === "admin";

  useEffect(() => {
    if (!isAdmin) setAdminView(false);
  }, [isAdmin]);

  useEffect(() => {
    void (async () => {
      try {
        if (getToken()) {
          const user = await fetchProfile();
          setCurrentUser(user);
          setEmail(user.email);
          setActiveNavRoute("dashboard");
          setActiveTab(user.role === "admin" ? "admin" : "home");
          setScreen(user.role === "admin" ? "admin" : "home");
        } else {
          setScreen("login");
        }
      } catch {
        setScreen("login");
      } finally {
        setAuthBootstrapping(false);
      }
    })();
  }, []);
  useEffect(() => { document.documentElement.classList.toggle("dark", darkMode); }, [darkMode]);
  useEffect(() => { setOvertimePage(1); }, [overtimeFilter, adminView]);
  useEffect(() => { setOvertimeAdminPage(1); }, [adminView, overtimeList.length]);
  useEffect(() => { setReimPage(1); }, [reimFilter, adminView]);
  useEffect(() => { setReimAdminPage(1); }, [adminView, reimList.length]);

  const fetchGeo = async () => {
    setGeoLoading(true);
    setGeoError(null);
    try {
      const geo = await getCurrentLocation();
      setCurrentGeo(geo);
    } catch (err) {
      setGeoError(err instanceof Error ? err.message : "Gagal mengambil lokasi");
      setCurrentGeo(null);
    } finally {
      setGeoLoading(false);
    }
  };

  useEffect(() => {
    if (screen === "attendance" && activeNavRoute === "attendance.gps") fetchGeo();
  }, [screen, activeNavRoute]);

  const loadAttendance = async () => {
    setHistoryLoading(true);
    try {
      const [records, todayData] = await Promise.all([
        fetchAttendanceHistory(),
        fetchAttendanceSummary(),
      ]);
      setHistoryList(records);
      setTodayRecord(todayData.record);
      setTodayHoliday(todayData.holiday ?? null);
      setTodayWorkShift(todayData.workShift ?? null);
      setAttSummary({
        hadir: todayData.summary.hadir ?? 0,
        telat: todayData.summary.telat ?? 0,
        izin: todayData.summary.izin ?? 0,
        cuti: todayData.summary.cuti ?? 0,
        sakit: todayData.summary.sakit ?? 0,
        absent: todayData.summary.absent ?? 0,
        wfh: todayData.summary.wfh ?? 0,
      });
    } catch {
      // tetap tampilkan UI meski gagal load
    } finally {
      setHistoryLoading(false);
    }
  };

  const loadNotifications = async () => {
    try {
      const items = await fetchNotifications();
      setNotifList(items);
    } catch {
      setNotifList([]);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!notifList.some((n) => !n.read)) return;
    setNotifList((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await markAllNotificationsRead();
    } catch {
      await loadNotifications();
      setAbsenNotice("Gagal menandai semua notifikasi sebagai dibaca");
    }
  };

  const loadChat = async () => {
    setChatLoading(true);
    try {
      const data = await fetchChatMessages({ limit: 80 });
      setChatRoom(data.room);
      setChatMessages(data.messages);
    } catch {
      setChatRoom(null);
      setChatMessages([]);
      setAbsenNotice("Gagal memuat chat");
    } finally {
      setChatLoading(false);
    }
  };

  const loadLeaves = async () => {
    try {
      const items = await fetchLeaves();
      setLeaveList((prev) => {
        const drafts = prev.filter((l) => l.id.startsWith("REQ-local-"));
        const merged = [...drafts, ...items];
        const seen = new Set<string>();
        return merged.filter((l) => {
          if (seen.has(l.id)) return false;
          seen.add(l.id);
          return true;
        });
      });
    } catch {
      setLeaveList((prev) => prev.filter((l) => l.id.startsWith("REQ-local-")));
    }
  };

  const loadReimbursements = async () => {
    try {
      const items = await fetchReimbursements();
      setReimList(items);
    } catch {
      setReimList([]);
    }
  };

  const loadAdminDashboard = async () => {
    try {
      const [dashboard, attendance] = await Promise.all([
        fetchAdminDashboard(),
        fetchAdminTodayAttendance(),
      ]);
      setAdminDashboard(dashboard);
      setAdminAttendance(attendance);
    } catch {
      setAdminDashboard(null);
      setAdminAttendance([]);
    }
  };

  const loadEmployees = async () => {
    setEmployeesLoading(true);
    try {
      const [users, depts, divisions] = await Promise.all([
        fetchEmployees(),
        fetchDepartments(),
        fetchAdminDivisions(),
      ]);
      setEmployeeList(users);
      setDepartments(depts);
      setAdminDivisions(divisions);
    } catch (err) {
      setEmployeeList([]);
      setDepartments([]);
      setAbsenNotice(err instanceof Error ? err.message : "Gagal memuat data karyawan");
    } finally {
      setEmployeesLoading(false);
    }
  };

  const refreshCurrentUser = async () => {
    if (!getToken()) return;
    setProfileLoading(true);
    try {
      const user = await fetchProfile();
      setCurrentUser(user);
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal memuat profil");
    } finally {
      setProfileLoading(false);
    }
  };

  const loadEmpDirectory = async () => {
    setEmpDirectoryLoading(true);
    try {
      const list = await fetchEmployeeDirectory();
      setEmpDirectory(list);
    } catch (err) {
      setEmpDirectory([]);
      setAbsenNotice(err instanceof Error ? err.message : "Gagal memuat direktori");
    } finally {
      setEmpDirectoryLoading(false);
    }
  };

  const loadEmpOrg = async () => {
    setEmpOrgLoading(true);
    try {
      const depts = await fetchEmployeeOrg();
      setEmpOrg(depts);
    } catch (err) {
      setEmpOrg([]);
      setAbsenNotice(err instanceof Error ? err.message : "Gagal memuat struktur organisasi");
    } finally {
      setEmpOrgLoading(false);
    }
  };

  const loadEmpContracts = async () => {
    setEmpContractsLoading(true);
    try {
      const list = await fetchMyContracts();
      setEmpContracts(list);
    } catch (err) {
      setEmpContracts([]);
      setAbsenNotice(err instanceof Error ? err.message : "Gagal memuat kontrak");
    } finally {
      setEmpContractsLoading(false);
    }
  };

  const loadEmpDocuments = async () => {
    setEmpDocumentsLoading(true);
    try {
      const list = await fetchMyDocuments();
      setEmpDocuments(list);
    } catch (err) {
      setEmpDocuments([]);
      setAbsenNotice(err instanceof Error ? err.message : "Gagal memuat dokumen");
    } finally {
      setEmpDocumentsLoading(false);
    }
  };

  const handleDownloadContract = async (contractId: number) => {
    setEmpContractDownloading(contractId);
    try {
      const file = await fetchContractFile(contractId);
      downloadDataFile(file.fileData, file.fileName ?? "kontrak.pdf", file.mimeType);
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal mengunduh kontrak");
    } finally {
      setEmpContractDownloading(null);
    }
  };

  const handleUploadDocument = async (payload: {
    docType: "ktp" | "ijazah" | "npwp" | "other";
    fileName: string;
    fileData: string;
    mimeType: string;
  }) => {
    setEmpDocUploading(true);
    try {
      const doc = await uploadMyDocument(payload);
      setEmpDocuments((prev) => [doc, ...prev]);
      setAbsenNotice("Dokumen berhasil diunggah");
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal mengunggah dokumen");
    } finally {
      setEmpDocUploading(false);
    }
  };

  const handleDownloadDocument = async (documentId: number) => {
    setEmpDocDownloading(documentId);
    try {
      const file = await fetchDocumentFile(documentId);
      downloadDataFile(file.fileData, file.fileName, file.mimeType);
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal mengunduh dokumen");
    } finally {
      setEmpDocDownloading(null);
    }
  };

  const handleSaveMyProfile = async (payload: {
    fullname: string;
    phone: string;
    profilePhoto: string | null;
  }) => {
    setFormSubmitting(true);
    try {
      const user = await updateMyProfile(payload);
      setCurrentUser(user);
      setAbsenNotice("Profil berhasil disimpan");
      setScreen("profile");
      setActiveTab("profile");
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal menyimpan profil");
      throw err;
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleExportAdminAttendance = async (period: HistFilter) => {
    if (!isAdmin || attExporting) return;
    setAttExportMenuOpen(false);
    setAttExporting(period);
    try {
      await exportAttendanceExcel({
        records: historyList,
        filter: period,
        teamExport: true,
      });
      const label =
        period === "daily"
          ? "harian"
          : period === "weekly"
            ? "mingguan"
            : period === "monthly"
              ? "bulanan"
              : "tahunan";
      setAbsenNotice(`Export absensi ${label} berhasil diunduh`);
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal mengekspor absensi");
    } finally {
      setAttExporting(null);
    }
  };

  const loadAdminDepts = async () => {
    setAdminDeptsLoading(true);
    try {
      const depts = await fetchAdminDepartments();
      setDepartments(depts);
    } catch (err) {
      setDepartments([]);
      setAbsenNotice(err instanceof Error ? err.message : "Gagal memuat departemen");
    } finally {
      setAdminDeptsLoading(false);
    }
  };

  const loadAdminPositions = async () => {
    setAdminPositionsLoading(true);
    try {
      const [positions, depts] = await Promise.all([fetchAdminPositions(), fetchAdminDepartments()]);
      setAdminPositions(positions);
      setDepartments(depts);
    } catch (err) {
      setAdminPositions([]);
      setAbsenNotice(err instanceof Error ? err.message : "Gagal memuat jabatan");
    } finally {
      setAdminPositionsLoading(false);
    }
  };

  const loadAdminDivisions = async () => {
    setAdminDivisionsLoading(true);
    try {
      const [divisions, depts] = await Promise.all([fetchAdminDivisions(), fetchAdminDepartments()]);
      setAdminDivisions(divisions);
      setDepartments(depts);
    } catch (err) {
      setAdminDivisions([]);
      setAbsenNotice(err instanceof Error ? err.message : "Gagal memuat divisi");
    } finally {
      setAdminDivisionsLoading(false);
    }
  };

  const loadAdminStatuses = async () => {
    setAdminStatusesLoading(true);
    try {
      const list = await fetchAdminEmployeeStatuses();
      setAdminStatuses(list);
    } catch (err) {
      setAdminStatuses([]);
      setAbsenNotice(err instanceof Error ? err.message : "Gagal memuat status karyawan");
    } finally {
      setAdminStatusesLoading(false);
    }
  };

  const loadAdminStatusHistory = async (userId: number) => {
    setAdminStatusHistoryLoading(true);
    setAdminStatusUserId(userId);
    try {
      const history = await fetchStatusHistory(userId);
      setAdminStatusHistory(history);
    } catch {
      setAdminStatusHistory([]);
    } finally {
      setAdminStatusHistoryLoading(false);
    }
  };

  const loadAdminContracts = async () => {
    setAdminContractsLoading(true);
    try {
      const contracts = await fetchAdminContracts();
      setAdminContracts(contracts);
      if (employeeList.length === 0) void loadEmployees();
    } catch (err) {
      setAdminContracts([]);
      setAbsenNotice(err instanceof Error ? err.message : "Gagal memuat kontrak");
    } finally {
      setAdminContractsLoading(false);
    }
  };

  const loadAdminDocuments = async () => {
    setAdminDocumentsLoading(true);
    try {
      const docs = await fetchAdminDocuments(adminDocFilter);
      setAdminDocuments(docs);
    } catch (err) {
      setAdminDocuments([]);
      setAbsenNotice(err instanceof Error ? err.message : "Gagal memuat dokumen karyawan");
    } finally {
      setAdminDocumentsLoading(false);
    }
  };

  const withAdminEmpSave = async (fn: () => Promise<void>, successMsg: string) => {
    setAdminEmpSaving(true);
    try {
      await fn();
      setAbsenNotice(successMsg);
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setAdminEmpSaving(false);
    }
  };

  const withSettingsSave = async (fn: () => Promise<void>, successMsg: string) => {
    setSettingsSaving(true);
    try {
      await fn();
      setAbsenNotice(successMsg);
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSettingsSaving(false);
    }
  };

  const loadSettingsRoles = async () => {
    setSettingsRolesLoading(true);
    try {
      const roles = await fetchSettingsRoles();
      setSettingsRoles(roles);
    } catch (err) {
      setSettingsRoles([]);
      setAbsenNotice(err instanceof Error ? err.message : "Gagal memuat role");
    } finally {
      setSettingsRolesLoading(false);
    }
  };

  const loadSettingsPermissions = async () => {
    setSettingsPermLoading(true);
    try {
      const data = await fetchSettingsPermissions();
      setSettingsPermRoles(data.roles);
      setSettingsPermissions(data.permissions);
    } catch (err) {
      setSettingsPermRoles([]);
      setSettingsPermissions([]);
      setAbsenNotice(err instanceof Error ? err.message : "Gagal memuat permission");
    } finally {
      setSettingsPermLoading(false);
    }
  };

  const loadSettingsOffices = async () => {
    setSettingsOfficesLoading(true);
    try {
      const offices = await fetchSettingsOffices();
      setSettingsOffices(offices);
    } catch (err) {
      setSettingsOffices([]);
      setAbsenNotice(err instanceof Error ? err.message : "Gagal memuat lokasi kantor");
    } finally {
      setSettingsOfficesLoading(false);
    }
  };

  const loadSettingsWorkShifts = async () => {
    setSettingsShiftsLoading(true);
    try {
      const [shifts, depts] = await Promise.all([fetchSettingsWorkShifts(), fetchAdminDepartments()]);
      setSettingsShifts(shifts);
      setDepartments(depts);
    } catch (err) {
      setSettingsShifts([]);
      setAbsenNotice(err instanceof Error ? err.message : "Gagal memuat jam kerja");
    } finally {
      setSettingsShiftsLoading(false);
    }
  };

  const loadSettingsHolidays = async (year = settingsHolidayYear) => {
    setSettingsHolidaysLoading(true);
    try {
      const holidays = await fetchSettingsHolidays(year);
      setSettingsHolidays(holidays);
    } catch (err) {
      setSettingsHolidays([]);
      setAbsenNotice(err instanceof Error ? err.message : "Gagal memuat hari libur");
    } finally {
      setSettingsHolidaysLoading(false);
    }
  };

  const suggestEmployeeId = (users: EmployeeRecord[]) => {
    const nums = users
      .map((u) => {
        const m = u.employeeId.match(/(\d+)$/);
        return m ? Number(m[1]) : 0;
      })
      .filter((n) => n > 0);
    const next = (nums.length ? Math.max(...nums) : 0) + 1;
    return `EMP-${String(next).padStart(3, "0")}`;
  };

  const openAddEmployee = () => {
    setEmpEditId(null);
    setEmpForm({
      employeeId: suggestEmployeeId(employeeList),
      fullname: "",
      email: "",
      password: "",
      phone: "",
      nik: "",
      address: "",
      departmentId: departments[0] ? String(departments[0].id) : "",
      positionId: departments[0]?.positions[0] ? String(departments[0].positions[0].id) : "",
      divisionId: "",
      role: "employee",
      status: "active",
    });
    setEmpFormOpen(true);
  };

  const openEditEmployee = (emp: EmployeeRecord) => {
    setEmpEditId(emp.id);
    setEmpForm({
      employeeId: emp.employeeId,
      fullname: emp.fullname,
      email: emp.email,
      password: "",
      phone: emp.phone ?? "",
      nik: emp.nik ?? "",
      address: emp.address ?? "",
      departmentId: emp.departmentId ? String(emp.departmentId) : "",
      positionId: emp.positionId ? String(emp.positionId) : "",
      divisionId: emp.divisionId ? String(emp.divisionId) : "",
      role: emp.role,
      status: emp.status,
    });
    setEmpFormOpen(true);
  };

  const handleSaveEmployee = async () => {
    if (!empForm.fullname.trim() || !empForm.email.trim()) {
      setAbsenNotice("Nama dan email wajib diisi");
      return;
    }
    if (!empEditId && (!empForm.employeeId.trim() || empForm.password.length < 6)) {
      setAbsenNotice("ID karyawan dan password (min. 6 karakter) wajib diisi");
      return;
    }
    setFormSubmitting(true);
    try {
      const deptId = empForm.departmentId ? Number(empForm.departmentId) : undefined;
      const posId = empForm.positionId ? Number(empForm.positionId) : undefined;
      const divId = empForm.divisionId ? Number(empForm.divisionId) : null;
      if (empEditId) {
        await updateEmployee(empEditId, {
          fullname: empForm.fullname.trim(),
          phone: empForm.phone.trim() || undefined,
          nik: empForm.nik.trim() || undefined,
          address: empForm.address.trim() || undefined,
          departmentId: deptId,
          positionId: posId,
          divisionId: divId,
          role: empForm.role,
          status: empForm.status,
        });
        setAbsenNotice("Data karyawan diperbarui");
      } else {
        await createEmployee({
          employeeId: empForm.employeeId.trim(),
          fullname: empForm.fullname.trim(),
          email: empForm.email.trim(),
          password: empForm.password,
          phone: empForm.phone.trim() || undefined,
          nik: empForm.nik.trim() || undefined,
          address: empForm.address.trim() || undefined,
          departmentId: deptId,
          positionId: posId,
          divisionId: divId ?? undefined,
          role: empForm.role,
        });
        setAbsenNotice("Karyawan baru ditambahkan");
      }
      setEmpFormOpen(false);
      await loadEmployees();
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal menyimpan data karyawan");
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleDeleteEmployee = async () => {
    if (!empDeleteId) return;
    setFormSubmitting(true);
    try {
      await deleteEmployee(empDeleteId);
      setEmpDeleteId(null);
      setAbsenNotice("Karyawan dihapus");
      await loadEmployees();
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal menghapus karyawan");
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleLeaveDecision = async (reqId: string, status: "approved" | "rejected") => {
    try {
      await updateLeaveDecision(parseReqId(reqId), status);
      await loadLeaves();
      setAdminLeaveDetail(null);
      setAbsenNotice(status === "approved" ? "Pengajuan izin disetujui" : "Pengajuan izin ditolak");
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal memperbarui status izin");
    }
  };

  const handleReimbursementDecision = async (reimId: string, status: "approved" | "rejected") => {
    try {
      await updateReimbursementDecision(parseReimId(reimId), status, adminReimNote.trim() || undefined);
      await loadReimbursements();
      setAdminReimDetail(null);
      setAdminReimNote("");
      setAdminReimAudit([]);
      setAbsenNotice(status === "approved" ? "Reimbursement disetujui" : "Reimbursement ditolak");
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal memperbarui status reimbursement");
    }
  };

  const loadReimAudit = async (reimId: string) => {
    setReimAuditLoadingId(reimId);
    try {
      const { audit } = await fetchReimbursementDetail(parseReimId(reimId));
      setReimAuditById((prev) => ({ ...prev, [reimId]: audit }));
      return audit;
    } catch {
      setReimAuditById((prev) => ({ ...prev, [reimId]: [] }));
      return [] as ReimbursementAuditItem[];
    } finally {
      setReimAuditLoadingId(null);
    }
  };

  const openAdminReimDetail = async (r: Reimburse) => {
    setAdminReimNote("");
    setAdminReimDetail(r);
    setAdminReimAudit([]);
    const audit = await loadReimAudit(r.id);
    setAdminReimAudit(audit);
  };

  const formatReimAuditWhen = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const reimAuditActionLabel = (action: string) => {
    const map: Record<string, string> = {
      created: "Created",
      updated: "Updated",
      submitted: "Submitted",
      approved: "Approved",
      rejected: "Rejected",
    };
    return map[action] ?? action;
  };

  const renderReimAuditTimeline = (audit: ReimbursementAuditItem[], loading?: boolean) => (
    <div>
      <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: dim }}>Audit Trail</p>
      {loading ? (
        <p className="text-xs" style={{ color: dim }}>Memuat histori...</p>
      ) : audit.length === 0 ? (
        <p className="text-xs" style={{ color: dim }}>Belum ada histori</p>
      ) : (
        <div className="flex flex-col gap-2">
          {audit.map((a) => (
            <div
              key={a.id}
              className="rounded-xl px-3 py-2.5"
              style={{
                background: darkMode ? "rgba(255,255,255,0.03)" : "rgba(16,185,129,0.05)",
                border: `1px solid ${divC}`,
              }}
            >
              <p className="text-[10px] font-bold" style={{ color: dim }}>{formatReimAuditWhen(a.createdAt)}</p>
              <p className="text-xs font-bold mt-0.5" style={{ color: txt }}>
                {(a.actorRole === "admin" ? "Admin" : "Employee")}: {a.actorName ?? "—"}
              </p>
              <p className="text-xs mt-0.5" style={{ color: sub }}>
                Action: <span className="font-bold" style={{ color: txt }}>{reimAuditActionLabel(a.action)}</span>
              </p>
              <p className="text-xs" style={{ color: sub }}>
                Status:{" "}
                <span className="font-mono font-bold" style={{ color: txt }}>
                  {a.fromStatus ?? "—"} → {a.toStatus ?? "—"}
                </span>
              </p>
              {a.note ? (
                <p className="text-xs mt-1" style={{ color: dim }}>Note: {a.note}</p>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const resetReimForm = () => {
    setReimForm({
      date: "",
      project: "",
      purpose: "",
      advance: "",
      items: [{ desc: "", amount: "" }],
      receipt: "",
      receiptName: "",
      editingId: null,
    });
    if (reimReceiptRef.current) reimReceiptRef.current.value = "";
  };

  const openReimForm = (draft?: Reimburse) => {
    setShowReimCamera(false);
    if (draft) {
      setReimForm({
        date: draft.dateKey || "",
        project: draft.project === "—" ? "" : draft.project,
        purpose: draft.purpose,
        advance: draft.advance ? String(draft.advance) : "",
        items: draft.items.length
          ? draft.items.map((it) => ({ desc: it.desc, amount: String(it.amount) }))
          : [{ desc: "", amount: "" }],
        receipt: draft.receipt ?? "",
        receiptName: draft.receiptName ?? "",
        editingId: draft.id,
      });
    } else {
      resetReimForm();
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, "0");
      const dd = String(today.getDate()).padStart(2, "0");
      setReimForm((f) => ({ ...f, date: `${yyyy}-${mm}-${dd}` }));
    }
    setScreen("reimbursement-form");
  };

  const applyReimReceiptOcr = (dataUrl: string) => {
    void (async () => {
      setReimOcrLoading(true);
      setReimOcrProgress(0);
      try {
        const ocr = await scanReceiptImage(dataUrl, setReimOcrProgress);
        const merchant = ocr.merchant?.trim() || "";
        const amountStr = ocr.amount != null ? String(ocr.amount) : "";

        // Always map OCR into the form boxes after camera capture
        setReimForm((f) => ({
          ...f,
          date: ocr.date || f.date,
          project: merchant || f.project,
          purpose: merchant
            ? `Pembelian di ${merchant}`
            : f.purpose.trim() || "Pengeluaran dari struk",
          advance: f.advance.trim() ? f.advance : "0",
          items: [
            {
              desc: merchant || f.items[0]?.desc || "Pengeluaran dari struk",
              amount: amountStr || f.items[0]?.amount || "",
            },
          ],
        }));

        const bits: string[] = [];
        if (ocr.amount != null) bits.push(`Rp ${ocr.amount.toLocaleString("id-ID")}`);
        if (ocr.date) bits.push(ocr.date);
        if (merchant) bits.push(merchant);
        setAbsenNotice(
          bits.length > 0
            ? `OCR berhasil mengisi form: ${bits.join(" · ")}. Periksa & koreksi bila perlu.`
            : "OCR selesai, tapi data kurang jelas. Isi form secara manual."
        );
      } catch {
        setAbsenNotice("Gagal membaca struk (OCR). Receipt tetap tersimpan — isi form manual.");
      } finally {
        setReimOcrLoading(false);
        setReimOcrProgress(0);
      }
    })();
  };

  /** File picker: lampiran saja, tanpa OCR */
  const handleReimReceiptFile = (file: File | null) => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setAbsenNotice("Ukuran receipt maksimal 4 MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? "");
      setReimForm((f) => ({
        ...f,
        receipt: dataUrl,
        receiptName: file.name,
      }));
      setAbsenNotice("Receipt dari file tersimpan. Isi tanggal/toko/total secara manual.");
    };
    reader.readAsDataURL(file);
  };

  /** Kamera in-app: foto + OCR auto-isi */
  const handleReimCameraCapture = (photoDataUrl: string) => {
    setShowReimCamera(false);
    const stamp = new Date();
    const name = `struk-${stamp.getFullYear()}${String(stamp.getMonth() + 1).padStart(2, "0")}${String(stamp.getDate()).padStart(2, "0")}-${String(stamp.getHours()).padStart(2, "0")}${String(stamp.getMinutes()).padStart(2, "0")}.jpg`;
    setReimForm((f) => ({
      ...f,
      receipt: photoDataUrl,
      receiptName: name,
    }));
    applyReimReceiptOcr(photoDataUrl);
  };

  const buildReimPayload = (asDraft: boolean) => {
    const items = reimForm.items
      .filter((it) => it.desc && it.amount)
      .map((it) => ({ desc: it.desc, amount: parseInt(it.amount, 10) || 0 }));
    const total = items.reduce((s, it) => s + it.amount, 0);
    return {
      title: reimForm.purpose.trim(),
      description: reimForm.project.trim() || undefined,
      amount: total,
      advance: parseInt(reimForm.advance, 10) || 0,
      expenseDate: reimForm.date || undefined,
      items,
      receipt: reimForm.receipt || undefined,
      receiptName: reimForm.receiptName || undefined,
      status: (asDraft ? "draft" : "pending") as "draft" | "pending",
    };
  };

  const submitReimForm = async (asDraft: boolean) => {
    if (!reimForm.purpose.trim()) {
      setAbsenNotice("Tujuan / keperluan wajib diisi");
      return;
    }
    const payload = buildReimPayload(asDraft);
    if (!asDraft && payload.amount <= 0) {
      setAbsenNotice("Tambahkan minimal satu item pengeluaran");
      return;
    }
    setFormSubmitting(true);
    try {
      if (reimForm.editingId) {
        await updateReimbursement(parseReimId(reimForm.editingId), {
          ...payload,
          submit: !asDraft,
        });
      } else {
        await createReimbursement(payload);
      }
      await loadReimbursements();
      resetReimForm();
      setReimFilter(asDraft ? "draft" : "all");
      setScreen("reimbursement");
      setAbsenNotice(asDraft ? "Draft reimbursement disimpan" : "Pengajuan reimbursement dikirim");
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal menyimpan pengajuan");
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleSubmitDraftReim = async (reimId: string) => {
    try {
      await submitReimbursementDraft(parseReimId(reimId));
      await loadReimbursements();
      setAbsenNotice("Draft reimbursement dikirim");
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal mengirim draft");
    }
  };

  const handleExportReimbursement = async () => {
    try {
      const records =
        isAdmin && adminView
          ? reimList.filter((r) => r.status !== "draft")
          : isAdmin
            ? reimList.filter((r) => r.userId === currentUser?.id)
            : reimList;
      await exportReimbursementExcel({
        records,
        employeeName: currentUser?.fullname ?? "Karyawan",
        employeeEmail: currentUser?.email ?? "",
        department: currentUser?.department ?? "",
        adminView: Boolean(isAdmin && adminView),
      });
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal mengekspor Excel");
    }
  };

  const loadOvertime = async () => {
    try {
      const items = await fetchOvertime();
      setOvertimeList(items);
    } catch {
      setOvertimeList([]);
    }
  };

  const handleOvertimeDecision = async (ovtId: string, status: "approved" | "rejected") => {
    try {
      await updateOvertimeDecision(parseOvtId(ovtId), status);
      await loadOvertime();
      setAdminOvertimeDetail(null);
      setAbsenNotice(status === "approved" ? "Pengajuan lembur disetujui" : "Pengajuan lembur ditolak");
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal memperbarui status lembur");
    }
  };

  const loadAnnouncements = async () => {
    try {
      const items = await fetchAnnouncements();
      setAnnouncementList(items);
    } catch {
      setAnnouncementList([]);
    }
  };

  const openCreateAnnouncement = () => {
    setAnnouncementEditId(null);
    setAnnouncementForm({ title: "", body: "", priority: "normal" });
    setScreen("announcement-form");
  };

  const openEditAnnouncement = (item: AnnouncementItem) => {
    setAnnouncementEditId(item.id);
    setAnnouncementForm({ title: item.title, body: item.body, priority: item.priority });
    setScreen("announcement-form");
  };

  const handleSaveAnnouncement = async (publish: boolean) => {
    if (!announcementForm.title.trim() || !announcementForm.body.trim()) {
      setAbsenNotice("Judul dan isi pengumuman wajib diisi");
      return;
    }
    setFormSubmitting(true);
    try {
      if (announcementEditId) {
        await updateAnnouncement(announcementEditId, {
          title: announcementForm.title.trim(),
          body: announcementForm.body.trim(),
          priority: announcementForm.priority,
          ...(publish ? { status: "published" as const } : {}),
        });
        setAbsenNotice(publish ? "Pengumuman diterbitkan" : "Pengumuman diperbarui");
      } else {
        await createAnnouncement({
          title: announcementForm.title.trim(),
          body: announcementForm.body.trim(),
          priority: announcementForm.priority,
          publish,
        });
        setAbsenNotice(publish ? "Pengumuman diterbitkan" : "Draft pengumuman disimpan");
      }
      setScreen("announcements");
      await loadAnnouncements();
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal menyimpan pengumuman");
    } finally {
      setFormSubmitting(false);
    }
  };

  const handlePublishAnnouncement = async (id: number) => {
    setFormSubmitting(true);
    try {
      await updateAnnouncement(id, { status: "published" });
      setAbsenNotice("Pengumuman diterbitkan ke semua karyawan");
      await loadAnnouncements();
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal menerbitkan pengumuman");
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleArchiveAnnouncement = async (id: number) => {
    try {
      await updateAnnouncement(id, { status: "archived" });
      setAbsenNotice("Pengumuman diarsipkan");
      await loadAnnouncements();
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal mengarsipkan pengumuman");
    }
  };

  const handleDeleteAnnouncement = async () => {
    if (!announcementDeleteId) return;
    setFormSubmitting(true);
    try {
      await deleteAnnouncement(announcementDeleteId);
      setAnnouncementDeleteId(null);
      setAbsenNotice("Pengumuman dihapus");
      await loadAnnouncements();
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal menghapus pengumuman");
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleLogin = async () => {
    setLoginLoading(true);
    setLoginError(null);
    try {
      const user = await loginApi(email, password);
      setCurrentUser(user);
      setActiveNavRoute("dashboard");
      if (user.role === "admin") {
        setScreen("admin");
        setActiveTab("admin");
      } else {
        setScreen("home");
        setActiveTab("home");
      }
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Login gagal");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await logoutApi();
    setCurrentUser(null);
    setPassword("");
    setScreen("login");
  };

  useEffect(() => {
    if (screen === "home" || screen === "attendance") {
      loadAttendance();
    }
    if (screen === "notifications") loadNotifications();
    if (screen === "home" || screen === "leave" || isRequestScreen(screen)) loadLeaves();
    if (screen === "home" || screen === "reimbursement") loadReimbursements();
    if (screen === "home" || screen === "overtime") loadOvertime();
    if (screen === "home" || screen === "announcements") loadAnnouncements();
    if (screen === "chat") loadChat();
    if (screen === "admin") {
      loadAdminDashboard();
      loadLeaves();
      loadReimbursements();
      loadOvertime();
    }
    if (screen === "employees") loadEmployees();
    if (screen === "employee-directory") {
      loadEmpDirectory();
      loadEmpOrg();
    }
    if (screen === "employee-my-files") {
      loadEmpContracts();
      loadEmpDocuments();
    }
    if (screen === "employee-admin-organization") {
      loadAdminDepts();
      loadAdminPositions();
      loadAdminDivisions();
    }
    if (screen === "employee-admin-status") loadAdminStatuses();
    if (screen === "employee-admin-hr-files") {
      if (employeeList.length === 0) void loadEmployees();
      loadAdminContracts();
      loadAdminDocuments();
    }
    if (screen === "settings-roles") loadSettingsRoles();
    if (screen === "settings-permissions") loadSettingsPermissions();
    if (screen === "settings-offices") loadSettingsOffices();
    if (screen === "settings-work-hours") loadSettingsWorkShifts();
    if (screen === "settings-holidays") loadSettingsHolidays();
  }, [screen]);

  useEffect(() => {
    if (screen === "settings-holidays") loadSettingsHolidays(settingsHolidayYear);
  }, [settingsHolidayYear]);

  useEffect(() => {
    if (screen === "employee-admin-hr-files") loadAdminDocuments();
  }, [adminDocFilter]);

  useEffect(() => {
    if (screen === "employee-self") {
      void refreshCurrentUser();
    }
  }, [screen]);

  useEffect(() => {
    if (!absenNotice) return;
    const t = setTimeout(() => setAbsenNotice(null), 4000);
    return () => clearTimeout(t);
  }, [absenNotice]);

  const goNotif = () => {
    setPrevScreen(screen);
    setActiveNavRoute("comms.notifications");
    setScreen("notifications");
  };
  const doAbsen = (type: "masuk" | "keluar") => {
    if (isAdmin) {
      setAbsenNotice("Admin tidak absen masuk/pulang. Pantau absensi karyawan dari Riwayat Absensi.");
      navigateRoute("dashboard");
      return;
    }
    if (todayHoliday) {
      setAbsenNotice(`Hari ini libur: ${todayHoliday.name}. Absensi tidak tersedia.`);
      return;
    }
    setCameraBack(screen);
    setAbsenType(type);
    setScreen("camera");
  };

  const navigateRoute = (route: NavRoute) => {
    setMenuOpen(false);
    const role = isAdmin ? "admin" : "employee";
    const menuItems = filterMenuByRole(APP_MENU, role);
    const item = findMenuItemByRoute(menuItems, route);

    if (item && item.implemented === false) {
      setComingSoonMeta({ title: item.label, description: item.description });
      setActiveNavRoute(route);
      setScreen("coming-soon");
      setActiveTab("coming-soon");
      const parents = findParentIds(menuItems, route);
      if (parents) setExpandedMenus((p) => new Set([...p, ...parents]));
      return;
    }

    const action = resolveNavRoute(route, { isAdmin });
    setActiveNavRoute(route);
    setScreen(action.screen);
    setActiveTab(action.activeTab);
    if (action.attendanceTab) setAttendanceTab(action.attendanceTab);
    if (action.histFilter) setHistFilter(action.histFilter);
    if (action.leaveFilter) setLeaveFilter(action.leaveFilter);
    if (action.leaveTypeF) setLeaveTypeF(action.leaveTypeF);
    if (action.reimFilter) setReimFilter(action.reimFilter);
    if (action.overtimeFilter) setOvertimeFilter(action.overtimeFilter);
    if (action.adminView !== undefined) setAdminView(action.adminView);
    if (action.openEmpForm) {
      setEmpFormOpen(true);
      setEmpEditId(null);
    }
    const parents = findParentIds(menuItems, route);
    if (parents) setExpandedMenus((p) => new Set([...p, ...parents]));
    if (action.triggerCheckIn) {
      if (!isAdmin && !todayRecord?.checkIn) doAbsen("masuk");
    } else if (action.triggerCheckOut) {
      if (!isAdmin && todayRecord?.checkIn && !todayRecord?.checkOut) doAbsen("keluar");
    }
  };

  const navigate = (tab: string) => {
    if (tab === "profile") {
      setMenuOpen(false);
      setScreen("profile");
      return;
    }
    const legacy: Record<string, NavRoute> = {
      home: "dashboard",
      admin: "dashboard",
      attendance: isAdmin ? "attendance.history" : "attendance.gps",
      leave: "request.izin",
      overtime: "request.lembur",
      reimbursement: "request.reimburse",
      announcements: "comms.announcements",
      chat: "comms.chat",
      employees: "employees.list",
      notifications: "comms.notifications",
    };
    const route = legacy[tab];
    if (route) navigateRoute(route);
  };

  const goAttendanceTab = (tab: "absen" | "riwayat") => {
    setMenuOpen(false);
    setAttendanceTab(tab);
    navigateRoute(tab === "absen" ? "attendance.gps" : "attendance.history");
  };

  const goAdminApprovals = (target: "leave" | "reimbursement" | "overtime") => {
    const map: Record<string, NavRoute> = {
      leave: "leave.approval",
      reimbursement: "request.reimburse",
      overtime: "request.lembur",
    };
    navigateRoute(map[target]);
  };

  const handleCapture = async (photo: string, location: GeoLocationData) => {
    try {
      const record = await submitAttendance({
        type: absenType,
        photo,
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
        address: location.address,
      });
      setCapturedPhoto(photo);
      setAttendanceGeo(location);
      setCurrentGeo(location);
      setTodayRecord(record);
      await loadAttendance();
      setAttDetail({
        record,
        captureType: absenType,
        capturePhoto: photo,
        captureGeo: location,
      });
      setScreen("home");
      setActiveTab("home");
      setActiveNavRoute("dashboard");
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal menyimpan absensi");
      setScreen(cameraBack);
    }
  };

  // ── Shared visual tokens ────────────────────────────────────
  const glassBorderColor = darkMode ? "rgba(99,102,241,0.2)" : "rgba(99,102,241,0.15)";
  const glassBase = darkMode
    ? { background:"rgba(15,23,42,0.65)", backdropFilter:"blur(20px)", WebkitBackdropFilter:"blur(20px)" as const }
    : { background:"rgba(255,255,255,0.82)", backdropFilter:"blur(20px)", WebkitBackdropFilter:"blur(20px)" as const, boxShadow:"0 4px 24px rgba(99,102,241,0.07)" };
  const solidBorder = (color: string, width = "1px") => ({
    borderStyle: "solid" as const,
    borderTopWidth: width,
    borderRightWidth: width,
    borderBottomWidth: width,
    borderLeftWidth: width,
    borderTopColor: color,
    borderRightColor: color,
    borderBottomColor: color,
    borderLeftColor: color,
  });
  const glass = {
    ...glassBase,
    ...solidBorder(glassBorderColor),
  };
  const glassPanelEdge = {
    ...glassBase,
    borderRadius: 0,
    borderTopWidth: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
    borderRightWidth: "1px",
    borderRightStyle: "solid" as const,
    borderRightColor: glassBorderColor,
  };
  const glassHeaderEdge = {
    ...glassBase,
    borderRadius: 0,
    borderTopWidth: 0,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderBottomWidth: "1px",
    borderBottomStyle: "solid" as const,
    borderBottomColor: glassBorderColor,
  };
  const withAccentLeft = (color: string) => ({
    ...glassBase,
    ...solidBorder(glassBorderColor),
    borderLeftWidth: "3px",
    borderLeftColor: color,
  });
  const bgPage  = darkMode ? "linear-gradient(160deg,#070d1a 0%,#0f172a 55%,#1a1040 100%)" : "linear-gradient(160deg,#eef2ff 0%,#f0f4ff 60%,#f5f0ff 100%)";
  const txt     = darkMode ? "#f1f5f9" : "#0f172a";
  const sub     = darkMode ? "#94a3b8" : "#64748b";
  const dim     = darkMode ? "#64748b" : "#94a3b8";
  const divC    = darkMode ? "rgba(255,255,255,0.06)" : "rgba(99,102,241,0.08)";
  const hairlineB = { borderBottomWidth: "1px", borderBottomStyle: "solid" as const, borderBottomColor: divC };
  const hairlineT = { borderTopWidth: "1px", borderTopStyle: "solid" as const, borderTopColor: divC };
  const frameBorder = solidBorder(divC);
  const rowDivider = (show: boolean) =>
    show ? { borderBottomWidth: "1px", borderBottomStyle: "solid" as const, borderBottomColor: divC } : {};
  const dashedBorderColor = darkMode ? "rgba(99,102,241,0.3)" : "rgba(99,102,241,0.2)";
  const dashedUploadBorder = {
    borderStyle: "dashed" as const,
    borderTopWidth: "2px",
    borderRightWidth: "2px",
    borderBottomWidth: "2px",
    borderLeftWidth: "2px",
    borderTopColor: dashedBorderColor,
    borderRightColor: dashedBorderColor,
    borderBottomColor: dashedBorderColor,
    borderLeftColor: dashedBorderColor,
  };

  const requestUi = {
    txt,
    sub,
    dim,
    divC,
    darkMode,
    glass,
    hairlineT,
    rowDivider,
    withAccentLeft,
    dashedUploadBorder,
  };

  const employeeUi = {
    txt,
    sub,
    dim,
    divC,
    darkMode,
    glass,
    rowDivider,
    withAccentLeft,
  };

  const renderEmployeeShell = (
    title: string,
    children: React.ReactNode,
    opts?: { requireUser?: boolean; requireAdmin?: boolean; back?: () => void }
  ) => {
    if (opts?.requireAdmin && !isAdmin) {
      return (
        <div className="size-full flex flex-col overflow-hidden min-h-0" style={{ background: bgPage }}>
          {wrapWithNav(
            <>
              <Header title={title} back={opts?.back} />
              <NoticeBanner />
              <div className="px-5 py-16 text-center text-sm" style={{ color: sub }}>
                Akses ditolak. Hanya admin/HR yang dapat membuka halaman ini.
              </div>
            </>
          )}
        </div>
      );
    }
    if (opts?.requireUser && !currentUser) {
      return (
        <div className="size-full flex flex-col overflow-hidden min-h-0" style={{ background: bgPage }}>
          {wrapWithNav(
            <>
              <Header title={title} back={opts?.back} />
              <NoticeBanner />
              <div className="px-5 py-16 text-center text-sm" style={{ color: sub }}>
                {profileLoading ? "Memuat profil..." : "Gagal memuat profil. Silakan refresh atau login ulang."}
              </div>
            </>
          )}
        </div>
      );
    }
    return (
      <div className="size-full flex flex-col overflow-hidden min-h-0" style={{ background: bgPage }}>
        {wrapWithNav(
          <>
            <Header title={title} back={opts?.back} />
            {children}
          </>
        )}
      </div>
    );
  };

  const chatUi = {
    txt,
    sub,
    dim,
    divC,
    darkMode,
    glass,
    hairlineB,
    bgPage,
  };

  const resetRequestForm = () => {
    setRequestForm({ startDate: "", endDate: "", reason: "", notes: "", destination: "" });
    setRequestAttachments([]);
  };

  const openRequestForm = (kind: RequestKind, prefill?: Partial<RequestFormState>) => {
    setRequestForm({
      startDate: prefill?.startDate ?? "",
      endDate: prefill?.endDate ?? "",
      reason: prefill?.reason ?? "",
      notes: prefill?.notes ?? "",
      destination: prefill?.destination ?? "",
    });
    setRequestAttachments([]);
    setScreen(kindToFormScreen(kind));
  };

  const buildRequestReason = () => {
    const parts = [requestForm.reason.trim()];
    if (requestForm.destination?.trim()) {
      parts.push(`Tujuan: ${requestForm.destination.trim()}`);
    }
    return parts.filter(Boolean).join("\n");
  };

  const submitRequestForm = async (kind: RequestKind, asDraft: boolean) => {
    const reason = buildRequestReason();
    if (!reason) {
      setAbsenNotice("Alasan permohonan wajib diisi");
      return;
    }
    if (REQUEST_THEMES[kind].requiresAttachment && requestAttachments.length === 0 && !asDraft) {
      setAbsenNotice("Lampiran wajib untuk pengajuan ini");
      return;
    }
    const attachmentEncoded =
      requestAttachments.length > 0
        ? encodeRequestAttachments(requestAttachments)
        : undefined;
    const dur = calcRequestDuration(requestForm.startDate, requestForm.endDate);
    if (asDraft) {
      const entry: LeaveRequest = {
        id: `REQ-local-${Date.now()}`,
        type: kind,
        startDate: requestForm.startDate,
        endDate: requestForm.endDate,
        duration: dur,
        reason,
        attachment: attachmentEncoded,
        notes: requestForm.notes,
        status: "draft",
        createdAt: new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }),
      };
      setLeaveList((l) => [entry, ...l]);
      resetRequestForm();
      setScreen(kindToListScreen(kind));
      setLeaveFilter("draft");
      return;
    }
    setFormSubmitting(true);
    try {
      await createLeave({
        leaveType: LEAVE_TYPE_TO_API[kind],
        reason,
        startDate: requestForm.startDate,
        endDate: requestForm.endDate,
        attachment: attachmentEncoded,
      });
      await loadLeaves();
      resetRequestForm();
      setScreen(kindToListScreen(kind));
      setLeaveFilter("all");
    } catch (err) {
      setAbsenNotice(err instanceof Error ? err.message : "Gagal mengirim permohonan");
    } finally {
      setFormSubmitting(false);
    }
  };

  const openAttDetail = (record: AttendanceRecord) => setAttDetail({ record });

  const AttDetailModal = () => {
    if (!attDetail) return null;
    const { record, captureType, capturePhoto, captureGeo } = attDetail;
    const cfg = attendStatusCfg[record.status as keyof typeof attendStatusCfg];
    const masukPhoto = record.checkInPhoto ?? (captureType === "masuk" ? capturePhoto : undefined);
    const keluarPhoto = record.checkOutPhoto ?? (captureType === "keluar" ? capturePhoto : undefined);
    const lat = captureGeo?.latitude ?? record.latitude;
    const lng = captureGeo?.longitude ?? record.longitude;
    const acc = captureGeo?.accuracy ?? record.accuracy;
    const fullAddress = captureGeo?.address ?? record.location ?? "—";
    const isSuccess = !!captureType;

    return (
      <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(6px)" }} onClick={() => setAttDetail(null)}>
        <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl" style={{ ...glass, background: darkMode ? "rgba(15,23,42,0.95)" : "rgba(255,255,255,0.98)" }} onClick={(e) => e.stopPropagation()}>
          <div className="p-5 flex items-center justify-between" style={hairlineB}>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: isSuccess ? "#10b981" : "#6366f1" }}>
                {isSuccess ? "✓ Absensi Berhasil" : "Detail Absensi"}
              </p>
              <h2 className="text-lg font-black mt-0.5" style={{ color: txt }}>
                {captureType === "masuk" ? "Absen Masuk" : captureType === "keluar" ? "Absen Keluar" : record.date}
              </h2>
            </div>
            <button type="button" onClick={() => setAttDetail(null)} className="w-9 h-9 flex items-center justify-center rounded-xl hover:opacity-80" style={glass}>
              <X className="w-5 h-5" style={{ color: txt }} />
            </button>
          </div>

          <div className="p-5 flex flex-col gap-4">
            {(masukPhoto || keluarPhoto) && (
              <div className="flex flex-col gap-3">
                {masukPhoto && (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: dim }}>Foto Masuk</p>
                    <img src={masukPhoto} alt="Foto absen masuk" className="w-full rounded-2xl object-cover max-h-48" style={frameBorder} />
                  </div>
                )}
                {keluarPhoto && (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: dim }}>Foto Keluar</p>
                    <img src={keluarPhoto} alt="Foto absen keluar" className="w-full rounded-2xl object-cover max-h-48" style={frameBorder} />
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Tanggal", value: record.date, mono: false },
                { label: "Status", value: cfg.label, mono: false },
                { label: "Jam Masuk", value: formatCheckIn(record.checkIn), mono: true },
                { label: "Jam Keluar", value: formatCheckOut(record.checkOut), mono: true },
                ...(record.workingHours != null ? [{ label: "Durasi Kerja", value: `${record.workingHours} jam`, mono: false }] : []),
                ...(acc != null ? [{ label: "Akurasi GPS", value: `±${Math.round(acc)} m`, mono: false }] : []),
              ].map(({ label, value, mono }) => (
                <div key={label} className="rounded-xl p-3" style={{ background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)" }}>
                  <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: dim }}>{label}</p>
                  <p className="text-sm font-bold mt-1" style={{ color: txt, fontFamily: mono ? "'JetBrains Mono',monospace" : undefined }}>{value}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl p-3" style={{ background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)" }}>
              <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: dim }}>Lokasi Absensi</p>
              <p className="text-sm leading-relaxed" style={{ color: txt }}>{fullAddress}</p>
              {lat != null && lng != null && (
                <p className="text-xs mt-2 font-mono" style={{ color: sub }}>
                  {formatLatitude(lat)} · {formatLongitude(lng)}
                </p>
              )}
              {lat != null && lng != null && (
                <a
                  href={`https://www.google.com/maps?q=${lat},${lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 mt-2 text-xs font-bold"
                  style={{ color: "#6366f1" }}
                >
                  <MapPin className="w-3.5 h-3.5" /> Buka di Google Maps
                </a>
              )}
            </div>

            <button type="button" onClick={() => setAttDetail(null)} className="w-full py-3.5 rounded-2xl font-bold text-white hover:opacity-90" style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}>
              Tutup
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderAdminLeaveReviewModal = () => {
    if (!adminLeaveDetail) return null;
    const req = adminLeaveDetail;
    const tcfg = leaveCfgMap[req.type];
    const name = req.employeeName ?? "Karyawan";
    return (
      <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(6px)" }} onClick={() => setAdminLeaveDetail(null)}>
        <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl" style={{ ...glass, background: darkMode ? "rgba(15,23,42,0.95)" : "rgba(255,255,255,0.98)" }} onClick={(e) => e.stopPropagation()}>
          <div className="p-5 flex items-center justify-between" style={hairlineB}>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#f59e0b" }}>Review Pengajuan Izin</p>
              <h2 className="text-lg font-black mt-0.5" style={{ color: txt }}>{name}</h2>
            </div>
            <button type="button" onClick={() => setAdminLeaveDetail(null)} className="w-9 h-9 flex items-center justify-center rounded-xl hover:opacity-80" style={glass}>
              <X className="w-5 h-5" style={{ color: txt }} />
            </button>
          </div>
          <div className="p-5 flex flex-col gap-4">
            <div className="flex items-center gap-3 p-3 rounded-2xl" style={{ background: tcfg.bg }}>
              <span className="text-3xl">{tcfg.emoji}</span>
              <div>
                <p className="text-sm font-black" style={{ color: txt }}>{req.type}</p>
                <p className="text-xs mt-0.5" style={{ color: dim, fontFamily: "'JetBrains Mono',monospace" }}>{req.id}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Tanggal Mulai", value: req.startDate },
                { label: "Tanggal Selesai", value: req.endDate },
                { label: "Durasi", value: `${req.duration} hari` },
                { label: "Diajukan", value: req.createdAt },
              ].map(({ label, value }) => (
                <div key={label} className="rounded-xl p-3" style={{ background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)" }}>
                  <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: dim }}>{label}</p>
                  <p className="text-sm font-bold mt-1" style={{ color: txt }}>{value}</p>
                </div>
              ))}
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: dim }}>Alasan Pengajuan</p>
              <p className="text-sm leading-relaxed rounded-xl p-3" style={{ color: txt, background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)" }}>{req.reason || "—"}</p>
            </div>
            {req.notes && (
              <div>
                <p className="text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: dim }}>Catatan Tambahan</p>
                <p className="text-sm leading-relaxed" style={{ color: sub }}>{req.notes}</p>
              </div>
            )}
            {req.attachment && (
              <AttachmentBlock
                raw={req.attachment}
                borderColor={divC}
                textColor={txt}
                subColor={sub}
              />
            )}
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => setAdminLeaveDetail(null)} className="flex-1 py-3 rounded-2xl text-sm font-bold hover:opacity-80" style={{ ...glass, color: txt }}>Tutup</button>
              <button type="button" onClick={() => handleLeaveDecision(req.id, "rejected")} className="flex-1 py-3 rounded-2xl text-sm font-bold hover:opacity-80" style={{ background: "rgba(239,68,68,0.15)", color: "#ef4444" }}>✕ Tolak</button>
              <button type="button" onClick={() => handleLeaveDecision(req.id, "approved")} className="flex-1 py-3 rounded-2xl text-sm font-bold text-white hover:opacity-90" style={{ background: "linear-gradient(135deg,#10b981,#059669)" }}>✓ Setuju</button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderAdminReimReviewModal = () => {
    if (!adminReimDetail) return null;
    const r = adminReimDetail;
    const name = r.employeeName ?? "Karyawan";
    const isImageReceipt = Boolean(r.receipt?.startsWith("data:image/"));
    return (
      <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(6px)" }} onClick={() => { setAdminReimDetail(null); setAdminReimNote(""); setAdminReimAudit([]); }}>
        <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl" style={{ ...glass, background: darkMode ? "rgba(15,23,42,0.95)" : "rgba(255,255,255,0.98)" }} onClick={(e) => e.stopPropagation()}>
          <div className="p-5 flex items-center justify-between" style={hairlineB}>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#f59e0b" }}>Review Reimbursement</p>
              <h2 className="text-lg font-black mt-0.5" style={{ color: txt }}>{name}</h2>
            </div>
            <button type="button" onClick={() => { setAdminReimDetail(null); setAdminReimNote(""); setAdminReimAudit([]); }} className="w-9 h-9 flex items-center justify-center rounded-xl hover:opacity-80" style={glass}>
              <X className="w-5 h-5" style={{ color: txt }} />
            </button>
          </div>
          <div className="p-5 flex flex-col gap-4">
            <div className="rounded-xl p-3" style={{ background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)" }}>
              <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: dim }}>ID · Tanggal</p>
              <p className="text-sm font-bold mt-1" style={{ color: txt, fontFamily: "'JetBrains Mono',monospace" }}>{r.id} · {r.date}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: dim }}>Tujuan / Keperluan</p>
              <p className="text-sm font-black" style={{ color: txt }}>{r.purpose}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: dim }}>Proyek</p>
              <p className="text-sm" style={{ color: sub }}>{r.project || "—"}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: dim }}>Rincian Pengeluaran</p>
              <div className="rounded-xl overflow-hidden" style={{ border: `1px solid ${divC}` }}>
                {r.items.map((it, i) => (
                  <div key={i} className="flex justify-between items-center px-3 py-2.5" style={rowDivider(i < r.items.length - 1)}>
                    <p className="text-sm" style={{ color: txt }}>{it.desc}</p>
                    <p className="text-sm font-bold" style={{ color: txt, fontFamily: "'JetBrains Mono',monospace" }}>{fmtRp(it.amount)}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Total", value: fmtRp(r.total), color: "#6366f1" },
                { label: "Uang Muka", value: fmtRp(r.advance), color: txt },
                { label: "Saldo", value: fmtRp(r.balance), color: r.balance >= 0 ? "#10b981" : "#ef4444" },
              ].map(({ label, value, color }) => (
                <div key={label} className="rounded-xl p-2.5 text-center" style={{ background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)" }}>
                  <p className="text-[10px] font-bold uppercase" style={{ color: dim }}>{label}</p>
                  <p className="text-xs font-black mt-1" style={{ color }}>{value}</p>
                </div>
              ))}
            </div>
            {r.receipt && (
              <div>
                <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: dim }}>Receipt / Bukti</p>
                <div className="rounded-xl p-3" style={{ background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)", border: `1px solid ${divC}` }}>
                  {isImageReceipt ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.receipt} alt={r.receiptName || "Receipt"} className="w-full max-h-56 object-contain rounded-lg mb-2" />
                  ) : (
                    <div className="flex items-center gap-2 mb-2">
                      <Paperclip className="w-4 h-4 text-indigo-400" />
                      <p className="text-sm font-bold" style={{ color: txt }}>{r.receiptName || "receipt.pdf"}</p>
                    </div>
                  )}
                  <a href={r.receipt} download={r.receiptName || "receipt"} target="_blank" rel="noreferrer" className="text-xs font-bold text-indigo-400 hover:underline">
                    Unduh / buka lampiran
                  </a>
                </div>
              </div>
            )}
            {renderReimAuditTimeline(adminReimAudit, reimAuditLoadingId === r.id)}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: dim }}>Catatan Keputusan (opsional)</p>
              <textarea
                rows={2}
                value={adminReimNote}
                onChange={(e) => setAdminReimNote(e.target.value)}
                placeholder="Alasan approve / reject..."
                className="w-full px-3.5 py-3 rounded-xl text-sm outline-none resize-none"
                style={{ background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)", border: `1px solid ${divC}`, color: txt }}
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => { setAdminReimDetail(null); setAdminReimNote(""); }} className="flex-1 py-3 rounded-2xl text-sm font-bold hover:opacity-80" style={{ ...glass, color: txt }}>Tutup</button>
              <button type="button" onClick={() => handleReimbursementDecision(r.id, "rejected")} className="flex-1 py-3 rounded-2xl text-sm font-bold hover:opacity-80" style={{ background: "rgba(239,68,68,0.15)", color: "#ef4444" }}>✕ Tolak</button>
              <button type="button" onClick={() => handleReimbursementDecision(r.id, "approved")} className="flex-1 py-3 rounded-2xl text-sm font-bold text-white hover:opacity-90" style={{ background: "linear-gradient(135deg,#10b981,#059669)" }}>✓ Setuju</button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderAdminOvertimeReviewModal = () => {
    if (!adminOvertimeDetail) return null;
    const req = adminOvertimeDetail;
    const name = req.employeeName ?? "Karyawan";
    return (
      <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(6px)" }} onClick={() => setAdminOvertimeDetail(null)}>
        <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl" style={{ ...glass, background: darkMode ? "rgba(15,23,42,0.95)" : "rgba(255,255,255,0.98)" }} onClick={(e) => e.stopPropagation()}>
          <div className="p-5 flex items-center justify-between" style={hairlineB}>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#f59e0b" }}>Review Pengajuan Lembur</p>
              <h2 className="text-lg font-black mt-0.5" style={{ color: txt }}>{name}</h2>
            </div>
            <button type="button" onClick={() => setAdminOvertimeDetail(null)} className="w-9 h-9 flex items-center justify-center rounded-xl hover:opacity-80" style={glass}>
              <X className="w-5 h-5" style={{ color: txt }} />
            </button>
          </div>
          <div className="p-5 flex flex-col gap-4">
            <div className="flex items-center gap-3 p-3 rounded-2xl" style={{ background: "rgba(245,158,11,0.15)" }}>
              <Timer className="w-8 h-8 text-amber-400" />
              <div>
                <p className="text-sm font-black" style={{ color: txt }}>Lembur · {req.durationHours} jam</p>
                <p className="text-xs mt-0.5" style={{ color: dim, fontFamily: "'JetBrains Mono',monospace" }}>{req.id}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Tanggal", value: req.date },
                { label: "Jam", value: `${req.startTime} – ${req.endTime}` },
                { label: "Durasi", value: `${req.durationHours} jam` },
                { label: "Diajukan", value: req.createdAt },
              ].map(({ label, value }) => (
                <div key={label} className="rounded-xl p-3" style={{ background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)" }}>
                  <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: dim }}>{label}</p>
                  <p className="text-sm font-bold mt-1" style={{ color: txt }}>{value}</p>
                </div>
              ))}
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: dim }}>Alasan Lembur</p>
              <p className="text-sm leading-relaxed rounded-xl p-3" style={{ color: txt, background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)" }}>{req.reason || "—"}</p>
            </div>
            {req.attachment && (
              <AttachmentBlock
                raw={req.attachment}
                accent="#d97706"
                accentBg="rgba(245,158,11,0.1)"
                borderColor={divC}
                textColor={txt}
                subColor={sub}
              />
            )}
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => setAdminOvertimeDetail(null)} className="flex-1 py-3 rounded-2xl text-sm font-bold hover:opacity-80" style={{ ...glass, color: txt }}>Tutup</button>
              <button type="button" onClick={() => handleOvertimeDecision(req.id, "rejected")} className="flex-1 py-3 rounded-2xl text-sm font-bold hover:opacity-80" style={{ background: "rgba(239,68,68,0.15)", color: "#ef4444" }}>✕ Tolak</button>
              <button type="button" onClick={() => handleOvertimeDecision(req.id, "approved")} className="flex-1 py-3 rounded-2xl text-sm font-bold text-white hover:opacity-90" style={{ background: "linear-gradient(135deg,#10b981,#059669)" }}>✓ Setuju</button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const selectedDeptPositions =
    departments.find((d) => String(d.id) === empForm.departmentId)?.positions ?? [];
  const selectedDeptDivisions = adminDivisions.filter(
    (d) =>
      !empForm.departmentId ||
      d.departmentId == null ||
      String(d.departmentId) === empForm.departmentId
  );

  const renderEmployeeFormModal = () => {
    if (!empFormOpen) return null;
    const inputStyle = {
      background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)",
      border: `1px solid ${divC}`,
      color: txt,
    };
    return (
      <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(6px)" }} onClick={() => !formSubmitting && setEmpFormOpen(false)}>
        <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl" style={{ ...glass, background: darkMode ? "rgba(15,23,42,0.95)" : "rgba(255,255,255,0.98)" }} onClick={(e) => e.stopPropagation()}>
          <div className="p-5 flex items-center justify-between" style={hairlineB}>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#6366f1" }}>{empEditId ? "Edit Karyawan" : "Tambah Karyawan"}</p>
              <h2 className="text-lg font-black mt-0.5" style={{ color: txt }}>{empEditId ? empForm.fullname || "Karyawan" : "Data Karyawan Baru"}</h2>
            </div>
            <button type="button" onClick={() => setEmpFormOpen(false)} disabled={formSubmitting} className="w-9 h-9 flex items-center justify-center rounded-xl hover:opacity-80" style={glass}>
              <X className="w-5 h-5" style={{ color: txt }} />
            </button>
          </div>
          <div className="p-5 flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold mb-1.5 uppercase tracking-widest" style={{ color: sub }}>ID Karyawan</label>
                <input value={empForm.employeeId} onChange={(e) => setEmpForm((f) => ({ ...f, employeeId: e.target.value }))} disabled={!!empEditId} className="w-full px-3 py-2.5 rounded-xl text-sm outline-none disabled:opacity-60" style={inputStyle} placeholder="EMP-001" />
              </div>
              <div>
                <label className="block text-[10px] font-bold mb-1.5 uppercase tracking-widest" style={{ color: sub }}>NIK</label>
                <input value={empForm.nik} onChange={(e) => setEmpForm((f) => ({ ...f, nik: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} placeholder="16 digit NIK" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold mb-1.5 uppercase tracking-widest" style={{ color: sub }}>Nama Lengkap</label>
                <input value={empForm.fullname} onChange={(e) => setEmpForm((f) => ({ ...f, fullname: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} placeholder="Nama karyawan" />
              </div>
              <div>
                <label className="block text-[10px] font-bold mb-1.5 uppercase tracking-widest" style={{ color: sub }}>Email</label>
                <input type="email" value={empForm.email} onChange={(e) => setEmpForm((f) => ({ ...f, email: e.target.value }))} disabled={!!empEditId} className="w-full px-3 py-2.5 rounded-xl text-sm outline-none disabled:opacity-60" style={inputStyle} placeholder="nama@perusahaan.com" />
              </div>
              <div>
                <label className="block text-[10px] font-bold mb-1.5 uppercase tracking-widest" style={{ color: sub }}>Telepon</label>
                <input value={empForm.phone} onChange={(e) => setEmpForm((f) => ({ ...f, phone: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} placeholder="+62 812-..." />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold mb-1.5 uppercase tracking-widest" style={{ color: sub }}>Alamat</label>
                <textarea
                  rows={2}
                  value={empForm.address}
                  onChange={(e) => setEmpForm((f) => ({ ...f, address: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl text-sm outline-none resize-none"
                  style={inputStyle}
                  placeholder="Alamat lengkap"
                />
              </div>
              {!empEditId && (
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold mb-1.5 uppercase tracking-widest" style={{ color: sub }}>Password</label>
                  <input type="password" value={empForm.password} onChange={(e) => setEmpForm((f) => ({ ...f, password: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} placeholder="Min. 6 karakter" />
                </div>
              )}
              <div>
                <label className="block text-[10px] font-bold mb-1.5 uppercase tracking-widest" style={{ color: sub }}>Departemen</label>
                <ThemedSelect
                  value={empForm.departmentId}
                  onChange={(deptId) => {
                    const dept = departments.find((d) => String(d.id) === deptId);
                    setEmpForm((f) => ({
                      ...f,
                      departmentId: deptId,
                      positionId: dept?.positions[0] ? String(dept.positions[0].id) : "",
                      divisionId: "",
                    }));
                  }}
                  options={[
                    { value: "", label: "— Pilih —" },
                    ...departments.map((d) => ({ value: String(d.id), label: d.name })),
                  ]}
                  darkMode={darkMode}
                  color={txt}
                  borderColor={divC}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold mb-1.5 uppercase tracking-widest" style={{ color: sub }}>Divisi</label>
                <ThemedSelect
                  value={empForm.divisionId}
                  onChange={(divisionId) => setEmpForm((f) => ({ ...f, divisionId }))}
                  options={[
                    { value: "", label: "— Pilih —" },
                    ...selectedDeptDivisions.map((d) => ({ value: String(d.id), label: d.name })),
                  ]}
                  darkMode={darkMode}
                  color={txt}
                  borderColor={divC}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold mb-1.5 uppercase tracking-widest" style={{ color: sub }}>Jabatan</label>
                <ThemedSelect
                  value={empForm.positionId}
                  onChange={(positionId) => setEmpForm((f) => ({ ...f, positionId }))}
                  options={[
                    { value: "", label: "— Pilih —" },
                    ...selectedDeptPositions.map((p) => ({ value: String(p.id), label: p.name })),
                  ]}
                  darkMode={darkMode}
                  color={txt}
                  borderColor={divC}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold mb-1.5 uppercase tracking-widest" style={{ color: sub }}>Role</label>
                <ThemedSelect
                  value={empForm.role}
                  onChange={(role) => setEmpForm((f) => ({ ...f, role: role as "admin" | "employee" }))}
                  options={[
                    { value: "employee", label: "Karyawan" },
                    { value: "admin", label: "Admin" },
                  ]}
                  darkMode={darkMode}
                  color={txt}
                  borderColor={divC}
                />
              </div>
              {empEditId && (
                <div>
                  <label className="block text-[10px] font-bold mb-1.5 uppercase tracking-widest" style={{ color: sub }}>Status</label>
                  <ThemedSelect
                    value={empForm.status}
                    onChange={(status) => setEmpForm((f) => ({ ...f, status: status as "active" | "inactive" }))}
                    options={[
                      { value: "active", label: "Aktif" },
                      { value: "inactive", label: "Nonaktif" },
                    ]}
                    darkMode={darkMode}
                    color={txt}
                    borderColor={divC}
                  />
                </div>
              )}
            </div>
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => setEmpFormOpen(false)} disabled={formSubmitting} className="flex-1 py-3 rounded-2xl text-sm font-bold hover:opacity-80" style={{ ...glass, color: txt }}>Batal</button>
              <button type="button" onClick={handleSaveEmployee} disabled={formSubmitting} className="flex-1 py-3 rounded-2xl text-sm font-bold text-white hover:opacity-90 disabled:opacity-60" style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}>
                {formSubmitting ? "Menyimpan..." : empEditId ? "Simpan Perubahan" : "Tambah Karyawan"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderEmployeeDeleteModal = () => {
    if (!empDeleteId) return null;
    const emp = employeeList.find((e) => e.id === empDeleteId);
    if (!emp) return null;
    return (
      <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(6px)" }} onClick={() => !formSubmitting && setEmpDeleteId(null)}>
        <div className="w-full max-w-sm rounded-3xl p-5" style={{ ...glass, background: darkMode ? "rgba(15,23,42,0.95)" : "rgba(255,255,255,0.98)" }} onClick={(e) => e.stopPropagation()}>
          <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#ef4444" }}>Hapus Karyawan</p>
          <h2 className="text-lg font-black mt-1 mb-2" style={{ color: txt }}>{emp.fullname}</h2>
          <p className="text-sm leading-relaxed mb-5" style={{ color: sub }}>
            Karyawan ini akan dihapus permanen beserta data terkait. Admin tidak dapat dihapus.
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setEmpDeleteId(null)} disabled={formSubmitting} className="flex-1 py-3 rounded-2xl text-sm font-bold hover:opacity-80" style={{ ...glass, color: txt }}>Batal</button>
            <button type="button" onClick={handleDeleteEmployee} disabled={formSubmitting} className="flex-1 py-3 rounded-2xl text-sm font-bold text-white hover:opacity-90 disabled:opacity-60" style={{ background: "linear-gradient(135deg,#ef4444,#dc2626)" }}>
              {formSubmitting ? "Menghapus..." : "Hapus"}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ── Shared micro-components ─────────────────────────────────
  const BellBtn = () => (
    <button onClick={goNotif} className="w-10 h-10 flex items-center justify-center rounded-xl relative transition-all hover:opacity-80" style={glass}>
      <Bell className="w-4 h-4" style={{color:txt}}/>
      {unreadCount>0 && <span className="absolute top-1 right-1 min-w-[16px] h-4 rounded-full flex items-center justify-center text-white font-black px-1" style={{fontSize:9,background:"#ef4444"}}>{unreadCount}</span>}
    </button>
  );
  const ProfileBtn = () => (
    <button
      type="button"
      onClick={() => navigate("profile")}
      className="w-10 h-10 flex items-center justify-center rounded-xl transition-all hover:opacity-80"
      style={{ ...glass, ...(screen === "profile" ? { background: "linear-gradient(135deg,#6366f1,#8b5cf6)" } : {}) }}
      aria-label="Profil"
    >
      <User className="w-4 h-4" style={{ color: screen === "profile" ? "#fff" : txt }} />
    </button>
  );
  const PageTopActions = () => (
    <div className="flex items-center gap-2 flex-shrink-0">
      <DarkBtn />
      <BellBtn />
      <ProfileBtn />
    </div>
  );
  const DarkBtn = () => (
    <button onClick={()=>setDarkMode(d=>!d)} className="w-10 h-10 flex items-center justify-center rounded-xl transition-all hover:opacity-80" style={glass}>
      {darkMode ? <Sun className="w-4 h-4 text-amber-400"/> : <Moon className="w-4 h-4 text-slate-500"/>}
    </button>
  );
  const NoticeBanner = () => {
    if (!absenNotice) return null;
    const isError = absenNotice.toLowerCase().includes("gagal") || absenNotice.toLowerCase().includes("error") || absenNotice.includes("luar radius");
    return (
      <div className="mx-5 mt-3 mb-1 px-4 py-3 rounded-2xl flex items-center gap-3" style={{
        background: isError ? "rgba(239,68,68,0.15)" : "rgba(16,185,129,0.15)",
        border: `1px solid ${isError ? "rgba(239,68,68,0.35)" : "rgba(16,185,129,0.35)"}`,
      }}>
        {isError ? <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0"/> : <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0"/>}
        <p className={`text-sm font-bold ${isError ? "text-red-400" : "text-emerald-400"}`}>{absenNotice}</p>
      </div>
    );
  };
  const Header = ({ title, back, right }:{ title:string; back?:()=>void; right?:React.ReactNode }) => (
    <div className="flex items-center justify-between px-5 pt-3 pb-4 flex-shrink-0">
      {back ? <button onClick={back} className="w-10 h-10 flex items-center justify-center rounded-xl hover:opacity-80" style={glass}><ArrowLeft className="w-5 h-5" style={{color:txt}}/></button> : <div className="w-10"/>}
      <h1 className="text-base font-bold flex-1 text-center" style={{color:txt}}>{title}</h1>
      <div className="flex items-center gap-2 min-w-[2.5rem] justify-end">{right}</div>
    </div>
  );

  const sidebarMenu = filterMenuByRole(APP_MENU, isAdmin ? "admin" : "employee");
  const attendanceNavStatus = {
    checkedIn: !!todayRecord?.checkIn,
    checkedOut: !!todayRecord?.checkOut,
  };

  const toggleMenuExpand = (id: string) => {
    setExpandedMenus((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const sidebarLogo = (
    <div className="flex items-center gap-3 px-1">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}>
        <Fingerprint className="w-5 h-5 text-white" />
      </div>
      <div className="min-w-0">
        <p className="text-base font-black tracking-tight" style={{ color: "#6366f1" }}>HR SYSTEM</p>
        <p className="text-[10px] font-medium uppercase tracking-widest" style={{ color: sub }}>Human Resources</p>
      </div>
    </div>
  );

  const wrapWithNav = (content: React.ReactNode, options?: { fill?: boolean }) => (
    <div className="flex flex-1 min-h-0 w-full h-full overflow-hidden">
      {/* Desktop sidebar */}
      <aside
        className="hidden lg:flex w-[260px] xl:w-[280px] flex-shrink-0 flex-col h-full"
        style={glassPanelEdge}
      >
        <div className="p-5 flex-shrink-0" style={hairlineB}>
          {sidebarLogo}
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto p-3">
          <AppSidebar
            items={sidebarMenu}
            activeRoute={activeNavRoute}
            expandedIds={expandedMenus}
            onToggleExpand={toggleMenuExpand}
            onNavigate={navigateRoute}
            txt={txt}
            sub={sub}
            dim={dim}
            attendanceStatus={attendanceNavStatus}
          />
        </div>
        <div className="p-4 flex-shrink-0" style={hairlineT}>
          {currentUser && (
            <button
              type="button"
              onClick={() => navigate("profile")}
              className="flex items-center gap-2.5 px-1 min-w-0 w-full text-left rounded-xl py-1 hover:opacity-90"
            >
              {currentUser.profilePhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={currentUser.profilePhoto} alt="" className="w-9 h-9 rounded-xl object-cover flex-shrink-0" />
              ) : (
                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-xs font-black flex-shrink-0" style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}>
                  {(currentUser.fullname ?? "U").split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold truncate" style={{ color: txt }}>{currentUser.fullname}</p>
                <p className="text-[10px] truncate capitalize" style={{ color: sub }}>{currentUser.role}</p>
              </div>
            </button>
          )}
        </div>
      </aside>

      {/* Main column */}
      <div className="flex flex-col flex-1 min-w-0 min-h-0 h-full">
        <header
          className="flex-shrink-0 flex items-center gap-2 px-3 sm:px-5 py-3"
          style={glassHeaderEdge}
        >
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl hover:opacity-80 flex-shrink-0"
            style={glass}
            aria-label="Buka menu"
          >
            <Menu className="w-5 h-5" style={{ color: txt }} />
          </button>
          <div className="flex-1 min-w-0 lg:hidden">{sidebarLogo}</div>
          <div className="hidden lg:block flex-1" />
          <PageTopActions />
        </header>
        <div
          className={
            options?.fill
              ? "flex-1 min-h-0 overflow-hidden flex flex-col"
              : "flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain pb-6"
          }
        >
          {content}
        </div>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <>
          <div
            className="fixed inset-0 z-[60] lg:hidden"
            style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)" }}
            onClick={() => setMenuOpen(false)}
          />
          <aside
            className="fixed top-0 left-0 bottom-0 w-[min(300px,88vw)] z-[70] flex flex-col lg:hidden"
            style={glassPanelEdge}
          >
            <div className="flex items-center justify-between p-4" style={hairlineB}>
              {sidebarLogo}
              <button type="button" onClick={() => setMenuOpen(false)} className="w-9 h-9 flex items-center justify-center rounded-xl hover:opacity-80" style={glass}>
                <X className="w-5 h-5" style={{ color: txt }} />
              </button>
            </div>
            <p className="px-5 pt-2 pb-1 text-xs truncate" style={{ color: sub }}>{currentUser?.fullname ?? "Menu"}</p>
            <div className="flex-1 overflow-y-auto p-3">
              <AppSidebar
                items={sidebarMenu}
                activeRoute={activeNavRoute}
                expandedIds={expandedMenus}
                onToggleExpand={toggleMenuExpand}
                onNavigate={navigateRoute}
                txt={txt}
                sub={sub}
                dim={dim}
                attendanceStatus={attendanceNavStatus}
              />
            </div>
          </aside>
        </>
      )}
    </div>
  );

  // ── BOOTSTRAP (restore session) ─────────────────────────────
  if (authBootstrapping) return (
    <div className="size-full flex items-center justify-center overflow-hidden" style={{ background: bgPage }}>
      <div className="flex flex-col items-center gap-6 text-center px-6">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20"
          style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}
        >
          <Fingerprint className="w-8 h-8 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-black mb-1" style={{ color: txt }}>HR System</h1>
          <p className="text-sm" style={{ color: sub }}>Memuat sesi Anda...</p>
        </div>
        <RefreshCw className="w-6 h-6 text-indigo-400 animate-spin" aria-hidden />
      </div>
    </div>
  );

  // ── LOGIN ───────────────────────────────────────────────────
  if (screen==="login") return (
    <div className="size-full flex items-center justify-center overflow-hidden p-5 sm:p-8" style={{background:bgPage}}>
      <div className="w-full max-w-[1080px] grid lg:grid-cols-[1.15fr_1fr] gap-10 lg:gap-14 xl:gap-16 items-center">

        {/* Brand panel — desktop */}
        <div className="hidden lg:flex items-center gap-7 xl:gap-9">
          <div className="shrink-0 w-[250px] xl:w-[270px]">
            <LoginHeroVisual darkMode={darkMode} />
          </div>
          <div className="flex-1 min-w-0 py-4">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6" style={{background:"linear-gradient(135deg,#6366f1,#8b5cf6)"}}>
              <Fingerprint className="w-7 h-7 text-white"/>
            </div>
            <h2 className="text-3xl xl:text-4xl font-black leading-[1.15] mb-3" style={{color:txt}}>
              HR<br/>System
            </h2>
            <p className="text-sm xl:text-base leading-relaxed max-w-[280px]" style={{color:sub}}>
              Absensi, reimbursement, dan manajemen izin karyawan dalam satu platform enterprise.
            </p>
            <div className="mt-7 flex flex-col gap-2.5">
              {[{Icon:Shield,t:"Foto & GPS Absensi"},{Icon:Receipt,t:"Expense Reimbursement"},{Icon:CalendarCheck,t:"Manajemen Izin & Cuti"}].map(({Icon,t})=>(
                <div key={t} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center text-indigo-400 flex-shrink-0" style={{background:"rgba(99,102,241,0.12)"}}>
                    <Icon className="w-3.5 h-3.5"/>
                  </div>
                  <span className="text-sm" style={{color:sub}}>{t}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Form */}
        <div className="w-full max-w-[400px] mx-auto lg:max-w-none">
          <div className="rounded-3xl p-7 sm:p-8" style={glass}>
            <div className="flex items-center justify-between mb-6">
              <div className="flex lg:hidden items-center gap-3">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{background:"linear-gradient(135deg,#6366f1,#8b5cf6)"}}>
                  <Fingerprint className="w-5 h-5 text-white"/>
                </div>
                <div>
                  <p className="text-xs font-black tracking-wide" style={{color:"#6366f1"}}>HR SYSTEM</p>
                  <p className="text-[10px]" style={{color:dim}}>Human Resources</p>
                </div>
              </div>
              <button onClick={()=>setDarkMode(d=>!d)} className="w-9 h-9 flex items-center justify-center rounded-xl hover:opacity-80 ml-auto" style={{background:darkMode?"rgba(255,255,255,0.06)":"rgba(99,102,241,0.08)"}}>
                {darkMode ? <Sun className="w-4 h-4 text-amber-400"/> : <Moon className="w-4 h-4 text-slate-500"/>}
              </button>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black mb-1 leading-tight" style={{color:txt}}>Selamat datang di HR System</h1>
            <p className="text-sm mb-6" style={{color:sub}}>Silakan masuk dengan akun Anda</p>

            <div className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-bold mb-2 uppercase tracking-wider" style={{color:sub}}>Email</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-400"/>
                  <input type="email" placeholder="nama@perusahaan.com" value={email} onChange={e=>setEmail(e.target.value)} className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none" style={{background:darkMode?"rgba(255,255,255,0.04)":"rgba(99,102,241,0.05)",border:`1px solid ${divC}`,color:txt}}/>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-2 uppercase tracking-wider" style={{color:sub}}>Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-400"/>
                  <input type={showPw?"text":"password"} placeholder="••••••••" value={password} onChange={e=>setPassword(e.target.value)} className="w-full pl-10 pr-10 py-3 rounded-xl text-sm outline-none" style={{background:darkMode?"rgba(255,255,255,0.04)":"rgba(99,102,241,0.05)",border:`1px solid ${divC}`,color:txt}}/>
                  <button type="button" onClick={()=>setShowPw(p=>!p)} className="absolute right-3.5 top-1/2 -translate-y-1/2" style={{color:dim}}>{showPw?<EyeOff className="w-4 h-4"/>:<Eye className="w-4 h-4"/>}</button>
                </div>
              </div>
              <div className="flex items-center justify-end">
                <button type="button" className="text-xs font-bold" style={{color:"#6366f1"}}>Lupa password?</button>
              </div>
              {loginError && (
                <p className="text-xs font-medium text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">{loginError}</p>
              )}
              <button type="button" onClick={handleLogin} disabled={loginLoading} className="w-full py-3 rounded-xl font-bold text-white hover:opacity-90 active:scale-[0.98] transition-transform disabled:opacity-60" style={{background:"linear-gradient(135deg,#4338ca,#7c3aed)"}}>{loginLoading ? "Memproses..." : "Masuk"}</button>
              <p className="text-[10px] text-center" style={{color:dim}}>Demo: user@payrollin.id / user123 · admin@payrollin.id / admin123</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // ── COMING SOON ─────────────────────────────────────────────
  if (screen === "coming-soon") {
    return wrapWithNav(
      <ModulePlaceholder
        title={comingSoonMeta?.title ?? "Modul"}
        description={comingSoonMeta?.description}
        darkMode={darkMode}
        txt={txt}
        sub={sub}
        glass={glass}
      />
    );
  }

  // ── HOME ────────────────────────────────────────────────────
  if (screen==="home") {
    const sumCards = [
      {label:"Hadir",value:String(attSummary.hadir),color:"#10b981",bg:"rgba(16,185,129,0.15)"},
      {label:"Telat",value:String(attSummary.telat), color:"#f59e0b",bg:"rgba(245,158,11,0.15)"},
      {label:"Izin", value:String(attSummary.izin), color:"#6366f1",bg:"rgba(99,102,241,0.15)"},
      {label:"Cuti", value:String(attSummary.cuti), color:"#8b5cf6",bg:"rgba(139,92,246,0.15)"},
    ];
    const hasCheckedIn = !!todayRecord?.checkIn;
    const hasCheckedOut = !!todayRecord?.checkOut;
    const canCheckIn = !hasCheckedIn;
    const canCheckOut = hasCheckedIn && !hasCheckedOut;
    return (
      <div className="size-full flex flex-col overflow-hidden min-h-0" style={{background:bgPage}}>
        {wrapWithNav(
          <>
          {absenNotice && (
            <div className="mx-5 mt-3 mb-1 px-4 py-3 rounded-2xl flex items-center gap-3" style={{background:"rgba(16,185,129,0.15)",border:"1px solid rgba(16,185,129,0.35)"}}>
              <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0"/>
              <div className="min-w-0">
                <p className="text-sm font-bold text-emerald-400">{absenNotice}</p>
                {attendanceGeo && <p className="text-xs mt-0.5 truncate" style={{color:sub}}>{attendanceGeo.address}</p>}
              </div>
            </div>
          )}
          {/* Welcome */}
          <div className="flex items-center gap-3 px-5 pt-2 pb-3">
            {currentUser?.profilePhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={currentUser.profilePhoto} alt="" className="w-12 h-12 rounded-2xl object-cover flex-shrink-0" />
            ) : (
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-black text-base flex-shrink-0" style={{background:"linear-gradient(135deg,#6366f1,#8b5cf6)"}}>{(currentUser?.fullname ?? "U").split(" ").map(n=>n[0]).join("").slice(0,2).toUpperCase()}</div>
            )}
            <div>
              <p className="text-xs" style={{color:sub}}>Selamat datang,</p>
              <p className="font-bold text-sm" style={{color:txt}}>{currentUser?.fullname ?? "Karyawan"}</p>
              <p className="text-xs font-medium" style={{color:"#6366f1"}}>{currentUser?.position ?? "Staff"}</p>
            </div>
          </div>
          {/* Clock card */}
          <div className="mx-5 mt-2 rounded-3xl overflow-hidden relative" style={{background:"linear-gradient(135deg,#312e81,#4c1d95,#6d28d9)"}}>
            <div className="absolute top-0 right-0 w-40 h-40 rounded-full opacity-15" style={{background:"radial-gradient(circle,#fff,transparent 70%)",transform:"translate(20%,-20%)"}}/>
            <div className="relative p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-indigo-300 text-xs uppercase tracking-widest mb-2">Waktu Sekarang</p>
                  <LiveClock />
                </div>
                <div className="px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-200" style={{background:"rgba(255,255,255,0.15)"}}>WIB</div>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${hasCheckedOut ? "bg-emerald-400" : hasCheckedIn ? "bg-indigo-300 animate-pulse" : "bg-amber-400 animate-pulse"}`}/>
                <span className="text-indigo-200 text-sm">
                  {todayHoliday
                    ? `Libur · ${todayHoliday.name}`
                    : hasCheckedOut
                      ? `Selesai · Masuk ${todayRecord!.checkIn} · Keluar ${todayRecord!.checkOut}`
                      : hasCheckedIn
                        ? `Sudah absen masuk · ${todayRecord!.checkIn} · Belum pulang`
                        : "Belum absen hari ini"}
                </span>
              </div>
              {todayWorkShift && !todayHoliday && (
                <p className="mt-2 text-xs text-indigo-200/80">
                  Jam kerja · {todayWorkShift.name} {todayWorkShift.startTime}–{todayWorkShift.endTime}
                  {` · toleransi telat ${todayWorkShift.lateToleranceMinutes} mnt`}
                </p>
              )}
              <div className="mt-4 flex gap-3">
                {todayHoliday ? (
                  <div className="w-full py-3 rounded-2xl text-sm font-bold text-center text-amber-100" style={{background:"rgba(245,158,11,0.25)"}}>
                    Libur · Absensi ditutup
                  </div>
                ) : (
                  <>
                {canCheckIn && (
                  <button onClick={()=>doAbsen("masuk")} className="flex-1 py-3 rounded-2xl text-sm font-bold text-white flex items-center justify-center gap-2 hover:opacity-90 active:scale-95" style={{background:"rgba(255,255,255,0.22)"}}>
                    <Clock className="w-4 h-4"/> Absen Masuk
                  </button>
                )}
                {canCheckOut && (
                  <button onClick={()=>doAbsen("keluar")} className={`${canCheckIn ? "flex-1" : "w-full"} py-3 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 hover:opacity-90 active:scale-95`} style={{background:"rgba(0,0,0,0.25)",color:"rgba(255,255,255,0.85)"}}>
                    <LogOut className="w-4 h-4"/> Absen Keluar
                  </button>
                )}
                {hasCheckedOut && (
                  <div className="w-full py-3 rounded-2xl text-sm font-bold text-center text-emerald-200" style={{background:"rgba(16,185,129,0.2)"}}>
                    Absensi hari ini selesai ✓
                  </div>
                )}
                  </>
                )}
              </div>
            </div>
          </div>
          {/* Summary */}
          <div className="px-5 mt-5">
            <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{color:sub}}>Rekap Juli 2026</p>
            <div className="grid grid-cols-4 gap-2.5">
              {sumCards.map(c=>(
                <div key={c.label} className="rounded-2xl p-3 text-center" style={{background:c.bg,border:`1px solid ${c.color}30`}}>
                  <p className="text-2xl font-black" style={{color:c.color}}>{c.value}</p>
                  <p className="text-xs mt-0.5" style={{color:sub}}>{c.label}</p>
                </div>
              ))}
            </div>
          </div>
          {/* Recent */}
          <div className="px-5 mt-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold uppercase tracking-widest" style={{color:sub}}>Riwayat Terbaru</p>
              <button onClick={()=>goAttendanceTab("riwayat")} className="text-xs font-bold" style={{color:"#6366f1"}}>Lihat semua →</button>
            </div>
            <div className="flex flex-col gap-2.5">
              {historyList.length === 0 && !historyLoading && (
                <div className="rounded-2xl p-6 text-center" style={glass}>
                  <p className="text-sm" style={{color:sub}}>Belum ada riwayat absensi</p>
                </div>
              )}
              {historyList.slice(0,3).map((item)=>{
                const cfg=attendStatusCfg[item.status as keyof typeof attendStatusCfg];
                return (
                  <button key={item.id} type="button" onClick={()=>openAttDetail(item)} className="rounded-2xl p-4 flex items-center justify-between w-full text-left hover:opacity-90 active:scale-[0.99] transition-all" style={glass}>
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {(item.checkInPhoto || item.checkOutPhoto || item.photo) ? (
                        <img src={item.checkInPhoto ?? item.checkOutPhoto ?? item.photo ?? ""} alt="" className="w-12 h-12 rounded-xl object-cover flex-shrink-0" style={frameBorder} />
                      ) : (
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(99,102,241,0.15)" }}><ClipboardList className="w-5 h-5 text-indigo-400" /></div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-bold" style={{color:txt}}>{item.date}</p>
                        <p className="text-xs mt-0.5 truncate" style={{color:dim}}>
                          {formatTimeRange(item.checkIn, item.checkOut)}
                          {item.location && ` · ${item.location}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                      <span className={`px-2.5 py-1 rounded-xl text-xs font-bold ${cfg.color} ${cfg.bg}`}>{cfg.label}</span>
                      <ChevronRight className="w-4 h-4" style={{ color: dim }} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
                  </>
        )}
        <AttDetailModal />
      </div>
    );
  }

  // ── ATTENDANCE ──────────────────────────────────────────────
  if (screen==="attendance") {
    const latDisplay = currentGeo ? formatLatitude(currentGeo.latitude) : geoLoading ? "..." : "-";
    const lngDisplay = currentGeo ? formatLongitude(currentGeo.longitude) : geoLoading ? "..." : "-";
    const accDisplay = currentGeo ? `±${Math.round(currentGeo.accuracy)} meter` : geoLoading ? "..." : "-";
    const addrDisplay = currentGeo?.address ?? (geoError ?? "Aktifkan GPS untuk melihat lokasi");
    const gpsStatus = geoLoading ? "Mengambil lokasi..." : currentGeo ? `GPS Aktif · Akurasi ${accDisplay}` : "GPS tidak tersedia";
    const attHasCheckedIn = !!todayRecord?.checkIn;
    const attHasCheckedOut = !!todayRecord?.checkOut;
    const attCanCheckIn = !attHasCheckedIn;

    const isLiveGpsView = activeNavRoute === "attendance.gps";
    const isHistoryView = activeNavRoute === "attendance.history";
    const isCheckInView = activeNavRoute === "attendance.check-in";
    const isCheckOutView = activeNavRoute === "attendance.check-out";

    const periodHistory = filterAttendanceByPeriod(historyList, histFilter);
    const visibleHistory = periodHistory.filter(
      (item) =>
        !searchQ ||
        item.date.toLowerCase().includes(searchQ.toLowerCase()) ||
        (item.location ?? "").toLowerCase().includes(searchQ.toLowerCase()) ||
        (item.fullname ?? "").toLowerCase().includes(searchQ.toLowerCase())
    );
    const histTabs: { key: HistFilter; label: string }[] = [
      { key: "daily", label: "Harian" },
      { key: "weekly", label: "Mingguan" },
      { key: "monthly", label: "Bulanan" },
      { key: "yearly", label: "Tahunan" },
    ];

    return (
    <div className="size-full flex flex-col overflow-hidden min-h-0" style={{background:bgPage}}>
      {wrapWithNav(
          <div className="flex flex-col flex-1 min-h-0 overflow-y-auto pb-8">
        {!isLiveGpsView && <NoticeBanner />}

        {isLiveGpsView ? (
        <>
        <div className="flex items-center justify-between px-5 pt-3 pb-3 flex-shrink-0">
          <div className="w-10" />
          <h1 className="text-base font-bold flex-1 text-center" style={{color:txt}}>Live GPS Location</h1>
          <button type="button" onClick={fetchGeo} disabled={geoLoading} className="w-10 h-10 flex items-center justify-center rounded-xl hover:opacity-80 disabled:opacity-50" style={glass}><RefreshCw className={`w-4 h-4 ${geoLoading?"animate-spin":""}`} style={{color:txt}}/></button>
        </div>
        <div className="mx-5 rounded-3xl overflow-hidden relative" style={{ height: 260 }}>
          {currentGeo ? (
            <>
              <LocationMap
                latitude={currentGeo.latitude}
                longitude={currentGeo.longitude}
                accuracy={currentGeo.accuracy}
              />
              <div className="absolute top-3 left-3 z-[1000] px-3 py-1.5 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 pointer-events-none" style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(8px)" }}>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Lokasi Terdeteksi
              </div>
              <a
                href={`https://www.google.com/maps?q=${currentGeo.latitude},${currentGeo.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute bottom-3 right-3 z-[1000] px-3 py-1.5 rounded-xl text-xs font-bold text-white hover:opacity-90"
                style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(8px)" }}
              >
                Buka di Maps →
              </a>
            </>
          ) : (
            <div className="w-full h-full relative flex items-center justify-center" style={{ background: darkMode ? "linear-gradient(135deg,#0f2027,#203a43,#2c5364)" : "linear-gradient(135deg,#dbeafe,#ede9fe,#c7d2fe)" }}>
              {geoLoading ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-10 h-10 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin" />
                  <p className="text-sm font-medium" style={{ color: sub }}>Mengambil lokasi dari GPS...</p>
                </div>
              ) : (
                <div className="text-center px-6">
                  <MapPin className="w-10 h-10 text-indigo-400 mx-auto mb-2 opacity-60" />
                  <p className="text-sm font-medium" style={{ color: sub }}>{geoError ?? "Aktifkan GPS untuk melihat peta"}</p>
                  <button type="button" onClick={fetchGeo} className="mt-3 px-4 py-2 rounded-xl text-xs font-bold text-white" style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}>
                    Coba Lagi
                  </button>
                </div>
              )}
              <div className="absolute top-3 left-3 px-3 py-1.5 rounded-xl text-xs font-bold text-white flex items-center gap-1.5" style={{ background: "rgba(0,0,0,0.5)" }}>
                <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${geoError ? "bg-red-400" : "bg-amber-400"}`} />
                {geoError ? "GPS Error" : geoLoading ? "Mencari Lokasi..." : "GPS Belum Aktif"}
              </div>
            </div>
          )}
        </div>
        <div className="mx-5 mt-4 rounded-2xl p-4" style={glass}>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{background:"rgba(99,102,241,0.12)"}}><MapPin className="w-4 h-4 text-indigo-400"/></div>
            <div><p className="text-sm font-bold" style={{color:txt}}>Lokasi Saat Ini</p><p className="text-xs" style={{color:currentGeo?"#10b981":geoError?"#ef4444":"#f59e0b"}}>{gpsStatus}</p></div>
          </div>
          {geoError && !geoLoading && (
            <div className="mb-3 px-3 py-2 rounded-xl text-xs" style={{background:"rgba(239,68,68,0.12)",color:"#ef4444"}}>{geoError}</div>
          )}
          <div className="grid grid-cols-2 gap-2.5 mb-2.5">
            {[["Latitude",latDisplay],["Longitude",lngDisplay],["Akurasi GPS",accDisplay],["Status",currentGeo?"Terdeteksi":"Menunggu"]].map(([l,v])=>(
              <div key={l} className="rounded-xl p-2.5" style={{background:darkMode?"rgba(255,255,255,0.03)":"rgba(99,102,241,0.05)"}}>
                <p className="text-xs" style={{color:dim}}>{l}</p><p className="text-sm font-bold mt-0.5" style={{color:txt}}>{v}</p>
              </div>
            ))}
          </div>
          <div className="rounded-xl p-2.5" style={{background:darkMode?"rgba(255,255,255,0.03)":"rgba(99,102,241,0.05)"}}>
            <p className="text-xs" style={{color:dim}}>Alamat</p>
            <p className="text-sm mt-0.5 leading-relaxed" style={{color:txt}}>{addrDisplay}</p>
          </div>
        </div>
        <div className="mx-5 mt-4 mb-2 flex flex-col gap-3">
          {OFFICES.map((office) => (
            <div key={office.slug} className="rounded-2xl p-4" style={glass}>
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{background:"rgba(16,185,129,0.12)"}}><Building2 className="w-4 h-4 text-emerald-400"/></div>
                <div className="min-w-0">
                  <p className="text-sm font-bold" style={{color:txt}}>{office.name}</p>
                  <p className="text-xs mt-1 leading-relaxed" style={{color:sub}}>{office.address}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
        </>
        ) : isCheckInView || isCheckOutView ? (
        isAdmin ? (
        <>
        <div className="flex items-center justify-between px-5 pt-3 pb-3 flex-shrink-0">
          <div className="w-10" />
          <h1 className="text-base font-bold flex-1 text-center" style={{color:txt}}>Absensi Karyawan</h1>
          <div className="w-10" />
        </div>
        <div className="mx-5 mt-2 rounded-2xl p-5 text-center" style={glass}>
          <p className="text-sm font-bold" style={{ color: txt }}>Admin tidak absen masuk/pulang</p>
          <p className="text-xs mt-2" style={{ color: sub }}>
            Pantau kehadiran karyawan dari Dashboard atau Riwayat Absensi.
          </p>
          <button
            type="button"
            onClick={() => navigateRoute("attendance.history")}
            className="mt-4 w-full py-3 rounded-2xl text-sm font-bold text-white hover:opacity-90"
            style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}
          >
            Buka Riwayat Absensi
          </button>
        </div>
        </>
        ) : (
        <>
        <div className="flex items-center justify-between px-5 pt-3 pb-3 flex-shrink-0">
          <div className="w-10" />
          <h1 className="text-base font-bold flex-1 text-center" style={{color:txt}}>{isCheckInView ? "Check In" : "Check Out"}</h1>
          <div className="w-10" />
        </div>
        <div className="mx-5 mt-2 flex flex-col gap-3">
          {todayHoliday && (
            <div className="rounded-2xl p-4" style={{ ...glass, background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.35)" }}>
              <p className="text-sm font-bold" style={{ color: "#f59e0b" }}>Hari libur · {todayHoliday.name}</p>
              <p className="text-xs mt-1" style={{ color: sub }}>Absensi masuk/keluar ditutup sesuai Settings → Hari Libur.</p>
            </div>
          )}
          {!todayHoliday && todayWorkShift && (
            <div className="rounded-2xl px-4 py-3" style={glass}>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: sub }}>Jam Kerja</p>
              <p className="text-sm font-bold mt-1" style={{ color: txt }}>
                {todayWorkShift.name} · {todayWorkShift.startTime}–{todayWorkShift.endTime}
              </p>
              <p className="text-xs mt-0.5" style={{ color: dim }}>
                Status telat dihitung setelah {todayWorkShift.startTime} + toleransi {todayWorkShift.lateToleranceMinutes} menit
              </p>
            </div>
          )}
          {isCheckInView && attCanCheckIn && !todayHoliday && (
            <button onClick={()=>doAbsen("masuk")} className="w-full py-4 rounded-2xl font-bold text-white flex items-center justify-center gap-3 hover:opacity-90 active:scale-95" style={{background:"linear-gradient(135deg,#4338ca,#6d28d9)"}}><Clock className="w-5 h-5"/> Absen Masuk</button>
          )}
          {isCheckInView && attHasCheckedIn && (
            <div className="rounded-2xl p-4 flex items-center justify-between gap-3" style={{ ...glass, background: "rgba(16,185,129,0.1)" }}>
              <div className="flex items-center gap-3 min-w-0">
                <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-emerald-400">Sudah absensi masuk</p>
                  <p className="text-xs truncate" style={{ color: sub }}>Jam masuk · {todayRecord!.checkIn}</p>
                </div>
              </div>
              <button type="button" onClick={() => openAttDetail(todayRecord!)} className="flex-shrink-0 px-3 py-2 rounded-xl text-xs font-bold hover:opacity-90" style={{ ...glass, color: txt }}>Lihat Detail</button>
            </div>
          )}
          {isCheckOutView && attHasCheckedIn && !attHasCheckedOut && !todayHoliday && (
            <button onClick={()=>doAbsen("keluar")} className="w-full py-4 rounded-2xl font-bold flex items-center justify-center gap-3 hover:opacity-80 active:scale-95" style={{...glass,color:txt}}><LogOut className="w-5 h-5"/> Absen Keluar</button>
          )}
          {isCheckOutView && !attHasCheckedIn && (
            <div className="rounded-2xl p-4 text-center" style={glass}>
              <p className="text-sm font-bold" style={{ color: txt }}>Belum absen masuk</p>
              <p className="text-xs mt-1" style={{ color: sub }}>Lakukan check in terlebih dahulu sebelum check out.</p>
            </div>
          )}
          {isCheckOutView && attHasCheckedOut && (
            <div className="rounded-2xl p-4 flex flex-col gap-3" style={{ ...glass, background: "rgba(16,185,129,0.1)" }}>
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                <div>
                  <p className="text-sm font-bold text-emerald-400">Sudah absensi keluar</p>
                  <p className="text-xs" style={{ color: sub }}>Keluar · {todayRecord!.checkOut}</p>
                </div>
              </div>
              <button type="button" onClick={() => openAttDetail(todayRecord!)} className="w-full py-3 rounded-xl text-sm font-bold hover:opacity-90" style={{ ...glass, color: txt }}>Lihat Detail</button>
            </div>
          )}
        </div>
        </>
        )
        ) : isHistoryView ? (
        <>
        <div className="flex items-center justify-between px-5 pb-3 flex-shrink-0 relative">
          <div className="w-10" />
          <h1 className="text-base font-bold flex-1 text-center px-2" style={{color:txt}}>{isAdmin ? "Riwayat Absensi Karyawan" : "Riwayat Absensi"}</h1>
          {isAdmin ? (
            <div className="relative w-10 flex justify-end">
              <button
                type="button"
                disabled={!!attExporting || historyList.length === 0}
                onClick={() => setAttExportMenuOpen((o) => !o)}
                className="w-10 h-10 flex items-center justify-center rounded-xl hover:opacity-80 disabled:opacity-40"
                style={glass}
                title="Export Excel"
                aria-label="Export Excel"
              >
                {attExporting ? (
                  <div className="w-4 h-4 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin" />
                ) : (
                  <Download className="w-4 h-4" style={{ color: txt }} />
                )}
              </button>
              {attExportMenuOpen ? (
                <>
                  <button
                    type="button"
                    className="fixed inset-0 z-[40]"
                    aria-label="Tutup menu export"
                    onClick={() => setAttExportMenuOpen(false)}
                  />
                  <div
                    className="absolute right-0 top-11 z-[50] w-44 rounded-2xl overflow-hidden shadow-lg"
                    style={{ ...glass, background: darkMode ? "rgba(15,23,42,0.98)" : "rgba(255,255,255,0.98)" }}
                  >
                    <p className="px-3 pt-2.5 pb-1 text-[10px] font-bold uppercase tracking-widest" style={{ color: dim }}>
                      Export Excel
                    </p>
                    {([
                      ["daily", "Harian"],
                      ["weekly", "Mingguan"],
                      ["monthly", "Bulanan"],
                      ["yearly", "Tahunan"],
                    ] as const).map(([key, label], i, arr) => (
                      <button
                        key={key}
                        type="button"
                        disabled={!!attExporting}
                        onClick={() => void handleExportAdminAttendance(key)}
                        className="w-full px-3 py-2.5 text-left text-sm font-bold hover:opacity-80 disabled:opacity-50"
                        style={{
                          color: txt,
                          borderBottom: i < arr.length - 1 ? `1px solid ${divC}` : undefined,
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </>
              ) : null}
            </div>
          ) : (
            <div className="w-10" />
          )}
        </div>
        <NoticeBanner />
        <div className="px-5 mb-4"><div className="flex gap-1 p-1 rounded-2xl" style={glass}>{histTabs.map(({key,label})=>(<button key={key} type="button" onClick={()=>setHistFilter(key)} className="flex-1 py-2 rounded-xl text-xs font-bold" style={{background:histFilter===key?"linear-gradient(135deg,#4338ca,#6d28d9)":"transparent",color:histFilter===key?"#fff":dim}}>{label}</button>))}</div></div>
        <div className="px-5 mb-4">
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-2xl" style={glass}>
            <Search className="w-4 h-4 flex-shrink-0" style={{ color: dim }} />
            <input
              type="text"
              placeholder={isAdmin ? "Cari nama / tanggal / lokasi..." : "Cari riwayat..."}
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              className="flex-1 min-w-0 bg-transparent text-sm outline-none"
              style={{ color: txt }}
            />
          </div>
        </div>
        <div className="px-5 flex flex-col gap-2.5">
          {visibleHistory.length === 0 && !historyLoading && (
            <div className="rounded-2xl p-8 text-center" style={glass}>
              <p className="text-sm font-bold" style={{color:txt}}>Belum ada riwayat</p>
              <p className="text-xs mt-1" style={{color:sub}}>Tidak ada data absensi untuk periode {histTabs.find(t=>t.key===histFilter)?.label.toLowerCase()} ini</p>
            </div>
          )}
          {visibleHistory.map((item)=>{
            const cfg=attendStatusCfg[item.status as keyof typeof attendStatusCfg];
            const thumb = item.checkInPhoto ?? item.checkOutPhoto ?? item.photo;
            return (
              <button key={item.id} type="button" onClick={()=>openAttDetail(item)} className="rounded-2xl p-4 w-full text-left hover:opacity-90 active:scale-[0.99] transition-all" style={glass}>
                <div className="flex items-start gap-3 mb-3">
                  {thumb ? (
                    <img src={thumb} alt="" className="w-14 h-14 rounded-xl object-cover flex-shrink-0" style={frameBorder} />
                  ) : (
                    <div className="w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(99,102,241,0.12)" }}><ClipboardList className="w-6 h-6 text-indigo-400" /></div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {isAdmin && item.fullname ? (
                          <p className="text-sm font-bold truncate" style={{color:txt}}>{item.fullname}</p>
                        ) : null}
                        <p
                          className={isAdmin && item.fullname ? "text-xs mt-0.5" : "text-sm font-bold"}
                          style={{ color: isAdmin && item.fullname ? sub : txt }}
                        >
                          {item.date}
                        </p>
                      </div>
                      <span className={`px-2.5 py-1 rounded-xl text-xs font-bold flex-shrink-0 ${cfg.color} ${cfg.bg}`}>{cfg.label}</span>
                    </div>
                    <p className="text-xs mt-1" style={{ color: dim }}>Ketuk untuk lihat detail & foto</p>
                  </div>
                  <ChevronRight className="w-4 h-4 flex-shrink-0 mt-1" style={{ color: dim }} />
                </div>
                <div className="grid grid-cols-3 gap-2">{[["Masuk",formatCheckIn(item.checkIn)],["Keluar",formatCheckOut(item.checkOut)],["Lokasi",item.location??"—"]].map(([l,v])=>(<div key={l}><p className="text-xs" style={{color:dim}}>{l}</p><p className="text-sm font-bold mt-0.5 truncate" style={{color:l==="Keluar"&&!item.checkOut?dim:txt,fontFamily:l!=="Lokasi"?"'JetBrains Mono',monospace":undefined}}>{v}</p></div>))}</div>
              </button>
            );
          })}
        </div>
        </>
        ) : null}
          </div>
      )}
      <AttDetailModal />
    </div>
    );
  }

  // ── CAMERA ─────────────────────────────────────────────────
  if (screen==="camera") return (
    <AttendanceCamera
      absenType={absenType}
      onClose={() => setScreen(cameraBack)}
      onCapture={handleCapture}
    />
  );

  // ── ANNOUNCEMENT FORM (ADMIN) ────────────────────────────────
  if (screen === "announcement-form" && isAdmin) {
    return (
      <div className="size-full flex flex-col overflow-hidden min-h-0" style={{ background: bgPage }}>
        <div className="flex-1 overflow-y-auto pb-8">
          <Header title={announcementEditId ? "Edit Pengumuman" : "Buat Pengumuman"} back={() => setScreen("announcements")} right={<PageTopActions />} />
          <NoticeBanner />

          <div className="px-5 flex flex-col gap-4">
            <div className="rounded-2xl p-4" style={glass}>
              <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: sub }}>Judul</p>
              <input value={announcementForm.title} onChange={(e) => setAnnouncementForm((f) => ({ ...f, title: e.target.value }))} placeholder="Judul pengumuman..." className="w-full px-3.5 py-3 rounded-xl text-sm outline-none" style={{ background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)", border: `1px solid ${divC}`, color: txt }} />
            </div>

            <div className="rounded-2xl p-4" style={glass}>
              <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: sub }}>Prioritas</p>
              <div className="flex gap-2 flex-wrap">
                {(["normal", "important", "urgent"] as const).map((p) => {
                  const cfg = announcementPriorityCfg[p];
                  const active = announcementForm.priority === p;
                  return (
                    <button key={p} type="button" onClick={() => setAnnouncementForm((f) => ({ ...f, priority: p }))} className="px-4 py-2 rounded-xl text-xs font-bold" style={{ background: active ? cfg.bg : darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)", color: active ? cfg.color : dim, border: `1px solid ${active ? cfg.color : divC}` }}>
                      {cfg.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl p-4" style={glass}>
              <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: sub }}>Isi Pengumuman</p>
              <textarea rows={8} value={announcementForm.body} onChange={(e) => setAnnouncementForm((f) => ({ ...f, body: e.target.value }))} placeholder="Tulis pengumuman untuk seluruh karyawan..." className="w-full px-3.5 py-3 rounded-xl text-sm outline-none resize-none" style={{ background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)", border: `1px solid ${divC}`, color: txt }} />
            </div>

            <div className="flex gap-3">
              <button type="button" onClick={() => handleSaveAnnouncement(false)} disabled={formSubmitting} className="flex-1 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:opacity-80 disabled:opacity-50" style={{ ...glass, color: txt }}>
                <FileText className="w-4 h-4" /> {formSubmitting ? "Menyimpan..." : "Simpan Draft"}
              </button>
              <button type="button" onClick={() => handleSaveAnnouncement(true)} disabled={formSubmitting} className="flex-[2] py-4 rounded-2xl font-bold text-white flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50" style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}>
                <Megaphone className="w-4 h-4" /> {formSubmitting ? "Menerbitkan..." : "Terbitkan Sekarang"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── CHAT INTERNAL ────────────────────────────────────────────
  if (screen === "chat") {
    return (
      <div className="size-full flex flex-col overflow-hidden min-h-0" style={{ background: bgPage }}>
        {wrapWithNav(
          <>
            <Header title="Chat Internal" />
            <ChatPage
              currentUserId={currentUser?.id}
              room={chatRoom}
              messages={chatMessages}
              loading={chatLoading}
              sending={chatSending}
              onMessagesChange={setChatMessages}
              onRoomChange={setChatRoom}
              onSendingChange={setChatSending}
              onError={(msg) => setAbsenNotice(msg)}
              ui={chatUi}
              noticeBanner={<NoticeBanner />}
            />
          </>,
          { fill: true }
        )}
      </div>
    );
  }

  // ── ANNOUNCEMENTS ────────────────────────────────────────────
  if (screen === "announcements") {
    const visible = announcementList.filter((a) => {
      if (!isAdmin) return a.status === "published";
      if (announcementFilter === "all") return true;
      return a.status === announcementFilter;
    });

    return (
      <div className="size-full flex flex-col overflow-hidden min-h-0" style={{ background: bgPage }}>
        {wrapWithNav(
          <>
            <Header
              title="Pengumuman"
              right={
                isAdmin ? (
                  <button type="button" onClick={openCreateAnnouncement} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white hover:opacity-90" style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}>
                    <Plus className="w-3.5 h-3.5" /> Buat
                  </button>
                ) : undefined
              }
            />
            <NoticeBanner />

            {isAdmin && (
              <div className="px-5 mb-4">
                <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
                  {([["all", "Semua"], ["published", "Terbit"], ["draft", "Draft"], ["archived", "Arsip"]] as const).map(([key, lbl]) => (
                    <button key={key} onClick={() => setAnnouncementFilter(key)} className="flex-shrink-0 px-4 py-2 rounded-xl text-xs font-bold" style={{ background: announcementFilter === key ? "linear-gradient(135deg,#4338ca,#6d28d9)" : darkMode ? "rgba(255,255,255,0.06)" : "rgba(99,102,241,0.06)", color: announcementFilter === key ? "#fff" : dim, border: `1px solid ${announcementFilter === key ? "transparent" : divC}` }}>
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="px-5 flex flex-col gap-3 pb-24">
              {visible.length === 0 && (
                <div className="text-center py-16">
                  <Megaphone className="w-12 h-12 mx-auto mb-3 text-indigo-400 opacity-50" />
                  <p className="font-bold" style={{ color: txt }}>Belum ada pengumuman</p>
                  <p className="text-sm mt-1" style={{ color: sub }}>{isAdmin ? "Buat pengumuman pertama untuk tim" : "Pengumuman dari HR akan muncul di sini"}</p>
                </div>
              )}
              {visible.map((item) => {
                const pcfg = announcementPriorityCfg[item.priority];
                const scfg = announcementStatusCfg[item.status];
                const expanded = expandAnnouncement === item.id;
                const dateLabel = formatAnnouncementDate(item.publishedAt ?? item.createdAt);
                return (
                  <div key={item.id} className="rounded-2xl overflow-hidden" style={withAccentLeft(pcfg.color)}>
                    <button type="button" className="w-full p-4 text-left" onClick={() => setExpandAnnouncement(expanded ? null : item.id)}>
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0" style={{ background: pcfg.bg }}>
                          <Megaphone className="w-6 h-6" style={{ color: pcfg.color }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-black leading-snug" style={{ color: txt }}>{item.title}</p>
                            <div className="flex flex-col items-end gap-1 flex-shrink-0">
                              <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold" style={{ background: pcfg.bg, color: pcfg.color }}>{pcfg.label}</span>
                              {isAdmin && <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold" style={{ background: scfg.bg, color: scfg.color }}>{scfg.label}</span>}
                            </div>
                          </div>
                          <p className="text-xs mt-1.5 line-clamp-2" style={{ color: sub }}>{item.body}</p>
                          <p className="text-[10px] mt-2" style={{ color: dim }}>{item.authorName ?? "HR"} · {dateLabel}</p>
                        </div>
                      </div>
                    </button>
                    {expanded && (
                      <div className="px-4 py-4 flex flex-col gap-3" style={hairlineT}>
                        <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: txt }}>{item.body}</p>
                        {isAdmin && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {item.status === "draft" && (
                              <>
                                <button type="button" onClick={() => openEditAnnouncement(item)} className="px-3 py-2 rounded-xl text-xs font-bold" style={{ ...glass, color: txt }}><Edit3 className="w-3.5 h-3.5 inline mr-1" />Edit</button>
                                <button type="button" onClick={() => handlePublishAnnouncement(item.id)} disabled={formSubmitting} className="px-3 py-2 rounded-xl text-xs font-bold text-white" style={{ background: "linear-gradient(135deg,#10b981,#059669)" }}>Terbitkan</button>
                              </>
                            )}
                            {item.status === "published" && (
                              <button type="button" onClick={() => handleArchiveAnnouncement(item.id)} className="px-3 py-2 rounded-xl text-xs font-bold" style={{ ...glass, color: sub }}>Arsipkan</button>
                            )}
                            <button type="button" onClick={() => setAnnouncementDeleteId(item.id)} className="px-3 py-2 rounded-xl text-xs font-bold text-red-400" style={{ background: "rgba(239,68,68,0.1)" }}><Trash2 className="w-3.5 h-3.5 inline mr-1" />Hapus</button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {isAdmin && (
          <div className="fixed bottom-6 right-5 z-40 lg:hidden">
            <button onClick={openCreateAnnouncement} className="flex items-center gap-2 pl-4 pr-5 py-3.5 rounded-2xl text-white font-bold text-sm hover:opacity-90" style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)", boxShadow: "0 8px 32px rgba(99,102,241,0.45)" }}>
              <Plus className="w-5 h-5" /> Buat Pengumuman
            </button>
          </div>
        )}

        {announcementDeleteId && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(6px)" }} onClick={() => !formSubmitting && setAnnouncementDeleteId(null)}>
            <div className="w-full max-w-sm rounded-3xl p-5" style={{ ...glass, background: darkMode ? "rgba(15,23,42,0.95)" : "rgba(255,255,255,0.98)" }} onClick={(e) => e.stopPropagation()}>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#ef4444" }}>Hapus Pengumuman</p>
              <p className="text-sm mt-2 mb-5" style={{ color: sub }}>Pengumuman ini akan dihapus permanen.</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setAnnouncementDeleteId(null)} disabled={formSubmitting} className="flex-1 py-3 rounded-2xl text-sm font-bold" style={{ ...glass, color: txt }}>Batal</button>
                <button type="button" onClick={handleDeleteAnnouncement} disabled={formSubmitting} className="flex-1 py-3 rounded-2xl text-sm font-bold text-white" style={{ background: "linear-gradient(135deg,#ef4444,#dc2626)" }}>{formSubmitting ? "..." : "Hapus"}</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── NOTIFICATIONS ────────────────────────────────────────────
  if (screen==="notifications") {
    const ntypeCfg={reminder:{emoji:"⏰",bg:"rgba(245,158,11,0.15)"},approval:{emoji:"✅",bg:"rgba(16,185,129,0.15)"},announcement:{emoji:"📢",bg:"rgba(99,102,241,0.15)"},attendance:{emoji:"📍",bg:"rgba(99,102,241,0.15)"},system:{emoji:"🔔",bg:"rgba(148,163,184,0.15)"}};
    const tabs=["all","reminder","approval","announcement"];
    const filtered=notifTab==="all"?notifList:notifList.filter(n=>n.type===notifTab);
    const hasUnread = notifList.some((n) => !n.read);
    return (
      <div className="size-full flex flex-col overflow-hidden min-h-0" style={{background:bgPage}}>
        {wrapWithNav(
          <>
          <Header title="Notifikasi" right={
            <button
              type="button"
              onClick={() => void handleMarkAllNotificationsRead()}
              disabled={!hasUnread}
              className="text-sm font-bold disabled:opacity-40"
              style={{ color: "#6366f1" }}
            >
              Baca semua
            </button>
          }/>
          <div className="px-5 mb-4 flex gap-2 overflow-x-auto pb-1" style={{scrollbarWidth:"none"}}>
            {["Semua","Reminder","Approval","Pengumuman"].map((lbl,i)=>(
              <button key={lbl} onClick={()=>setNotifTab(tabs[i])} className="flex-shrink-0 px-4 py-2 rounded-xl text-xs font-bold" style={{background:notifTab===tabs[i]?"linear-gradient(135deg,#4338ca,#6d28d9)":darkMode?"rgba(255,255,255,0.07)":"rgba(99,102,241,0.06)",color:notifTab===tabs[i]?"#fff":dim,border:`1px solid ${notifTab===tabs[i]?"transparent":darkMode?"rgba(255,255,255,0.1)":"rgba(99,102,241,0.1)"}`}}>{lbl}</button>
            ))}
          </div>
          <div className="px-5 flex flex-col gap-2.5">
            {filtered.length===0&&<div className="text-center py-12"><p className="text-4xl mb-3">🔔</p><p className="font-bold" style={{color:txt}}>Belum ada notifikasi</p></div>}
            {filtered.map((n,i)=>{
              const cfg=ntypeCfg[n.type as keyof typeof ntypeCfg] ?? ntypeCfg.system;
              return (
                <div key={i} className="rounded-2xl p-4 flex items-start gap-3.5" style={{...glass,opacity:n.read?0.72:1}}>
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0" style={{background:cfg.bg}}>{cfg.emoji}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2"><p className="text-sm font-bold flex-1 truncate" style={{color:txt}}>{n.title}</p>{!n.read&&<span className="w-2 h-2 rounded-full bg-indigo-500 flex-shrink-0"/>}</div>
                    <p className="text-xs mt-1 leading-relaxed" style={{color:sub}}>{n.body}</p>
                    <p className="text-xs mt-2" style={{color:dim}}>{n.time}</p>
                  </div>
                </div>
              );
            })}
          </div>
                  </>
        )}
      </div>
    );
  }

  // ── PROFILE ──────────────────────────────────────────────────
  if (screen==="profile") {
    const initials = (currentUser?.fullname ?? "U").split(" ").map(n=>n[0]).join("").slice(0,2).toUpperCase();
    const menu: {
      Icon: typeof Edit3;
      label: string;
      color: string;
      danger?: boolean;
      disabled?: boolean;
    }[] = [
      { Icon: Edit3, label: "Edit Profil", color: "#6366f1" },
      { Icon: Settings, label: "Pengaturan", color: "#8b5cf6", disabled: true },
      { Icon: Lock, label: "Privasi & Keamanan", color: "#06b6d4", disabled: true },
      { Icon: LogOut, label: "Keluar", color: "#ef4444", danger: true },
    ];
    return (
      <div className="size-full flex flex-col overflow-hidden min-h-0" style={{background:bgPage}}>
        {wrapWithNav(
          <>
          <Header title="Profil" />
          <NoticeBanner />
          <div className="mx-5 mb-5 rounded-3xl overflow-hidden relative" style={{background:"linear-gradient(135deg,#312e81,#4c1d95,#6d28d9)"}}>
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-15" style={{background:"radial-gradient(circle,#fff,transparent 70%)",transform:"translate(25%,-25%)"}}/>
            <div className="relative p-6 text-center">
              {currentUser?.profilePhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={currentUser.profilePhoto}
                  alt="Foto profil"
                  className="w-24 h-24 rounded-3xl mx-auto mb-3 object-cover border-2 border-white/25"
                />
              ) : (
                <div className="w-24 h-24 rounded-3xl mx-auto mb-3 flex items-center justify-center text-white font-black text-2xl" style={{background:"rgba(255,255,255,0.2)"}}>{initials}</div>
              )}
              <h2 className="text-xl font-black text-white">{currentUser?.fullname ?? "Karyawan"}</h2>
              <p className="text-indigo-200 text-sm mt-0.5">{currentUser?.position ?? "—"}</p>
              <div className="flex justify-center gap-8 mt-4 pt-4 border-t border-white/15">
                {[[""+attSummary.hadir,"Hadir"],[""+attSummary.telat,"Telat"],[""+attSummary.cuti,"Cuti"]].map(([v,l])=>(<div key={l}><p className="text-white font-black text-lg">{v}</p><p className="text-indigo-200 text-xs">{l}</p></div>))}
              </div>
            </div>
          </div>
          <div className="px-5 mb-4">
            <div className="rounded-2xl overflow-hidden" style={glass}>
              {(isAdmin
                ? [
                    { Icon: Mail, label: "Email", value: currentUser?.email ?? "—" },
                    { Icon: Building2, label: "Departemen", value: currentUser?.department ?? "—" },
                    { Icon: User, label: "Posisi", value: currentUser?.position ?? "—" },
                    { Icon: Phone, label: "Telepon", value: currentUser?.phone ?? "—" },
                    { Icon: MapPin, label: "ID Karyawan", value: currentUser?.employeeId ?? "—" },
                  ]
                : [
                    { Icon: User, label: "Posisi", value: currentUser?.position ?? "—" },
                  ]
              ).map(({ Icon, label, value }, i, arr) => (
                <div key={label} className="flex items-center gap-4 px-4 py-3.5" style={rowDivider(i < arr.length - 1)}>
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-indigo-400" style={{ background: "rgba(99,102,241,0.1)" }}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs" style={{ color: dim }}>{label}</p>
                    <p className="text-sm font-bold" style={{ color: txt }}>{value}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="px-5">
            <div className="rounded-2xl overflow-hidden" style={glass}>
              {menu.map(({Icon,label,color,danger},i)=>(
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    if (danger) {
                      void handleLogout();
                      return;
                    }
                    if (label === "Edit Profil") {
                      navigateRoute("employees.my-profile");
                      return;
                    }
                    if (label === "Pengaturan") {
                      if (isAdmin) {
                        navigateRoute("settings.roles");
                      } else {
                        setComingSoonMeta({
                          title: "Pengaturan",
                          description: "Pengaturan akun akan segera tersedia. Untuk ubah nama/telepon, gunakan Edit Profil.",
                        });
                        setScreen("coming-soon");
                        setActiveTab("coming-soon");
                      }
                      return;
                    }
                    if (label === "Privasi & Keamanan") {
                      setComingSoonMeta({
                        title: "Privasi & Keamanan",
                        description: "Ubah password dan pengaturan privasi akan segera tersedia.",
                      });
                      setScreen("coming-soon");
                      setActiveTab("coming-soon");
                    }
                  }}
                  className="w-full flex items-center gap-4 px-4 py-3.5 text-left hover:opacity-75"
                  style={rowDivider(i < menu.length - 1)}
                >
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{background:`${color}18`,color}}><Icon className="w-4 h-4"/></div>
                  <span className="flex-1 text-sm font-bold" style={{color:danger?"#ef4444":txt}}>{label}</span>
                  {!danger&&<ChevronRight className="w-4 h-4" style={{color:dim}}/>}
                </button>
              ))}
            </div>
          </div>
                  </>
        )}
      </div>
    );
  }

  // ── OVERTIME FORM ────────────────────────────────────────────
  if (screen === "overtime-form") {
    const dur = calcOvertimeHours(overtimeForm.startTime, overtimeForm.endTime);

    const submitOvertime = async () => {
      if (!overtimeForm.date || !overtimeForm.reason.trim()) {
        setAbsenNotice("Tanggal dan alasan lembur wajib diisi");
        return;
      }
      if (dur <= 0) {
        setAbsenNotice("Jam selesai harus setelah jam mulai");
        return;
      }
      setFormSubmitting(true);
      try {
        await createOvertime({
          dateKey: overtimeForm.date,
          startTime: overtimeForm.startTime,
          endTime: overtimeForm.endTime,
          reason: overtimeForm.reason,
          attachment: overtimeAttachment
            ? encodeRequestAttachment(overtimeAttachment)
            : undefined,
        });
        await loadOvertime();
        setOvertimeForm({ date: "", startTime: "18:00", endTime: "21:00", reason: "" });
        setOvertimeAttachment(null);
        setOvertimeFilter("all");
        setScreen("overtime");
      } catch (err) {
        setAbsenNotice(err instanceof Error ? err.message : "Gagal mengirim pengajuan lembur");
      } finally {
        setFormSubmitting(false);
      }
    };

    return (
      <div className="size-full flex flex-col overflow-hidden min-h-0" style={{ background: bgPage }}>
        <div className="flex-1 overflow-y-auto pb-8">
          <Header title="Ajukan Lembur" back={() => setScreen("overtime")} right={<PageTopActions />} />

          <div className="px-5 mb-5">
            <div className="rounded-3xl overflow-hidden" style={{ background: "linear-gradient(135deg,#92400e,#b45309,#d97706)" }}>
              <div className="p-5">
                <p className="text-amber-200 text-xs uppercase tracking-widest mb-2">Pengajuan Lembur</p>
                <div className="flex items-center gap-3">
                  <Timer className="w-10 h-10 text-amber-200" />
                  <div>
                    <p className="text-3xl font-black text-white">{dur > 0 ? `${dur} jam` : "—"}</p>
                    <p className="text-amber-200 text-xs mt-0.5">Durasi lembur dihitung otomatis</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="px-5 mb-4 flex flex-col gap-4">
            <div className="rounded-2xl p-4" style={glass}>
              <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: sub }}>Tanggal Lembur</p>
              <input type="date" value={overtimeForm.date} onChange={(e) => setOvertimeForm((f) => ({ ...f, date: e.target.value }))}
                className="w-full px-3.5 py-3 rounded-xl text-sm outline-none"
                style={{ background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)", border: `1px solid ${divC}`, color: txt }} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl p-4" style={glass}>
                <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: sub }}>Jam Mulai</p>
                <input type="time" value={overtimeForm.startTime} onChange={(e) => setOvertimeForm((f) => ({ ...f, startTime: e.target.value }))}
                  className="w-full px-3.5 py-3 rounded-xl text-sm outline-none"
                  style={{ background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)", border: `1px solid ${divC}`, color: txt }} />
              </div>
              <div className="rounded-2xl p-4" style={glass}>
                <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: sub }}>Jam Selesai</p>
                <input type="time" value={overtimeForm.endTime} onChange={(e) => setOvertimeForm((f) => ({ ...f, endTime: e.target.value }))}
                  className="w-full px-3.5 py-3 rounded-xl text-sm outline-none"
                  style={{ background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)", border: `1px solid ${divC}`, color: txt }} />
              </div>
            </div>
            <div className="rounded-2xl p-4" style={glass}>
              <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: sub }}>Alasan Lembur</p>
              <textarea rows={4} placeholder="Jelaskan pekerjaan yang dilakukan saat lembur..." value={overtimeForm.reason} onChange={(e) => setOvertimeForm((f) => ({ ...f, reason: e.target.value }))}
                className="w-full px-3.5 py-3 rounded-xl text-sm outline-none resize-none"
                style={{ background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)", border: `1px solid ${divC}`, color: txt }} />
            </div>
            <div className="rounded-2xl p-4" style={glass}>
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold uppercase tracking-widest" style={{ color: sub }}>Lampiran (Opsional)</p>
                {overtimeAttachment && (
                  <button type="button" onClick={() => setOvertimeAttachment(null)} className="text-xs text-red-400 font-bold">Hapus</button>
                )}
              </div>
              <input
                ref={overtimeFileRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp,image/*,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  e.target.value = "";
                  if (!file) return;
                  void readFileAsRequestAttachment(file)
                    .then(setOvertimeAttachment)
                    .catch((err) =>
                      setAbsenNotice(err instanceof Error ? err.message : "Gagal membaca file")
                    );
                }}
              />
              {overtimeAttachment ? (
                <div className="flex flex-col gap-3">
                  {overtimeAttachment.data.startsWith("data:image/") && (
                    <img
                      src={overtimeAttachment.data}
                      alt={overtimeAttachment.name}
                      className="w-full max-h-40 object-contain rounded-xl"
                      style={{ background: "rgba(0,0,0,0.15)" }}
                    />
                  )}
                  <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.3)" }}>
                    <FileText className="w-5 h-5 text-emerald-400" />
                    <p className="text-sm font-bold text-emerald-400 flex-1 truncate">{overtimeAttachment.name}</p>
                    <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  </div>
                  <button
                    type="button"
                    onClick={() => overtimeFileRef.current?.click()}
                    className="text-xs font-bold self-start"
                    style={{ color: "#d97706" }}
                  >
                    Ganti file
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => overtimeFileRef.current?.click()}
                  className="w-full flex flex-col items-center gap-2 py-5 rounded-xl hover:opacity-80"
                  style={dashedUploadBorder}
                >
                  <FileUp className="w-5 h-5 text-indigo-400" />
                  <p className="text-xs font-bold" style={{ color: "#6366f1" }}>Upload Bukti Lembur</p>
                  <p className="text-[10px]" style={{ color: dim }}>Pilih dari folder · Foto / PDF maks. 4 MB</p>
                </button>
              )}
            </div>
          </div>

          <div className="px-5">
            <button onClick={submitOvertime} disabled={formSubmitting} className="w-full py-4 rounded-2xl font-bold text-white flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50" style={{ background: "linear-gradient(135deg,#b45309,#d97706)" }}>
              <Send className="w-4 h-4" /> {formSubmitting ? "Mengirim..." : "Kirim Pengajuan Lembur"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (screen === "overtime") {
    const statusTabs: [typeof overtimeFilter, string][] = [["all", "Semua"], ["pending", "Menunggu"], ["approved", "Disetujui"], ["rejected", "Ditolak"]];
    const visible = overtimeList.filter((o) => overtimeFilter === "all" || o.status === overtimeFilter);
    const pendingOt = overtimeList.filter((o) => o.status === "pending");
    const otPaged = paginateList(visible, overtimePage);
    const otAdminPaged = paginateList(pendingOt, overtimeAdminPage);
    const approvedHours = overtimeList.filter((o) => o.status === "approved").reduce((s, o) => s + o.durationHours, 0);
    const pendingHours = overtimeList.filter((o) => o.status === "pending").reduce((s, o) => s + o.durationHours, 0);

    return (
      <div className="size-full flex flex-col overflow-hidden min-h-0" style={{ background: bgPage }}>
        {wrapWithNav(
          <>
            <NoticeBanner />
            <div className="flex items-center justify-between gap-2 px-5 pt-1 pb-4 flex-shrink-0">
              <div className="flex items-center gap-1.5 min-w-[5.5rem] justify-start">
                {isAdmin && (
                  <button onClick={() => setAdminView((v) => !v)} className="w-9 h-9 flex items-center justify-center rounded-xl hover:opacity-80" style={{ ...glass, background: adminView ? "rgba(99,102,241,0.3)" : undefined }} title={adminView ? "Lihat pengajuan saya" : "Persetujuan tim"}>
                    {adminView ? <User className="w-4 h-4 text-indigo-400" /> : <Users className="w-4 h-4" style={{ color: txt }} />}
                  </button>
                )}
              </div>
              <h1 className="text-base font-bold text-center truncate px-1" style={{ color: txt }}>{adminView ? "Tim · Lembur" : "Lembur Saya"}</h1>
              <div className="flex items-center justify-end min-w-[5.5rem]">
                {!adminView && (
                  <button type="button" onClick={() => setScreen("overtime-form")} className="flex items-center gap-1 pl-2 pr-2.5 py-1.5 rounded-xl text-xs font-bold text-white hover:opacity-90 active:scale-95" style={{ background: "linear-gradient(135deg,#b45309,#d97706)", boxShadow: "0 8px 24px rgba(217,119,6,0.35)" }}>
                    <Plus className="w-3.5 h-3.5" /> Lembur
                  </button>
                )}
              </div>
            </div>

            {isAdmin && !adminView && (
              <div className="mx-5 mb-4 px-4 py-3 rounded-2xl flex items-center justify-between gap-3" style={{ background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.3)" }}>
                <p className="text-xs font-medium" style={{ color: txt }}>Mode personal. Untuk approve lembur karyawan, ketuk ikon <Users className="w-3.5 h-3.5 inline" /> di kiri atas.</p>
                <button type="button" onClick={() => setAdminView(true)} className="flex-shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold text-white" style={{ background: "linear-gradient(135deg,#b45309,#d97706)" }}>Mode Admin</button>
              </div>
            )}

            {!adminView && (
              <>
                <div className="mx-5 mb-4 rounded-3xl overflow-hidden" style={{ background: "linear-gradient(135deg,#92400e,#b45309,#d97706)" }}>
                  <div className="p-5 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl p-3 text-center" style={{ background: "rgba(255,255,255,0.12)" }}>
                      <p className="text-2xl font-black text-white">{approvedHours}</p>
                      <p className="text-xs text-amber-200">Jam Disetujui</p>
                    </div>
                    <div className="rounded-2xl p-3 text-center" style={{ background: "rgba(255,255,255,0.12)" }}>
                      <p className="text-2xl font-black text-white">{pendingHours}</p>
                      <p className="text-xs text-amber-200">Jam Menunggu</p>
                    </div>
                  </div>
                </div>

                <div className="px-5 mb-4">
                  <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
                    {statusTabs.map(([key, lbl]) => (
                      <button key={key} onClick={() => setOvertimeFilter(key)} className="flex-shrink-0 px-4 py-2 rounded-xl text-xs font-bold" style={{ background: overtimeFilter === key ? "linear-gradient(135deg,#b45309,#d97706)" : darkMode ? "rgba(255,255,255,0.06)" : "rgba(99,102,241,0.06)", color: overtimeFilter === key ? "#fff" : dim, border: `1px solid ${overtimeFilter === key ? "transparent" : divC}` }}>
                        {lbl} <span className="opacity-60">({key === "all" ? overtimeList.length : overtimeList.filter((o) => o.status === key).length})</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="px-5 flex flex-col gap-3 pb-8">
                  {visible.length === 0 && (
                    <div className="text-center py-12">
                      <Timer className="w-12 h-12 mx-auto mb-3 text-amber-400 opacity-50" />
                      <p className="font-bold" style={{ color: txt }}>Tidak ada pengajuan lembur</p>
                      <p className="text-sm mt-1" style={{ color: sub }}>Ajukan lembur dengan tombol di atas</p>
                    </div>
                  )}
                  {otPaged.slice.map((req) => {
                    const scfg = overtimeStatusCfg[req.status];
                    const expanded = expandOvertime === req.id;
                    return (
                      <div key={req.id} className="rounded-2xl overflow-hidden" style={glass}>
                        <button className="w-full p-4 text-left" onClick={() => setExpandOvertime(expanded ? null : req.id)}>
                          <div className="flex items-start gap-3">
                            <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(245,158,11,0.15)" }}>
                              <Timer className="w-6 h-6 text-amber-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="text-sm font-black" style={{ color: txt }}>{req.date}</p>
                                  <p className="text-xs mt-0.5" style={{ color: dim, fontFamily: "'JetBrains Mono',monospace" }}>{req.id}</p>
                                </div>
                                <span className="px-2.5 py-1 rounded-xl text-xs font-bold flex-shrink-0" style={{ background: scfg.bg, color: scfg.color }}>{scfg.label}</span>
                              </div>
                              <div className="flex items-center gap-3 mt-2">
                                <span className="text-xs" style={{ color: sub }}>{req.startTime} – {req.endTime}</span>
                                <span className="text-xs font-bold text-amber-400">{req.durationHours} jam</span>
                              </div>
                              <p className="text-xs mt-1.5 line-clamp-1" style={{ color: dim }}>{req.reason}</p>
                            </div>
                          </div>
                        </button>
                        {expanded && (
                          <div className="px-4 py-3 flex flex-col gap-3" style={hairlineT}>
                            <div>
                              <p className="text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: dim }}>Alasan</p>
                              <p className="text-sm" style={{ color: txt }}>{req.reason}</p>
                            </div>
                            {req.attachment && (
                              <AttachmentBlock
                                raw={req.attachment}
                                accent="#d97706"
                                accentBg="rgba(245,158,11,0.1)"
                                borderColor={divC}
                                textColor={txt}
                                subColor={sub}
                                label="Lampiran"
                              />
                            )}
                            {req.status === "approved" && <div className="flex items-center gap-2 p-3 rounded-xl" style={{ background: "rgba(16,185,129,0.1)" }}><CheckSquare className="w-4 h-4 text-emerald-400" /><p className="text-sm font-bold text-emerald-400">Lembur disetujui</p></div>}
                            {req.status === "rejected" && <div className="flex items-start gap-2 p-3 rounded-xl" style={{ background: "rgba(239,68,68,0.1)" }}><XSquare className="w-4 h-4 text-red-400" /><div><p className="text-sm font-bold text-red-400">Ditolak</p>{req.decisionReason && <p className="text-xs mt-0.5" style={{ color: sub }}>{req.decisionReason}</p>}</div></div>}
                            {req.status === "pending" && <div className="flex items-center gap-2 p-3 rounded-xl" style={{ background: "rgba(245,158,11,0.1)" }}><AlertCircle className="w-4 h-4 text-amber-400" /><p className="text-sm font-bold text-amber-400">Menunggu persetujuan admin</p></div>}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <ListPager
                    page={otPaged.page}
                    totalPages={otPaged.totalPages}
                    total={otPaged.total}
                    from={otPaged.from}
                    to={otPaged.to}
                    onPageChange={setOvertimePage}
                    textColor={txt}
                    mutedColor={dim}
                    glass={glass}
                  />
                </div>
              </>
            )}

            {isAdmin && adminView && (
              <div className="px-5 flex flex-col gap-4 pb-8">
                <div className="rounded-3xl overflow-hidden" style={{ background: "linear-gradient(135deg,#92400e,#b45309,#d97706)" }}>
                  <div className="p-4 sm:p-5">
                    <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                      {[
                        { label: "Total", value: overtimeList.length },
                        { label: "Selesai", value: overtimeList.filter((o) => o.status === "approved").length },
                        { label: "Ditolak", value: overtimeList.filter((o) => o.status === "rejected").length },
                        { label: "Menunggu", value: overtimeList.filter((o) => o.status === "pending").length },
                      ].map((s) => (
                        <div key={s.label} className="rounded-xl px-1.5 py-2.5 text-center min-w-0" style={{ background: "rgba(255,255,255,0.12)" }}>
                          <p className="text-xl font-black text-white leading-none">{s.value}</p>
                          <p className="text-[9px] sm:text-[10px] text-amber-200 mt-1 leading-tight">{s.label}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="rounded-2xl overflow-hidden" style={glass}>
                  <div className="p-4" style={hairlineB}>
                    <p className="text-sm font-bold" style={{ color: txt }}>Butuh Persetujuan</p>
                  </div>
                  {pendingOt.length === 0 ? (
                    <div className="p-8 text-center"><p className="text-4xl mb-2">✅</p><p className="text-sm font-bold" style={{ color: txt }}>Tidak ada pengajuan menunggu</p></div>
                  ) : (
                    <>
                      {otAdminPaged.slice.map((item, i, arr) => {
                        const name = item.employeeName ?? "Karyawan";
                        return (
                          <div key={item.id} className="p-4 flex items-center gap-3" style={rowDivider(i < arr.length - 1)}>
                            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-xs font-black flex-shrink-0" style={{ background: "linear-gradient(135deg,#b45309,#d97706)" }}>{name.split(" ").map((n: string) => n[0]).join("").slice(0, 2)}</div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-bold truncate" style={{ color: txt }}>{name}</p>
                              <p className="text-xs" style={{ color: sub }}>{item.date} · {item.startTime}–{item.endTime} · {item.durationHours} jam</p>
                              <p className="text-xs mt-0.5 line-clamp-1" style={{ color: dim }}>{item.reason}</p>
                            </div>
                            <button type="button" onClick={() => setAdminOvertimeDetail(item)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold flex-shrink-0 text-white hover:opacity-90" style={{ background: "linear-gradient(135deg,#b45309,#d97706)" }}>
                              <Eye className="w-3.5 h-3.5" /> Detail
                            </button>
                          </div>
                        );
                      })}
                      <div className="px-4 pb-3">
                        <ListPager
                          page={otAdminPaged.page}
                          totalPages={otAdminPaged.totalPages}
                          total={otAdminPaged.total}
                          from={otAdminPaged.from}
                          to={otAdminPaged.to}
                          onPageChange={setOvertimeAdminPage}
                          textColor={txt}
                          mutedColor={dim}
                          glass={glass}
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {renderAdminOvertimeReviewModal()}
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════
  // ── REQUEST PAGES (per jenis permohonan) ─────────────────────
  const requestFormKind = formScreenToKind(screen);
  if (requestFormKind) {
    return (
      <div className="size-full flex flex-col overflow-hidden min-h-0" style={{ background: bgPage }}>
        <RequestFormPage
          kind={requestFormKind}
          form={requestForm}
          onChange={(patch) => setRequestForm((f) => ({ ...f, ...patch }))}
          attachments={requestAttachments}
          onAttachmentsChange={setRequestAttachments}
          onAttachError={setAbsenNotice}
          submitting={formSubmitting}
          onBack={() => setScreen(kindToListScreen(requestFormKind))}
          onSubmitDraft={() => void submitRequestForm(requestFormKind, true)}
          onSubmit={() => void submitRequestForm(requestFormKind, false)}
          ui={requestUi}
          topActions={<PageTopActions />}
        />
      </div>
    );
  }

  const requestListKind = listScreenToKind(screen);
  if (requestListKind) {
    return (
      <div className="size-full flex flex-col overflow-hidden min-h-0" style={{ background: bgPage }}>
        {wrapWithNav(
          <RequestListPage
            kind={requestListKind}
            leaveList={leaveList}
            leaveFilter={leaveFilter}
            onFilterChange={setLeaveFilter}
            expandId={expandLeave}
            onExpand={setExpandLeave}
            isAdmin={isAdmin}
            adminView={adminView}
            onToggleAdminView={() => setAdminView((v) => !v)}
            onOpenForm={() => openRequestForm(requestListKind)}
            onResubmit={(req) => openRequestForm(requestListKind, { reason: req.reason, startDate: req.startDate, endDate: req.endDate })}
            onAdminDetail={setAdminLeaveDetail}
            ui={requestUi}
            noticeBanner={<NoticeBanner />}
          />
        )}
        {renderAdminLeaveReviewModal()}
      </div>
    );
  }

  if (screen === "request-history") {
    return (
      <div className="size-full flex flex-col overflow-hidden min-h-0" style={{ background: bgPage }}>
        {wrapWithNav(
          <RequestHistoryPage
            leaveList={leaveList}
            searchQ={reqSearchQ}
            onSearchChange={setReqSearchQ}
            onSelect={setAdminLeaveDetail}
            isAdmin={isAdmin}
            ui={requestUi}
            noticeBanner={<NoticeBanner />}
          />
        )}
        {renderAdminLeaveReviewModal()}
      </div>
    );
  }

  if (screen === "request-inbox") {
    const inboxTitle =
      leaveFilter === "pending"
        ? "Menunggu Persetujuan"
        : leaveFilter === "approved"
          ? "Disetujui"
          : leaveFilter === "rejected"
            ? "Ditolak"
            : "Riwayat Permohonan";
    return (
      <div className="size-full flex flex-col overflow-hidden min-h-0" style={{ background: bgPage }}>
        {wrapWithNav(
          <RequestInboxPage
            leaveList={leaveList}
            leaveFilter={leaveFilter}
            leaveTypeF={leaveTypeF}
            onFilterChange={setLeaveFilter}
            onTypeChange={setLeaveTypeF}
            expandId={expandLeave}
            onExpand={setExpandLeave}
            isAdmin={isAdmin}
            adminView={adminView}
            onToggleAdminView={() => setAdminView((v) => !v)}
            onAdminDetail={setAdminLeaveDetail}
            ui={requestUi}
            noticeBanner={<NoticeBanner />}
            title={inboxTitle}
          />
        )}
        {renderAdminLeaveReviewModal()}
      </div>
    );
  }

  // ── REIMBURSEMENT FORM ──────────────────────────────────────
  if (screen==="reimbursement-form") {
    const addRI = ()=>setReimForm(f=>({...f,items:[...f.items,{desc:"",amount:""}]}));
    const remRI = (i:number)=>setReimForm(f=>({...f,items:f.items.filter((_,idx)=>idx!==i)}));
    const updRI = (i:number,k:"desc"|"amount",v:string)=>setReimForm(f=>({...f,items:f.items.map((it,idx)=>idx===i?{...it,[k]:v}:it)}));
    const totalNew=reimForm.items.reduce((s,it)=>s+(parseInt(it.amount)||0),0);
    const advanceNum = parseInt(reimForm.advance, 10) || 0;
    const balanceNew = totalNew - advanceNum;
    const reimInput = {
      background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)",
      border: `1px solid ${divC}`,
      color: txt,
    } as const;
    const sectionTitle = (icon: ReactNode, title: string, hint?: string) => (
      <div className="flex items-start gap-3 mb-4">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(16,185,129,0.14)" }}>
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold" style={{ color: txt }}>{title}</p>
          {hint ? <p className="text-xs mt-0.5" style={{ color: dim }}>{hint}</p> : null}
        </div>
      </div>
    );
    return (
      <div className="size-full flex flex-col overflow-hidden min-h-0" style={{background:bgPage}}>
        <div className="flex-1 overflow-y-auto pb-28">
          <Header title={reimForm.editingId ? "Edit Draft" : "Ajukan Reimburse"} back={()=>{ resetReimForm(); setScreen("reimbursement"); }} right={<PageTopActions />}/>
          <NoticeBanner />

          <div className="mx-5 mb-4 rounded-3xl overflow-hidden" style={{ background: "linear-gradient(135deg,#064e3b,#047857,#059669)" }}>
            <div className="p-5">
              <div className="flex items-center gap-2 mb-3">
                <Receipt className="w-4 h-4 text-emerald-100" />
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-100/90">Ringkasan Klaim</p>
              </div>
              <p className="text-2xl font-black text-white tracking-tight">{fmtRp(totalNew)}</p>
              <p className="text-xs text-emerald-100/80 mt-1">
                {reimForm.items.filter((it) => it.desc.trim() || it.amount.trim()).length || 0} item · saldo {fmtRp(balanceNew)}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl px-3 py-2.5" style={{ background: "rgba(255,255,255,0.12)" }}>
                  <p className="text-[10px] text-white/75">Uang muka</p>
                  <p className="text-sm font-bold text-white mt-0.5">{fmtRp(advanceNum)}</p>
                </div>
                <div className="rounded-xl px-3 py-2.5" style={{ background: "rgba(255,255,255,0.12)" }}>
                  <p className="text-[10px] text-white/75">Diklaim</p>
                  <p className="text-sm font-bold text-white mt-0.5" style={{ color: balanceNew >= 0 ? "#a7f3d0" : "#fecaca" }}>{fmtRp(balanceNew)}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="px-5 flex flex-col gap-4">
            <div className="rounded-2xl p-4" style={withAccentLeft("#10b981")}>
              {sectionTitle(<Calendar className="w-4 h-4 text-emerald-400" />, "Informasi dasar", "Tanggal, proyek, dan tujuan klaim")}
              <div className="flex flex-col gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest mb-1.5" style={{ color: dim }}>Tanggal pengeluaran</p>
                  <input type="date" value={reimForm.date} onChange={(e) => setReimForm((f) => ({ ...f, date: e.target.value }))} className="w-full px-3.5 py-3 rounded-xl text-sm outline-none" style={reimInput} />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest mb-1.5" style={{ color: dim }}>Proyek / konteks</p>
                  <input type="text" placeholder="cth: Project Alpha" value={reimForm.project} onChange={(e) => setReimForm((f) => ({ ...f, project: e.target.value }))} className="w-full px-3.5 py-3 rounded-xl text-sm outline-none" style={reimInput} />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest mb-1.5" style={{ color: dim }}>Tujuan / keperluan</p>
                  <input type="text" placeholder="cth: Perjalanan dinas / pembelian ATK" value={reimForm.purpose} onChange={(e) => setReimForm((f) => ({ ...f, purpose: e.target.value }))} className="w-full px-3.5 py-3 rounded-xl text-sm outline-none" style={reimInput} />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest mb-1.5" style={{ color: dim }}>Uang muka (Rp)</p>
                  <input type="number" placeholder="0" value={reimForm.advance} onChange={(e) => setReimForm((f) => ({ ...f, advance: e.target.value }))} className="w-full px-3.5 py-3 rounded-xl text-sm outline-none" style={reimInput} />
                </div>
              </div>
            </div>

            <div className="rounded-2xl p-4" style={withAccentLeft("#6366f1")}>
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(99,102,241,0.14)" }}>
                    <FileText className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold" style={{ color: txt }}>Rincian pengeluaran</p>
                    <p className="text-xs mt-0.5" style={{ color: dim }}>Tambah item sesuai bukti struk</p>
                  </div>
                </div>
                <button type="button" onClick={addRI} className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold flex-shrink-0" style={{ background: "rgba(99,102,241,0.15)", color: "#6366f1" }}>
                  <Plus className="w-3.5 h-3.5" /> Item
                </button>
              </div>
              <div className="flex flex-col gap-3">
                {reimForm.items.map((item, i) => (
                  <div key={i} className="rounded-2xl p-3" style={{ background: darkMode ? "rgba(255,255,255,0.03)" : "rgba(99,102,241,0.04)", border: `1px solid ${divC}` }}>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: dim }}>Item {i + 1}</p>
                      {reimForm.items.length > 1 && (
                        <button type="button" onClick={() => remRI(i)} className="w-8 h-8 flex items-center justify-center rounded-lg" style={{ background: "rgba(239,68,68,0.12)", color: "#ef4444" }}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="flex flex-col gap-2">
                      <input type="text" placeholder="Deskripsi pengeluaran" value={item.desc} onChange={(e) => updRI(i, "desc", e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none" style={reimInput} />
                      <input type="number" placeholder="Jumlah (Rp)" value={item.amount} onChange={(e) => updRI(i, "amount", e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none" style={reimInput} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-2xl p-3 flex flex-col gap-2" style={{ background: darkMode ? "rgba(16,185,129,0.08)" : "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)" }}>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold" style={{ color: sub }}>Total reimburse</p>
                  <p className="text-sm font-black" style={{ color: "#10b981" }}>{fmtRp(totalNew)}</p>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-xs" style={{ color: dim }}>Saldo (total − uang muka)</p>
                  <p className="text-sm font-bold" style={{ color: balanceNew >= 0 ? "#10b981" : "#ef4444" }}>{fmtRp(balanceNew)}</p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl p-4" style={withAccentLeft("#f59e0b")}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(245,158,11,0.14)" }}>
                    <Paperclip className="w-4 h-4 text-amber-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold" style={{ color: txt }}>Bukti / struk</p>
                    <p className="text-xs mt-0.5" style={{ color: dim }}>Kamera + OCR, atau lampiran file</p>
                  </div>
                </div>
                {reimForm.receipt && !reimOcrLoading && (
                  <button type="button" onClick={() => setReimForm((f) => ({ ...f, receipt: "", receiptName: "" }))} className="text-xs text-red-400 font-bold">Hapus</button>
                )}
              </div>
              <input
                ref={reimReceiptRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp,image/*,application/pdf"
                className="hidden"
                onChange={(e) => {
                  handleReimReceiptFile(e.target.files?.[0] ?? null);
                  e.target.value = "";
                }}
              />
              {reimOcrLoading ? (
                <div className="flex flex-col items-center gap-3 py-8 rounded-2xl" style={{ background: darkMode ? "rgba(255,255,255,0.03)" : "rgba(99,102,241,0.04)" }}>
                  <div className="w-9 h-9 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin" />
                  <p className="text-sm font-bold" style={{ color: txt }}>Membaca struk… {reimOcrProgress}%</p>
                  <p className="text-xs text-center px-4" style={{ color: dim }}>OCR mengisi tanggal, toko, dan total otomatis</p>
                </div>
              ) : reimForm.receipt ? (
                <div className="flex flex-col gap-3">
                  {reimForm.receipt.startsWith("data:image") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={reimForm.receipt} alt="Receipt" className="w-full max-h-48 object-contain rounded-2xl" style={{ background: darkMode ? "rgba(0,0,0,0.25)" : "rgba(15,23,42,0.04)" }} />
                  ) : null}
                  <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.3)" }}>
                    <FileText className="w-5 h-5 text-emerald-400" />
                    <p className="text-sm font-bold text-emerald-400 flex-1 truncate">{reimForm.receiptName || "receipt"}</p>
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => setShowReimCamera(true)} className="flex items-center justify-center gap-1.5 py-3 rounded-xl text-xs font-bold" style={{ background: "rgba(16,185,129,0.14)", color: "#10b981", border: "1px solid rgba(16,185,129,0.3)" }}>
                      <Camera className="w-3.5 h-3.5" /> Kamera + OCR
                    </button>
                    <button type="button" onClick={() => reimReceiptRef.current?.click()} className="flex items-center justify-center gap-1.5 py-3 rounded-xl text-xs font-bold" style={{ ...glass, color: txt }}>
                      <FileUp className="w-3.5 h-3.5" /> Dari File
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => setShowReimCamera(true)} className="flex flex-col items-center justify-center gap-2 py-6 rounded-2xl hover:opacity-90" style={{ background: "rgba(16,185,129,0.1)", border: "1px dashed rgba(16,185,129,0.45)" }}>
                      <Camera className="w-5 h-5 text-emerald-400" />
                      <p className="text-sm font-bold" style={{ color: "#10b981" }}>Kamera</p>
                      <p className="text-[10px] px-2 text-center" style={{ color: dim }}>Foto + scan OCR</p>
                    </button>
                    <button type="button" onClick={() => reimReceiptRef.current?.click()} className="flex flex-col items-center justify-center gap-2 py-6 rounded-2xl hover:opacity-90" style={dashedUploadBorder}>
                      <FileUp className="w-5 h-5 text-indigo-400" />
                      <p className="text-sm font-bold" style={{ color: "#6366f1" }}>Dari File</p>
                      <p className="text-[10px] px-2 text-center" style={{ color: dim }}>PDF / gambar</p>
                    </button>
                  </div>
                  <p className="text-xs text-center leading-relaxed" style={{ color: dim }}>
                    Kamera memakai OCR untuk mengisi form. File hanya sebagai lampiran.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {showReimCamera && (
          <ProfilePhotoCamera
            title="Foto Struk"
            hint="Pastikan struk terbaca jelas agar OCR akurat."
            initialFacing="environment"
            maxSide={1600}
            quality={0.88}
            onClose={() => setShowReimCamera(false)}
            onApply={handleReimCameraCapture}
          />
        )}

        <div className="flex-shrink-0 px-5 py-3" style={{ ...glassHeaderEdge, borderTopWidth: "1px", borderBottomWidth: 0, borderTopStyle: "solid", borderTopColor: glassBorderColor }}>
          <div className="flex gap-3">
            <button type="button" onClick={() => void submitReimForm(true)} disabled={formSubmitting} className="flex-1 py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 hover:opacity-80 disabled:opacity-50" style={{ ...glass, color: txt }}>
              <FileText className="w-4 h-4" /> Draft
            </button>
            <button type="button" onClick={() => void submitReimForm(false)} disabled={formSubmitting} className="flex-[1.6] py-3.5 rounded-2xl font-bold text-white flex items-center justify-center gap-2 hover:opacity-90 active:scale-95 disabled:opacity-50" style={{ background: "linear-gradient(135deg,#047857,#059669)" }}>
              <Send className="w-4 h-4" /> {formSubmitting ? "Menyimpan..." : "Kirim"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── REIMBURSEMENT LIST ──────────────────────────────────────
  if (screen==="reimbursement") {
    const ftabs:[typeof reimFilter,string][]=[["all","Semua"],["draft","Draft"],["in-progress","Diproses"],["done","Selesai"]];
    const personalList = isAdmin && adminView
      ? reimList.filter((r) => r.status !== "draft")
      : isAdmin
        ? reimList.filter((r) => r.userId === currentUser?.id)
        : reimList;
    const visible=reimFilter==="all"?personalList:personalList.filter(r=>r.status===reimFilter);
    const pendingReim = reimList.filter(r => r.status === "in-progress");
    const reimPaged = paginateList(visible, reimPage);
    const reimAdminPaged = paginateList(pendingReim, reimAdminPage);
    const personalTotal = personalList.reduce((s, r) => s + r.total, 0);
    const personalPending = personalList.filter((r) => r.status === "in-progress").length;
    const personalDone = personalList.filter((r) => r.status === "done").length;
    const personalDraft = personalList.filter((r) => r.status === "draft").length;
    const countForFilter = (key: typeof reimFilter) =>
      key === "all" ? personalList.length : personalList.filter((r) => r.status === key).length;
    const statusAccent = (status: Reimburse["status"]) =>
      status === "done" ? "#10b981" : status === "in-progress" ? "#f59e0b" : "#6366f1";

    return (
      <div className="size-full flex flex-col overflow-hidden min-h-0" style={{background:bgPage}}>
        {wrapWithNav(
          <>
          <NoticeBanner />
          <div className="flex items-center justify-between gap-2 px-5 pt-1 pb-4 flex-shrink-0">
            <div className="flex items-center gap-1.5 min-w-[5.5rem] justify-start">
              <button type="button" onClick={() => void handleExportReimbursement()} className="w-9 h-9 flex items-center justify-center rounded-xl hover:opacity-80" style={glass} title="Export Excel">
                <Download className="w-4 h-4" style={{color:txt}}/>
              </button>
              {isAdmin && (
                <button onClick={()=>setAdminView(v=>!v)} className="w-9 h-9 flex items-center justify-center rounded-xl hover:opacity-80" style={{...glass,background:adminView?"rgba(16,185,129,0.25)":undefined}} title={adminView?"Lihat pengajuan saya":"Persetujuan tim"}>
                  {adminView?<User className="w-4 h-4 text-emerald-400"/>:<Users className="w-4 h-4" style={{color:txt}}/>}
                </button>
              )}
            </div>
            <h1 className="text-base font-bold text-center truncate px-1" style={{color:txt}}>{isAdmin && adminView ? "Tim · Reimburse" : "Reimbursement"}</h1>
            <div className="flex items-center justify-end min-w-[5.5rem]">
              {(!isAdmin || !adminView) && (
                <button type="button" onClick={()=>openReimForm()} className="flex items-center gap-1 pl-2 pr-2.5 py-1.5 rounded-xl text-xs font-bold text-white hover:opacity-90 active:scale-95" style={{background:"linear-gradient(135deg,#047857,#059669)",boxShadow:"0 8px 24px rgba(16,185,129,0.28)"}}>
                  <Plus className="w-3.5 h-3.5"/> Ajukan
                </button>
              )}
            </div>
          </div>

          {isAdmin && !adminView && (
            <div className="mx-5 mb-4 px-4 py-3 rounded-2xl flex items-center justify-between gap-3" style={{background:"rgba(16,185,129,0.1)",border:"1px solid rgba(16,185,129,0.28)"}}>
              <p className="text-xs font-medium leading-relaxed" style={{color:txt}}>Mode personal. Untuk approve klaim tim, buka Mode Admin.</p>
              <button type="button" onClick={()=>setAdminView(true)} className="flex-shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold text-white" style={{background:"linear-gradient(135deg,#047857,#059669)"}}>Mode Admin</button>
            </div>
          )}

          {isAdmin && adminView ? (
            <div className="px-5 flex flex-col gap-4 pb-8">
              <div className="rounded-3xl overflow-hidden" style={{ background: "linear-gradient(135deg,#064e3b,#047857,#059669)" }}>
                <div className="p-4 sm:p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Receipt className="w-4 h-4 text-emerald-100" />
                    <p className="text-xs font-bold uppercase tracking-widest text-emerald-100/90">Persetujuan reimbursement</p>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                    {[
                      { label: "Total", value: reimList.filter((r) => r.status !== "draft").length },
                      { label: "Selesai", value: reimList.filter((r) => r.decision === "approved").length },
                      { label: "Ditolak", value: reimList.filter((r) => r.decision === "rejected").length },
                      { label: "Menunggu", value: pendingReim.length },
                    ].map((s) => (
                      <div key={s.label} className="rounded-xl px-1.5 py-2.5 text-center min-w-0" style={{ background: "rgba(255,255,255,0.12)" }}>
                        <p className="text-xl font-black text-white leading-none">{s.value}</p>
                        <p className="text-[9px] sm:text-[10px] text-white/80 mt-1 leading-tight">{s.label}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="rounded-2xl overflow-hidden" style={glass}>
                <div className="flex items-center justify-between p-4" style={hairlineB}>
                  <div>
                    <p className="text-sm font-bold" style={{ color: txt }}>Antrian persetujuan</p>
                    <p className="text-xs mt-0.5" style={{ color: dim }}>Klaim menunggu review admin</p>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg" style={{ background: "rgba(245,158,11,0.15)", color: "#f59e0b" }}>{pendingReim.length} pending</span>
                </div>
                {pendingReim.length === 0 ? (
                  <div className="p-10 text-center">
                    <div className="w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center" style={{ background: "rgba(16,185,129,0.12)" }}>
                      <CheckCircle className="w-6 h-6 text-emerald-400" />
                    </div>
                    <p className="text-sm font-bold" style={{ color: txt }}>Tidak ada pengajuan menunggu</p>
                    <p className="text-xs mt-1" style={{ color: dim }}>Semua klaim sudah diproses</p>
                  </div>
                ) : (
                  <>
                    {reimAdminPaged.slice.map((r, i, arr) => {
                      const name = r.employeeName ?? "Karyawan";
                      return (
                        <div key={r.id} className="p-4 flex items-center gap-3" style={rowDivider(i < arr.length - 1)}>
                          <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-white text-xs font-black flex-shrink-0" style={{ background: "linear-gradient(135deg,#047857,#10b981)" }}>{name.split(" ").map((n: string) => n[0]).join("").slice(0, 2)}</div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold truncate" style={{ color: txt }}>{name}</p>
                            <p className="text-xs truncate" style={{ color: sub }}>{r.purpose}</p>
                            <p className="text-xs font-bold mt-1" style={{ color: "#10b981" }}>{fmtRp(r.total)}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => { void openAdminReimDetail(r); }}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold flex-shrink-0 hover:opacity-90"
                            style={{ background: "linear-gradient(135deg,#047857,#059669)", color: "#fff" }}
                          >
                            <Eye className="w-3.5 h-3.5" /> Detail
                          </button>
                        </div>
                      );
                    })}
                    <div className="px-4 pb-3">
                      <ListPager
                        page={reimAdminPaged.page}
                        totalPages={reimAdminPaged.totalPages}
                        total={reimAdminPaged.total}
                        from={reimAdminPaged.from}
                        to={reimAdminPaged.to}
                        onPageChange={setReimAdminPage}
                        textColor={txt}
                        mutedColor={dim}
                        glass={glass}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          ) : (
          <>
          <div className="mx-5 mb-4 rounded-3xl overflow-hidden" style={{ background: "linear-gradient(135deg,#064e3b,#047857,#059669)" }}>
            <div className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-emerald-100/90">Total klaim</p>
                  <p className="text-2xl font-black text-white mt-1">{fmtRp(personalTotal)}</p>
                </div>
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ background: "rgba(255,255,255,0.14)" }}>
                  <Receipt className="w-5 h-5 text-white" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "Draft", value: personalDraft },
                  { label: "Menunggu", value: personalPending },
                  { label: "Selesai", value: personalDone },
                ].map((s) => (
                  <div key={s.label} className="rounded-xl px-2 py-2.5 text-center" style={{ background: "rgba(255,255,255,0.12)" }}>
                    <p className="text-lg font-black text-white leading-none">{s.value}</p>
                    <p className="text-[10px] text-white/80 mt-1">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="px-5 mb-4">
            <div className="flex gap-1 p-1 rounded-2xl overflow-x-auto" style={glass}>
              {ftabs.map(([key, lbl]) => (
                <button
                  key={key}
                  onClick={() => setReimFilter(key)}
                  className="flex-1 min-w-[4.5rem] py-2 px-2 rounded-xl text-xs font-bold"
                  style={{
                    background: reimFilter === key ? "linear-gradient(135deg,#047857,#059669)" : "transparent",
                    color: reimFilter === key ? "#fff" : dim,
                  }}
                >
                  {lbl}
                  <span className="ml-1 opacity-80">{countForFilter(key)}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="px-5 flex flex-col gap-3 pb-8">
            {visible.length === 0 && (
              <div className="rounded-2xl py-14 text-center" style={glass}>
                <div className="w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center" style={{ background: "rgba(16,185,129,0.12)" }}>
                  <Receipt className="w-6 h-6 text-emerald-400" />
                </div>
                <p className="font-bold" style={{ color: txt }}>Belum ada pengajuan</p>
                <p className="text-xs mt-1 px-6" style={{ color: dim }}>Ajukan klaim biaya dengan struk atau lampiran</p>
                <button type="button" onClick={() => openReimForm()} className="mt-4 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white" style={{ background: "linear-gradient(135deg,#047857,#059669)" }}>
                  <Plus className="w-3.5 h-3.5" /> Ajukan reimburse
                </button>
              </div>
            )}
            {reimPaged.slice.map((r) => {
              const scfg = reimStatusCfg[r.status];
              const exp = expandReim === r.id;
              return (
                <div key={r.id} className="rounded-2xl overflow-hidden" style={withAccentLeft(statusAccent(r.status))}>
                  <button className="w-full p-4 text-left" onClick={() => {
                    const next = exp ? null : r.id;
                    setExpandReim(next);
                    if (next && !reimAuditById[r.id]) void loadReimAudit(r.id);
                  }}>
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="min-w-0">
                        <p className="text-sm font-black truncate" style={{ color: txt }}>{r.purpose || "Tanpa judul"}</p>
                        <p className="text-xs mt-0.5 truncate" style={{ color: dim }}>{r.project || "Tanpa proyek"} · {r.date}</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-xl text-[10px] font-bold flex-shrink-0" style={{ background: scfg.bg, color: scfg.color }}>{scfg.label}</span>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {[
                        { l: "Total", v: fmtRp(r.total), c: "#10b981" },
                        { l: "Uang muka", v: fmtRp(r.advance), c: txt },
                        { l: "Saldo", v: fmtRp(r.balance), c: r.balance >= 0 ? "#10b981" : "#ef4444" },
                      ].map(({ l, v, c }) => (
                        <div key={l} className="rounded-xl px-2.5 py-2" style={{ background: darkMode ? "rgba(255,255,255,0.03)" : "rgba(16,185,129,0.05)" }}>
                          <p className="text-[10px]" style={{ color: dim }}>{l}</p>
                          <p className="text-xs font-bold mt-0.5 truncate" style={{ color: c }}>{v}</p>
                        </div>
                      ))}
                    </div>
                  </button>
                  {exp && (
                    <div style={hairlineT}>
                      <div className="px-4 pt-3 pb-2">
                        <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: dim }}>Rincian item</p>
                        {r.items.map((it, i) => (
                          <div key={i} className="flex justify-between items-center py-2" style={rowDivider(i < r.items.length - 1)}>
                            <p className="text-xs pr-3" style={{ color: txt }}>{it.desc}</p>
                            <p className="text-xs font-bold flex-shrink-0" style={{ color: txt, fontFamily: "'JetBrains Mono',monospace" }}>{fmtRp(it.amount)}</p>
                          </div>
                        ))}
                      </div>
                      {r.receiptName && (
                        <div className="mx-4 mb-3 rounded-xl p-3 flex items-center gap-2" style={{ background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(16,185,129,0.06)" }}>
                          <Paperclip className="w-4 h-4 text-emerald-400" />
                          <p className="text-xs font-bold flex-1 truncate" style={{ color: txt }}>{r.receiptName}</p>
                          {r.receipt && <a href={r.receipt} download={r.receiptName} className="text-xs font-bold text-emerald-400">Unduh</a>}
                        </div>
                      )}
                      {r.status === "done" && r.decision && (
                        <div className="mx-4 mb-3 rounded-xl p-3 flex items-start gap-3" style={{ background: r.decision === "approved" ? "rgba(16,185,129,0.12)" : "rgba(239,68,68,0.12)" }}>
                          {r.decision === "approved" ? <CheckSquare className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" /> : <XSquare className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />}
                          <div>
                            <p className="text-sm font-bold" style={{ color: r.decision === "approved" ? "#10b981" : "#ef4444" }}>{r.decision === "approved" ? "Disetujui" : "Ditolak"}</p>
                            {r.decisionReason && <p className="text-xs mt-0.5" style={{ color: sub }}>{r.decisionReason}</p>}
                          </div>
                        </div>
                      )}
                      {r.status === "in-progress" && (
                        <div className="mx-4 mb-3 rounded-xl p-3 flex items-center gap-3" style={{ background: "rgba(245,158,11,0.12)" }}>
                          <AlertCircle className="w-5 h-5 text-amber-400 flex-shrink-0" />
                          <p className="text-sm font-bold text-amber-400">Menunggu persetujuan admin</p>
                        </div>
                      )}
                      <div className="px-4 pb-3">
                        {renderReimAuditTimeline(reimAuditById[r.id] ?? [], reimAuditLoadingId === r.id)}
                      </div>
                      {r.status === "draft" && (
                        <div className="px-4 pb-4 flex gap-2">
                          <button type="button" onClick={() => openReimForm(r)} className="flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 hover:opacity-80" style={{ ...glass, color: txt }}>
                            <Edit3 className="w-3.5 h-3.5" /> Edit
                          </button>
                          <button type="button" onClick={() => void handleSubmitDraftReim(r.id)} className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-95" style={{ background: "linear-gradient(135deg,#047857,#059669)" }}>
                            <Send className="w-3.5 h-3.5" /> Kirim
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            <ListPager
              page={reimPaged.page}
              totalPages={reimPaged.totalPages}
              total={reimPaged.total}
              from={reimPaged.from}
              to={reimPaged.to}
              onPageChange={setReimPage}
              textColor={txt}
              mutedColor={dim}
              glass={glass}
            />
          </div>
          </>
          )}
                  </>
        )}
        {renderAdminReimReviewModal()}
      </div>
    );
  }

  // ── KARYAWAN (USER) ─────────────────────────────────────────
  if (screen === "employee-self") {
    return renderEmployeeShell(
      "Profil Saya",
      currentUser ? (
        <EmployeeSelfPage
          user={currentUser}
          onSave={handleSaveMyProfile}
          saving={formSubmitting}
          ui={employeeUi}
          noticeBanner={<NoticeBanner />}
        />
      ) : null,
      {
        requireUser: true,
        back: () => {
          setScreen("profile");
          setActiveTab("profile");
        },
      }
    );
  }

  if (screen === "employee-directory") {
    return renderEmployeeShell(
      "Direktori",
      <>
        <NoticeBanner />
        <EmpHubTabs
          tabs={[
            { id: "kontak", label: "Kontak" },
            { id: "struktur", label: "Struktur" },
          ]}
          active={empDirectoryTab}
          onChange={(id) => setEmpDirectoryTab(id as "kontak" | "struktur")}
          glass={glass}
          dim={dim}
        />
        {empDirectoryTab === "kontak" ? (
          <EmployeeDirectoryPage
            employees={empDirectory}
            searchQ={empDirSearch}
            onSearchChange={setEmpDirSearch}
            loading={empDirectoryLoading}
            currentUserId={currentUser?.id}
            ui={employeeUi}
          />
        ) : currentUser ? (
          <EmployeeOrgPage
            user={currentUser}
            departments={empOrg}
            loading={empOrgLoading}
            ui={employeeUi}
          />
        ) : null}
      </>,
      { requireUser: true }
    );
  }

  if (screen === "employee-my-files") {
    return renderEmployeeShell(
      "Dokumen & Kontrak",
      <>
        <NoticeBanner />
        <EmpHubTabs
          tabs={[
            { id: "dokumen", label: "Dokumen" },
            { id: "kontrak", label: "Kontrak" },
          ]}
          active={empFilesTab}
          onChange={(id) => setEmpFilesTab(id as "dokumen" | "kontrak")}
          glass={glass}
          dim={dim}
        />
        {empFilesTab === "dokumen" ? (
          <EmployeeMyDocumentsPage
            documents={empDocuments}
            loading={empDocumentsLoading}
            uploading={empDocUploading}
            downloadingId={empDocDownloading}
            onUpload={handleUploadDocument}
            onDownload={(id) => void handleDownloadDocument(id)}
            ui={employeeUi}
          />
        ) : (
          <EmployeeMyContractsPage
            contracts={empContracts}
            loading={empContractsLoading}
            downloadingId={empContractDownloading}
            onDownload={(id) => void handleDownloadContract(id)}
            ui={employeeUi}
          />
        )}
      </>,
      { requireUser: true }
    );
  }

  if (screen === "employee-admin-organization") {
    return renderEmployeeShell(
      "Organisasi",
      <>
        <NoticeBanner />
        <EmpHubTabs
          tabs={[
            { id: "departemen", label: "Departemen" },
            { id: "jabatan", label: "Jabatan" },
            { id: "divisi", label: "Divisi" },
          ]}
          active={adminOrgTab}
          onChange={(id) => setAdminOrgTab(id as "departemen" | "jabatan" | "divisi")}
          glass={glass}
          dim={dim}
        />
        {adminOrgTab === "departemen" ? (
          <AdminDepartmentsPage
            departments={departments}
            loading={adminDeptsLoading}
            saving={adminEmpSaving}
            onCreate={(name) => withAdminEmpSave(async () => { await createAdminDepartment(name); await loadAdminDepts(); }, "Departemen ditambahkan")}
            onUpdate={(id, name) => withAdminEmpSave(async () => { await updateAdminDepartment(id, { name }); await loadAdminDepts(); }, "Departemen diperbarui")}
            onDelete={(id) => withAdminEmpSave(async () => { await deleteAdminDepartment(id); await loadAdminDepts(); }, "Departemen dihapus")}
            ui={employeeUi}
          />
        ) : adminOrgTab === "jabatan" ? (
          <AdminPositionsPage
            positions={adminPositions}
            departments={departments}
            loading={adminPositionsLoading}
            saving={adminEmpSaving}
            onCreate={(departmentId, name) => withAdminEmpSave(async () => { await createAdminPosition(departmentId, name); await loadAdminPositions(); }, "Jabatan ditambahkan")}
            onUpdate={(id, name) => withAdminEmpSave(async () => { await updateAdminPosition(id, { name }); await loadAdminPositions(); }, "Jabatan diperbarui")}
            onDelete={(id) => withAdminEmpSave(async () => { await deleteAdminPosition(id); await loadAdminPositions(); }, "Jabatan dihapus")}
            ui={employeeUi}
          />
        ) : (
          <AdminDivisionsPage
            divisions={adminDivisions}
            departments={departments}
            loading={adminDivisionsLoading}
            saving={adminEmpSaving}
            onCreate={(payload) => withAdminEmpSave(async () => { await createAdminDivision(payload); await loadAdminDivisions(); }, "Divisi ditambahkan")}
            onUpdate={(id, name) => withAdminEmpSave(async () => { await updateAdminDivision(id, { name }); await loadAdminDivisions(); }, "Divisi diperbarui")}
            onDelete={(id) => withAdminEmpSave(async () => { await deleteAdminDivision(id); await loadAdminDivisions(); }, "Divisi dihapus")}
            ui={employeeUi}
          />
        )}
      </>,
      { requireAdmin: true }
    );
  }

  if (screen === "employee-admin-status") {
    return renderEmployeeShell(
      "Status Karyawan",
      <AdminStatusPage
        employees={adminStatuses}
        loading={adminStatusesLoading}
        saving={adminEmpSaving}
        history={adminStatusHistory}
        historyLoading={adminStatusHistoryLoading}
        selectedUserId={adminStatusUserId}
        onSelectUser={(id) => void loadAdminStatusHistory(id)}
        onChangeStatus={(userId, employmentStatus, note) => withAdminEmpSave(async () => {
          await changeAdminEmployeeStatus({ userId, employmentStatus, note });
          await loadAdminStatuses();
          if (adminStatusUserId === userId) await loadAdminStatusHistory(userId);
        }, "Status diperbarui")}
        ui={employeeUi}
        noticeBanner={<NoticeBanner />}
      />,
      { requireAdmin: true }
    );
  }

  if (screen === "employee-admin-hr-files") {
    return renderEmployeeShell(
      "Dokumen & Kontrak",
      <>
        <NoticeBanner />
        <EmpHubTabs
          tabs={[
            { id: "kontrak", label: "Kontrak" },
            { id: "dokumen", label: "Dokumen" },
          ]}
          active={adminHrFilesTab}
          onChange={(id) => setAdminHrFilesTab(id as "kontrak" | "dokumen")}
          glass={glass}
          dim={dim}
        />
        {adminHrFilesTab === "kontrak" ? (
          <AdminContractsPage
            contracts={adminContracts}
            employees={employeeList}
            loading={adminContractsLoading}
            saving={adminEmpSaving}
            onCreate={(payload) => withAdminEmpSave(async () => {
              const contract = await createAdminContract(payload);
              setAdminContracts((prev) => [contract, ...prev]);
            }, "Kontrak ditambahkan")}
            onDelete={(id) => withAdminEmpSave(async () => {
              await deleteAdminContract(id);
              setAdminContracts((prev) => prev.filter((c) => c.id !== id));
            }, "Kontrak dihapus")}
            onDownload={(id) => {
              void (async () => {
                try {
                  const file = await fetchAdminContractFile(id);
                  downloadDataFile(file.fileData, file.fileName ?? "kontrak.pdf", file.mimeType);
                } catch (err) {
                  setAbsenNotice(err instanceof Error ? err.message : "Gagal mengunduh");
                }
              })();
            }}
            ui={employeeUi}
          />
        ) : (
          <AdminDocumentsPage
            documents={adminDocuments}
            loading={adminDocumentsLoading}
            saving={adminEmpSaving}
            filter={adminDocFilter}
            onFilterChange={setAdminDocFilter}
            onVerify={(id, status, notes) => withAdminEmpSave(async () => {
              const doc = await verifyAdminDocument(id, status, notes);
              setAdminDocuments((prev) => prev.map((d) => (d.id === id ? { ...d, ...doc } : d)));
            }, status === "verified" ? "Dokumen diverifikasi" : "Dokumen ditolak")}
            onDownload={(id) => {
              void (async () => {
                try {
                  const file = await fetchAdminDocumentFile(id);
                  downloadDataFile(file.fileData, file.fileName, file.mimeType);
                } catch (err) {
                  setAbsenNotice(err instanceof Error ? err.message : "Gagal mengunduh");
                }
              })();
            }}
            ui={employeeUi}
          />
        )}
      </>,
      { requireAdmin: true }
    );
  }

  if (screen === "settings-roles") {
    return renderEmployeeShell(
      "Role Management",
      <SettingsRolesPage
        roles={settingsRoles}
        loading={settingsRolesLoading}
        saving={settingsSaving}
        onCreate={(name, description) => withSettingsSave(async () => {
          await createSettingsRole(name, description);
          await loadSettingsRoles();
        }, "Role ditambahkan")}
        onUpdate={(id, name, description) => withSettingsSave(async () => {
          await updateSettingsRole(id, { name, description });
          await loadSettingsRoles();
        }, "Role diperbarui")}
        onDelete={(id) => withSettingsSave(async () => {
          await deleteSettingsRole(id);
          await loadSettingsRoles();
        }, "Role dihapus")}
        ui={employeeUi}
        noticeBanner={<NoticeBanner />}
      />,
      { requireAdmin: true }
    );
  }

  if (screen === "settings-permissions") {
    return renderEmployeeShell(
      "Permission",
      <SettingsPermissionsPage
        roles={settingsPermRoles}
        permissions={settingsPermissions}
        loading={settingsPermLoading}
        saving={settingsSaving}
        onToggle={(roleId, moduleKey, patch) => withSettingsSave(async () => {
          await updateSettingsPermission(roleId, moduleKey, patch);
          await loadSettingsPermissions();
        }, "Permission diperbarui")}
        ui={employeeUi}
        noticeBanner={<NoticeBanner />}
      />,
      { requireAdmin: true }
    );
  }

  if (screen === "settings-offices") {
    return renderEmployeeShell(
      "Lokasi Kantor",
      <SettingsOfficesPage
        offices={settingsOffices}
        loading={settingsOfficesLoading}
        saving={settingsSaving}
        onCreate={(data) => withSettingsSave(async () => {
          await createSettingsOffice(data);
          await loadSettingsOffices();
        }, "Lokasi ditambahkan")}
        onUpdate={(id, data) => withSettingsSave(async () => {
          await updateSettingsOffice(id, data);
          await loadSettingsOffices();
        }, "Lokasi diperbarui")}
        onDelete={(id) => withSettingsSave(async () => {
          await deleteSettingsOffice(id);
          await loadSettingsOffices();
        }, "Lokasi dihapus")}
        ui={employeeUi}
        noticeBanner={<NoticeBanner />}
      />,
      { requireAdmin: true }
    );
  }

  if (screen === "settings-work-hours") {
    return renderEmployeeShell(
      "Jam Kerja",
      <SettingsWorkHoursPage
        shifts={settingsShifts}
        departments={departments}
        loading={settingsShiftsLoading}
        saving={settingsSaving}
        onCreate={(data) => withSettingsSave(async () => {
          await createSettingsWorkShift(data);
          await loadSettingsWorkShifts();
        }, "Shift ditambahkan")}
        onUpdate={(id, data) => withSettingsSave(async () => {
          await updateSettingsWorkShift(id, data);
          await loadSettingsWorkShifts();
        }, "Shift diperbarui")}
        onDelete={(id) => withSettingsSave(async () => {
          await deleteSettingsWorkShift(id);
          await loadSettingsWorkShifts();
        }, "Shift dihapus")}
        ui={employeeUi}
        noticeBanner={<NoticeBanner />}
      />,
      { requireAdmin: true }
    );
  }

  if (screen === "settings-holidays") {
    return renderEmployeeShell(
      "Hari Libur",
      <SettingsHolidaysPage
        holidays={settingsHolidays}
        year={settingsHolidayYear}
        loading={settingsHolidaysLoading}
        saving={settingsSaving}
        onYearChange={setSettingsHolidayYear}
        onCreate={(data) => withSettingsSave(async () => {
          await createSettingsHoliday(data);
          await loadSettingsHolidays(settingsHolidayYear);
        }, "Hari libur ditambahkan")}
        onDelete={(id) => withSettingsSave(async () => {
          await deleteSettingsHoliday(id);
          await loadSettingsHolidays(settingsHolidayYear);
        }, "Hari libur dihapus")}
        onImportNational={async (year) => {
          setSettingsSaving(true);
          try {
            const imported = await importSettingsNationalHolidays(year);
            await loadSettingsHolidays(year);
            setAbsenNotice(
              imported > 0
                ? `${imported} hari libur nasional diimpor`
                : "Semua hari libur nasional sudah ada"
            );
          } catch (err) {
            setAbsenNotice(err instanceof Error ? err.message : "Gagal mengimpor hari libur");
          } finally {
            setSettingsSaving(false);
          }
        }}
        ui={employeeUi}
        noticeBanner={<NoticeBanner />}
      />,
      { requireAdmin: true }
    );
  }

  // ── KARYAWAN (ADMIN DATA) ───────────────────────────────────
  if (screen === "employees") {
    if (!isAdmin) {
      return renderEmployeeShell(
        "Data Karyawan",
        <div className="px-5 py-16 text-center text-sm" style={{ color: sub }}>
          Akses ditolak. Menu ini hanya untuk admin/HR.
        </div>,
        { requireAdmin: true }
      );
    }
    const filteredEmployees = employeeList.filter((emp) => {
      if (empStatusFilter !== "all" && emp.status !== empStatusFilter) return false;
      if (empDeptFilter && String(emp.departmentId ?? "") !== empDeptFilter) return false;
      if (empDivFilter && String(emp.divisionId ?? "") !== empDivFilter) return false;
      if (!empSearch.trim()) return true;
      const q = empSearch.toLowerCase();
      return (
        emp.fullname.toLowerCase().includes(q) ||
        emp.email.toLowerCase().includes(q) ||
        emp.employeeId.toLowerCase().includes(q) ||
        (emp.nik ?? "").toLowerCase().includes(q) ||
        (emp.departmentName ?? "").toLowerCase().includes(q) ||
        (emp.divisionName ?? "").toLowerCase().includes(q)
      );
    });
    const listDeptFilterOptions = departments;
    const listDivFilterOptions = adminDivisions.filter(
      (d) => !empDeptFilter || d.departmentId == null || String(d.departmentId) === empDeptFilter
    );
    const activeCount = employeeList.filter((e) => e.status === "active").length;
    const inactiveCount = employeeList.filter((e) => e.status === "inactive").length;

    return (
      <div className="size-full flex flex-col overflow-hidden min-h-0" style={{ background: bgPage }}>
        {wrapWithNav(
          <div className="flex flex-col flex-1 min-h-0 overflow-y-auto pb-8">
            <Header
              title="Data Karyawan"
              right={
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void exportEmployeesExcel(employeeList)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold hover:opacity-90"
                    style={glass}
                  >
                    <Download className="w-3.5 h-3.5" style={{ color: txt }} /> Excel
                  </button>
                  <button
                    type="button"
                    onClick={openAddEmployee}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white hover:opacity-90"
                    style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}
                    title="Buat akun karyawan baru"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Akun Baru
                  </button>
                </div>
              }
            />
            <NoticeBanner />

            <div className="px-5 mb-4 grid grid-cols-3 gap-3">
              {[
                { label: "Total", value: employeeList.length, color: "#6366f1" },
                { label: "Aktif", value: activeCount, color: "#10b981" },
                { label: "Nonaktif", value: inactiveCount, color: "#94a3b8" },
              ].map(({ label, value, color }) => (
                <div key={label} className="rounded-2xl p-3 text-center" style={glass}>
                  <p className="text-xl font-black" style={{ color }}>{value}</p>
                  <p className="text-[10px] font-bold uppercase tracking-widest mt-0.5" style={{ color: sub }}>{label}</p>
                </div>
              ))}
            </div>

            <div className="px-5 mb-4 flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-400" />
                  <input
                    value={empSearch}
                    onChange={(e) => setEmpSearch(e.target.value)}
                    placeholder="Cari nama, email, ID, NIK..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none"
                    style={{ background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)", border: `1px solid ${divC}`, color: txt }}
                  />
                </div>
                <div className="flex gap-2">
                  {(["all", "active", "inactive"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setEmpStatusFilter(f)}
                      className="px-3 py-2 rounded-xl text-xs font-bold capitalize"
                      style={{
                        background: empStatusFilter === f ? "linear-gradient(135deg,#6366f1,#8b5cf6)" : darkMode ? "rgba(255,255,255,0.04)" : "rgba(99,102,241,0.05)",
                        color: empStatusFilter === f ? "#fff" : sub,
                        border: `1px solid ${divC}`,
                      }}
                    >
                      {f === "all" ? "Semua" : f === "active" ? "Aktif" : "Nonaktif"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <ThemedSelect
                  value={empDeptFilter}
                  onChange={(v) => {
                    setEmpDeptFilter(v);
                    setEmpDivFilter("");
                  }}
                  options={[
                    { value: "", label: "Semua Departemen" },
                    ...listDeptFilterOptions.map((d) => ({ value: String(d.id), label: d.name })),
                  ]}
                  darkMode={darkMode}
                  color={txt}
                  borderColor={divC}
                />
                <ThemedSelect
                  value={empDivFilter}
                  onChange={setEmpDivFilter}
                  options={[
                    { value: "", label: "Semua Divisi" },
                    ...listDivFilterOptions.map((d) => ({ value: String(d.id), label: d.name })),
                  ]}
                  darkMode={darkMode}
                  color={txt}
                  borderColor={divC}
                />
              </div>
            </div>

            <div className="px-5">
              <div className="rounded-2xl overflow-hidden" style={glass}>
                {employeesLoading ? (
                  <div className="py-16 text-center text-sm" style={{ color: sub }}>Memuat data karyawan...</div>
                ) : filteredEmployees.length === 0 ? (
                  <div className="py-16 text-center">
                    <Users className="w-10 h-10 mx-auto mb-3 opacity-40" style={{ color: sub }} />
                    <p className="text-sm font-bold" style={{ color: txt }}>Belum ada karyawan</p>
                    <p className="text-xs mt-1" style={{ color: sub }}>Tambahkan karyawan pertama Anda</p>
                    <button type="button" onClick={openAddEmployee} className="mt-4 px-4 py-2.5 rounded-xl text-xs font-bold text-white" style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}>
                      <UserPlus className="w-3.5 h-3.5 inline mr-1" /> Tambah Karyawan
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr style={hairlineB}>
                          {["Karyawan", "Departemen", "Divisi", "Jabatan", "Role", "Status", ""].map((h) => (
                            <th key={h || "aksi"} className="px-4 py-3 text-left text-xs font-black uppercase tracking-wider" style={{ color: dim }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredEmployees.map((emp, i) => {
                          const initials = emp.fullname.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
                          const isSelf = currentUser?.id === emp.id;
                          return (
                            <tr key={emp.id} className="hover:opacity-80" style={rowDivider(i < filteredEmployees.length - 1)}>
                              <td className="px-4 py-3.5">
                                <div className="flex items-center gap-3 min-w-[180px]">
                                  <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-xs font-black flex-shrink-0" style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}>{initials}</div>
                                  <div className="min-w-0">
                                    <p className="text-sm font-bold truncate" style={{ color: txt }}>{emp.fullname}</p>
                                    <p className="text-[10px] truncate" style={{ color: sub }}>{emp.email}</p>
                                    <p className="text-[10px] font-mono" style={{ color: dim }}>{emp.employeeId}{emp.nik ? ` · NIK ${emp.nik}` : ""}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3.5 text-xs" style={{ color: sub }}>{emp.departmentName ?? "—"}</td>
                              <td className="px-4 py-3.5 text-xs" style={{ color: sub }}>{emp.divisionName ?? "—"}</td>
                              <td className="px-4 py-3.5 text-xs" style={{ color: sub }}>{emp.positionName ?? "—"}</td>
                              <td className="px-4 py-3.5">
                                <span className="px-2 py-1 rounded-lg text-[10px] font-bold capitalize" style={{ background: emp.role === "admin" ? "rgba(99,102,241,0.15)" : "rgba(148,163,184,0.12)", color: emp.role === "admin" ? "#6366f1" : sub }}>
                                  {emp.role}
                                </span>
                              </td>
                              <td className="px-4 py-3.5">
                                <span className="px-2 py-1 rounded-lg text-[10px] font-bold" style={{ background: emp.status === "active" ? "rgba(16,185,129,0.15)" : "rgba(148,163,184,0.12)", color: emp.status === "active" ? "#10b981" : "#94a3b8" }}>
                                  {emp.status === "active" ? "Aktif" : "Nonaktif"}
                                </span>
                              </td>
                              <td className="px-4 py-3.5">
                                <div className="flex items-center gap-1 justify-end">
                                  <button type="button" onClick={() => openEditEmployee(emp)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:opacity-80" style={glass} title="Edit">
                                    <Edit3 className="w-3.5 h-3.5" style={{ color: txt }} />
                                  </button>
                                  {emp.role !== "admin" && !isSelf && (
                                    <button type="button" onClick={() => setEmpDeleteId(emp.id)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:opacity-80" style={{ background: "rgba(239,68,68,0.1)" }} title="Hapus">
                                      <Trash2 className="w-3.5 h-3.5 text-red-400" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        {renderEmployeeFormModal()}
        {renderEmployeeDeleteModal()}
      </div>
    );
  }

  // ── ADMIN DASHBOARD ─────────────────────────────────────────
  if (screen==="admin") {
    const dash = adminDashboard;
    const ts = dash?.todayStats ?? { hadir: 0, telat: 0, izin: 0, cuti: 0, sakit: 0, absent: 0, wfh: 0 };
    const totalEmp = dash?.totalEmployees ?? 0;
    const pct = (n: number) => totalEmp > 0 ? `${((n / totalEmp) * 100).toFixed(1)}%` : "0%";
    const izinCuti = ts.izin + ts.cuti + ts.sakit + ts.wfh;
    const weeklyData = dash?.weeklyChart ?? EMPTY_WEEKLY_CHART;
    const monthlyData = dash?.monthlyChart?.length ? dash.monthlyChart : EMPTY_MONTHLY_DATA;
    const stats=[{label:"Total Karyawan",value:String(totalEmp),badge:totalEmp > 0 ? "aktif" : "—",color:"#6366f1",bg:"rgba(99,102,241,0.15)",Icon:Users},{label:"Hadir",value:String(ts.hadir),badge:pct(ts.hadir),color:"#10b981",bg:"rgba(16,185,129,0.15)",Icon:CheckCircle},{label:"Telat",value:String(ts.telat),badge:pct(ts.telat),color:"#f59e0b",bg:"rgba(245,158,11,0.15)",Icon:Clock},{label:"Izin/Cuti",value:String(izinCuti),badge:pct(izinCuti),color:"#8b5cf6",bg:"rgba(139,92,246,0.15)",Icon:Shield},{label:"Tidak Hadir",value:String(ts.absent),badge:pct(ts.absent),color:"#ef4444",bg:"rgba(239,68,68,0.15)",Icon:X}];
    const tt={background:darkMode?"#0f172a":"#fff",border:"1px solid rgba(99,102,241,0.2)",borderRadius:12,color:txt,fontSize:12};
    const adminDateStr = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const pendingLeaveCount = dash?.pendingLeaves ?? leaveList.filter(l => l.status === "pending").length;
    const pendingReimCount = dash?.pendingReimbursements ?? reimList.filter(r => r.status === "in-progress").length;
    const pendingOvertimeCount = dash?.pendingOvertime ?? overtimeList.filter(o => o.status === "pending").length;
    return (
      <div className="size-full flex flex-col overflow-hidden min-h-0" style={{background:bgPage}}>
        {wrapWithNav(
          <>
          <Header title="Admin Dashboard" />
          <NoticeBanner />
          {/* Persetujuan pending */}
          <div className="px-5 mb-5">
            <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{color:sub}}>Butuh Persetujuan</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <button type="button" onClick={()=>goAdminApprovals("leave")} className="rounded-2xl p-4 text-left hover:opacity-90 active:scale-[0.99] transition-all" style={glass}>
                <div className="flex items-center justify-between mb-2">
                  <CalendarCheck className="w-5 h-5 text-amber-400"/>
                  <span className="px-2.5 py-1 rounded-xl text-xs font-black text-amber-400" style={{background:"rgba(245,158,11,0.15)"}}>{pendingLeaveCount} pending</span>
                </div>
                <p className="text-sm font-bold" style={{color:txt}}>Persetujuan Izin & Cuti</p>
                <p className="text-xs mt-1" style={{color:sub}}>Ketuk untuk setujui / tolak pengajuan karyawan</p>
              </button>
              <button type="button" onClick={()=>goAdminApprovals("overtime")} className="rounded-2xl p-4 text-left hover:opacity-90 active:scale-[0.99] transition-all" style={glass}>
                <div className="flex items-center justify-between mb-2">
                  <Timer className="w-5 h-5 text-amber-500"/>
                  <span className="px-2.5 py-1 rounded-xl text-xs font-black text-amber-500" style={{background:"rgba(217,119,6,0.15)"}}>{pendingOvertimeCount} pending</span>
                </div>
                <p className="text-sm font-bold" style={{color:txt}}>Persetujuan Lembur</p>
                <p className="text-xs mt-1" style={{color:sub}}>Ketuk untuk setujui / tolak pengajuan lembur</p>
              </button>
              <button type="button" onClick={()=>goAdminApprovals("reimbursement")} className="rounded-2xl p-4 text-left hover:opacity-90 active:scale-[0.99] transition-all" style={glass}>
                <div className="flex items-center justify-between mb-2">
                  <Receipt className="w-5 h-5 text-emerald-400"/>
                  <span className="px-2.5 py-1 rounded-xl text-xs font-black text-emerald-400" style={{background:"rgba(16,185,129,0.15)"}}>{pendingReimCount} pending</span>
                </div>
                <p className="text-sm font-bold" style={{color:txt}}>Persetujuan Reimbursement</p>
                <p className="text-xs mt-1" style={{color:sub}}>Ketuk untuk setujui / tolak klaim biaya</p>
              </button>
            </div>
          </div>
          <div className="px-5 mb-5"><p className="text-xs" style={{color:sub}}>Rekap: <span style={{color:"#6366f1",fontWeight:700}}>{adminDateStr}</span></p></div>
          <div className="px-5 mb-5"><div className="grid grid-cols-2 gap-3 lg:grid-cols-5">{stats.map(({label,value,badge,color,bg,Icon})=>(<div key={label} className="rounded-2xl p-4" style={glass}><div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style={{background:bg,color}}><Icon className="w-4 h-4"/></div><p className="text-2xl font-black" style={{color}}>{value}</p><p className="text-xs font-bold mt-0.5" style={{color:txt}}>{label}</p><p className="text-xs mt-1" style={{color}}>{badge}</p></div>))}</div></div>
          <div className="px-5 mb-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-2xl p-5" style={glass}>
              <div className="flex items-center justify-between mb-4"><p className="text-sm font-bold" style={{color:txt}}>Tren Mingguan</p><div className="flex gap-3 text-xs">{[["bg-indigo-400","Hadir"],["bg-amber-400","Telat"]].map(([cls,l])=>(<span key={l} className="flex items-center gap-1.5"><span className={`w-2 h-2 rounded-full ${cls}`}/><span style={{color:sub}}>{l}</span></span>))}</div></div>
              <ResponsiveContainer width="100%" height={160}><BarChart data={weeklyData} barGap={3} barCategoryGap="30%"><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill:dim,fontSize:11}}/><YAxis hide/><Tooltip contentStyle={tt} cursor={{fill:"rgba(99,102,241,0.05)"}}/><Bar dataKey="hadir" fill="#6366f1" radius={[6,6,0,0]}/><Bar dataKey="telat" fill="#f59e0b" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer>
            </div>
            <div className="rounded-2xl p-5" style={glass}>
              <div className="flex items-center justify-between mb-4"><p className="text-sm font-bold" style={{color:txt}}>% Kehadiran Bulanan</p><TrendingUp className="w-4 h-4 text-emerald-400"/></div>
              <ResponsiveContainer width="100%" height={160}><AreaChart data={monthlyData}><defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6366f1" stopOpacity={0.35}/><stop offset="95%" stopColor="#6366f1" stopOpacity={0}/></linearGradient></defs><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill:dim,fontSize:11}}/><YAxis hide domain={[0, 100]}/><Tooltip contentStyle={tt} formatter={(v) => [`${v}%`, "Kehadiran"]} cursor={{stroke:"rgba(99,102,241,0.3)"}}/><Area type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={2.5} fill="url(#ag)" dot={false} activeDot={{r:5,fill:"#6366f1",stroke:darkMode?"#0f172a":"#fff",strokeWidth:2}}/></AreaChart></ResponsiveContainer>
            </div>
          </div>
          <div className="px-5">
            <div className="rounded-2xl overflow-hidden" style={glass}>
              <div className="flex items-center justify-between p-4" style={hairlineB}><p className="text-sm font-bold" style={{color:txt}}>Rekap Karyawan — Hari Ini</p></div>
              <div className="overflow-x-auto"><table className="w-full"><thead><tr style={hairlineB}>{["Karyawan","Jabatan","Masuk","Keluar","Status"].map(h=>(<th key={h} className="px-4 py-3 text-left text-xs font-black uppercase tracking-wider" style={{color:dim}}>{h}</th>))}</tr></thead><tbody>{adminAttendance.length===0?(<tr><td colSpan={5} className="px-4 py-8 text-center text-sm" style={{color:sub}}>Belum ada data absensi hari ini</td></tr>):adminAttendance.map((emp,i)=>{const cfg=attendStatusCfg[emp.status as keyof typeof attendStatusCfg];const name=emp.fullname??"—";return(<tr key={emp.id} className="hover:opacity-80" style={rowDivider(i < adminAttendance.length - 1)}><td className="px-4 py-3.5"><div className="flex items-center gap-3"><div className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-black flex-shrink-0" style={{background:"linear-gradient(135deg,#6366f1,#8b5cf6)"}}>{name.split(" ").map((n:string)=>n[0]).join("").slice(0,2)}</div><span className="text-xs font-bold" style={{color:txt}}>{name}</span></div></td><td className="px-4 py-3.5 text-xs" style={{color:sub}}>—</td><td className="px-4 py-3.5 text-xs font-medium" style={{color:txt,fontFamily:"'JetBrains Mono',monospace"}}>{emp.checkIn??"—"}</td><td className="px-4 py-3.5 text-xs font-medium" style={{color:txt,fontFamily:"'JetBrains Mono',monospace"}}>{emp.checkOut??"—"}</td><td className="px-4 py-3.5"><span className={`px-2.5 py-1 rounded-xl text-xs font-bold ${cfg.color} ${cfg.bg}`}>{cfg.label}</span></td></tr>);})}</tbody></table></div>
            </div>
          </div>
                  </>
        )}
      </div>
    );
  }

  return null;
}
