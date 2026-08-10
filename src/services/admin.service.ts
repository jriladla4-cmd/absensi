import type { AdminDashboard, AdminAttendanceRow } from "@/types";
import type { NotifItem } from "@/types/admin";
import { apiFetch } from "@/services/api-client";

export async function fetchNotifications(): Promise<NotifItem[]> {
  const data = await apiFetch<{
    notifications: Array<{
      id: number;
      title: string;
      body: string;
      type: string;
      read: boolean;
      time: string;
    }>;
  }>("/api/notifications");
  return data.notifications;
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiFetch("/api/notifications", { method: "PATCH" });
}

export async function fetchAdminDashboard(): Promise<AdminDashboard> {
  const data = await apiFetch<{ dashboard: AdminDashboard }>("/api/admin/dashboard");
  return data.dashboard;
}

export async function fetchAdminTodayAttendance(): Promise<AdminAttendanceRow[]> {
  const data = await apiFetch<{ records: AdminAttendanceRow[] }>("/api/attendance");
  const today = new Date().toISOString().slice(0, 10);
  return data.records.filter((r) => r.dateKey === today);
}
