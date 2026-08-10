import type { NavRoute } from "@/config/app-menu";
import type { Screen } from "@/types/navigation";
import type { HistFilter } from "@/types/attendance";
import type { LeaveType } from "@/types/leave";
import {
  kindToFormScreen,
  kindToListScreen,
  type RequestKind,
} from "@/features/requests/types";

export interface NavContext {
  isAdmin: boolean;
}

export interface NavAction {
  screen: Screen;
  activeTab: string;
  activeRoute: NavRoute;
  attendanceTab?: "absen" | "riwayat";
  histFilter?: HistFilter;
  leaveFilter?: "all" | "draft" | "pending" | "approved" | "rejected";
  leaveTypeF?: LeaveType | "all";
  requestKind?: RequestKind;
  reimFilter?: "all" | "draft" | "in-progress" | "done";
  overtimeFilter?: "all" | "pending" | "approved" | "rejected";
  adminView?: boolean;
  openEmpForm?: boolean;
  triggerCheckIn?: boolean;
  triggerCheckOut?: boolean;
}

function nav(
  screen: Screen,
  activeTab: string,
  activeRoute: NavRoute,
  extra: Omit<NavAction, "screen" | "activeTab" | "activeRoute"> = {}
): NavAction {
  return { screen, activeTab, activeRoute, ...extra };
}

function requestNav(kind: RequestKind, route: NavRoute, admin: boolean): NavAction {
  return nav(kindToListScreen(kind), "request", route, {
    requestKind: kind,
    leaveFilter: "all",
    adminView: admin,
  });
}

export function resolveNavRoute(route: NavRoute, ctx: NavContext): NavAction {
  const admin = ctx.isAdmin;

  switch (route) {
    case "dashboard":
      return nav(admin ? "admin" : "home", admin ? "admin" : "home", route);

    case "attendance.check-in":
      // Admin memantau, bukan absen pribadi
      if (admin) return nav("admin", "admin", "dashboard");
      return nav("attendance", "attendance", route, { attendanceTab: "absen", triggerCheckIn: true });
    case "attendance.check-out":
      if (admin) return nav("admin", "admin", "dashboard");
      return nav("attendance", "attendance", route, { attendanceTab: "absen", triggerCheckOut: true });
    case "attendance.gps":
      if (admin) return nav("attendance", "attendance", "attendance.history", { attendanceTab: "riwayat" });
      return nav("attendance", "attendance", route, { attendanceTab: "absen" });
    case "attendance.history":
      return nav("attendance", "attendance", route, { attendanceTab: "riwayat", histFilter: "weekly" });

    case "request.izin":
      return requestNav("Izin", route, admin);
    case "request.sakit":
      return requestNav("Sakit", route, admin);
    case "request.cuti":
      return requestNav("Cuti", route, admin);
    case "request.wfh":
      return requestNav("WFH", route, admin);
    case "request.dinas":
      return requestNav("Dinas", route, admin);
    case "request.history":
      return nav("request-history", "request", route, { leaveTypeF: "all", adminView: false });
    case "request.lembur":
      return nav("overtime", "overtime", route, { overtimeFilter: "all", adminView: admin });
    case "request.reimburse":
      return nav("reimbursement", "reimbursement", route, { reimFilter: "all", adminView: admin });

    case "employees.list":
      return nav("employees", "employees", route);
    case "employees.add":
      return nav("employees", "employees", route, { openEmpForm: true });
    case "employees.my-profile":
      return nav("employee-self", "employees", route);
    case "employees.directory":
      return nav("employee-directory", "employees", route);
    case "employees.org":
      return nav("employee-directory", "employees", "employees.directory");
    case "employees.my-status":
      return nav("employee-self", "employees", "employees.my-profile");
    case "employees.my-contracts":
    case "employees.my-documents":
    case "employees.my-files":
      return nav("employee-my-files", "employees", route === "employees.my-contracts" || route === "employees.my-documents" ? "employees.my-files" : route);

    case "employees.organization":
      return nav("employee-admin-organization", "employees", route);
    case "employees.departments":
    case "employees.positions":
    case "employees.divisions":
      return nav("employee-admin-organization", "employees", "employees.organization");
    case "employees.status":
      return nav("employee-admin-status", "employees", route);
    case "employees.hr-files":
      return nav("employee-admin-hr-files", "employees", route);
    case "employees.contracts":
    case "employees.documents":
      return nav("employee-admin-hr-files", "employees", "employees.hr-files");

    case "leave.apply":
      return requestNav("Cuti", route, false);
    case "leave.history":
      return nav("request-history", "request", route, { leaveTypeF: "all", adminView: false });
    case "leave.approval":
      return nav("request-inbox", "request", route, { adminView: true, leaveFilter: "pending" });

    case "comms.announcements":
      return nav("announcements", "comms", route);
    case "comms.chat":
      return nav("chat", "comms", route);
    case "comms.notifications":
      return nav("notifications", "notifications", route);

    case "report.attendance":
    case "report.export-excel":
      return nav("attendance", "attendance", route, { attendanceTab: "riwayat", histFilter: "monthly" });

    case "settings.roles":
      return nav("settings-roles", "settings", route);
    case "settings.permissions":
      return nav("settings-permissions", "settings", route);
    case "settings.office":
      return nav("settings-offices", "settings", route);
    case "settings.work-hours":
      return nav("settings-work-hours", "settings", route);
    case "settings.holidays":
      return nav("settings-holidays", "settings", route);

    default:
      return nav("coming-soon", "coming-soon", route);
  }
}

export { kindToFormScreen, kindToListScreen };
