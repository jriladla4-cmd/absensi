import { apiFetch } from "@/services/api-client";
import type {
  AppRole,
  Holiday,
  OfficeRecord,
  RolePermission,
  WorkShift,
} from "@/lib/db/settings-db";

export type { AppRole, Holiday, OfficeRecord, RolePermission, WorkShift };

export async function fetchSettingsRoles() {
  const data = await apiFetch<{ roles: AppRole[] }>("/api/admin/settings/roles");
  return data.roles;
}

export async function createSettingsRole(name: string, description?: string) {
  const data = await apiFetch<{ role: AppRole }>("/api/admin/settings/roles", {
    method: "POST",
    body: JSON.stringify({ name, description }),
  });
  return data.role;
}

export async function updateSettingsRole(id: number, patch: { name?: string; description?: string }) {
  const data = await apiFetch<{ role: AppRole }>(`/api/admin/settings/roles/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  return data.role;
}

export async function deleteSettingsRole(id: number) {
  await apiFetch(`/api/admin/settings/roles/${id}`, { method: "DELETE" });
}

export async function fetchSettingsPermissions() {
  const data = await apiFetch<{ roles: AppRole[]; permissions: RolePermission[] }>(
    "/api/admin/settings/permissions"
  );
  return data;
}

export async function updateSettingsPermission(
  roleId: number,
  moduleKey: string,
  patch: { canView: boolean; canCreate: boolean; canEdit: boolean; canDelete: boolean }
) {
  await apiFetch("/api/admin/settings/permissions", {
    method: "PATCH",
    body: JSON.stringify({ roleId, moduleKey, ...patch }),
  });
}

export async function fetchSettingsOffices() {
  const data = await apiFetch<{ offices: OfficeRecord[] }>("/api/admin/settings/offices");
  return data.offices;
}

export async function createSettingsOffice(payload: {
  name: string;
  address?: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
}) {
  const data = await apiFetch<{ office: OfficeRecord }>("/api/admin/settings/offices", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.office;
}

export async function updateSettingsOffice(
  id: number,
  payload: Partial<{
    name: string;
    address: string;
    latitude: number;
    longitude: number;
    radiusMeters: number;
  }>
) {
  const data = await apiFetch<{ office: OfficeRecord }>(`/api/admin/settings/offices/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return data.office;
}

export async function deleteSettingsOffice(id: number) {
  await apiFetch(`/api/admin/settings/offices/${id}`, { method: "DELETE" });
}

export async function fetchSettingsWorkShifts() {
  const data = await apiFetch<{ shifts: WorkShift[] }>("/api/admin/settings/work-shifts");
  return data.shifts;
}

export async function createSettingsWorkShift(payload: {
  name: string;
  startTime: string;
  endTime: string;
  lateToleranceMinutes: number;
  departmentId?: number | null;
}) {
  const data = await apiFetch<{ shift: WorkShift }>("/api/admin/settings/work-shifts", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.shift;
}

export async function updateSettingsWorkShift(
  id: number,
  payload: Partial<{
    name: string;
    startTime: string;
    endTime: string;
    lateToleranceMinutes: number;
    departmentId: number | null;
  }>
) {
  const data = await apiFetch<{ shift: WorkShift }>(`/api/admin/settings/work-shifts/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return data.shift;
}

export async function deleteSettingsWorkShift(id: number) {
  await apiFetch(`/api/admin/settings/work-shifts/${id}`, { method: "DELETE" });
}

export async function fetchSettingsHolidays(year: number) {
  const data = await apiFetch<{ holidays: Holiday[] }>(
    `/api/admin/settings/holidays?year=${year}`
  );
  return data.holidays;
}

export async function createSettingsHoliday(payload: {
  dateKey: string;
  name: string;
  holidayType: "national" | "custom";
}) {
  const data = await apiFetch<{ holiday: Holiday }>("/api/admin/settings/holidays", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.holiday;
}

export async function deleteSettingsHoliday(id: number) {
  await apiFetch(`/api/admin/settings/holidays/${id}`, { method: "DELETE" });
}

export async function importSettingsNationalHolidays(year: number) {
  const data = await apiFetch<{ imported: number }>("/api/admin/settings/holidays/import", {
    method: "POST",
    body: JSON.stringify({ year }),
  });
  return data.imported;
}
