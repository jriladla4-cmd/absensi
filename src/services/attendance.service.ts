import type { AttendanceRecord } from "@/types/attendance";
import { apiFetch } from "@/services/api-client";

export type AttendanceWorkShiftMeta = {
  id: number;
  name: string;
  startTime: string;
  endTime: string;
  lateToleranceMinutes: number;
};

export type AttendanceHolidayMeta = {
  dateKey: string;
  name: string;
  holidayType: "national" | "custom";
};

export async function fetchAttendanceHistory(): Promise<AttendanceRecord[]> {
  const data = await apiFetch<{ records: AttendanceRecord[] }>("/api/attendance");
  return data.records;
}

export async function fetchAttendanceSummary() {
  const data = await apiFetch<{
    record: AttendanceRecord | null;
    summary: Record<string, number>;
    holiday: AttendanceHolidayMeta | null;
    workShift: AttendanceWorkShiftMeta | null;
  }>("/api/attendance/today");
  return data;
}

export async function submitAttendance(payload: {
  type: "masuk" | "keluar";
  photo: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  address: string;
}): Promise<AttendanceRecord> {
  const data = await apiFetch<{ record: AttendanceRecord }>("/api/attendance", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.record;
}
