import type { DepartmentOption, EmployeeRecord, EmploymentStatus } from "@/types/user";
import { apiFetch } from "@/services/api-client";
import type { EmployeeContract, EmployeeDocument } from "@/services/employees.service";

export type AdminPosition = {
  id: number;
  name: string;
  departmentId: number | null;
  departmentName: string | null;
};

export type AdminDivision = {
  id: number;
  name: string;
  description: string | null;
  departmentId: number | null;
  departmentName: string | null;
  employeeCount: number;
};

export type AdminEmployeeStatus = {
  id: number;
  employeeId: string;
  fullname: string;
  email: string;
  departmentName: string | null;
  positionName: string | null;
  accountStatus: "active" | "inactive";
  employmentStatus: EmploymentStatus;
};

export type StatusHistoryItem = {
  id: number;
  userId: number;
  oldStatus: string | null;
  newStatus: string;
  note: string | null;
  changedByName: string | null;
  createdAt: string;
};

export type AdminContract = EmployeeContract & {
  userId: number;
  employeeName: string;
  employeeId: string;
};

export type AdminDocument = EmployeeDocument & {
  employeeName: string;
  employeeId: string;
};

export async function fetchAdminDepartments(): Promise<DepartmentOption[]> {
  const data = await apiFetch<{ departments: DepartmentOption[] }>("/api/admin/departments");
  return data.departments;
}

export async function createAdminDepartment(name: string, description?: string) {
  return apiFetch("/api/admin/departments", {
    method: "POST",
    body: JSON.stringify({ name, description }),
  });
}

export async function updateAdminDepartment(id: number, payload: { name?: string; description?: string }) {
  return apiFetch(`/api/admin/departments/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminDepartment(id: number) {
  return apiFetch(`/api/admin/departments/${id}`, { method: "DELETE" });
}

export async function fetchAdminPositions(): Promise<AdminPosition[]> {
  const data = await apiFetch<{ positions: AdminPosition[] }>("/api/admin/positions");
  return data.positions;
}

export async function createAdminPosition(departmentId: number, name: string) {
  return apiFetch("/api/admin/positions", {
    method: "POST",
    body: JSON.stringify({ departmentId, name }),
  });
}

export async function updateAdminPosition(id: number, payload: { name?: string; departmentId?: number }) {
  return apiFetch(`/api/admin/positions/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminPosition(id: number) {
  return apiFetch(`/api/admin/positions/${id}`, { method: "DELETE" });
}

export async function fetchAdminDivisions(): Promise<AdminDivision[]> {
  const data = await apiFetch<{ divisions: AdminDivision[] }>("/api/admin/divisions");
  return data.divisions;
}

export async function createAdminDivision(payload: {
  name: string;
  description?: string;
  departmentId?: number;
}) {
  return apiFetch("/api/admin/divisions", { method: "POST", body: JSON.stringify(payload) });
}

export async function updateAdminDivision(
  id: number,
  payload: { name?: string; description?: string; departmentId?: number | null }
) {
  return apiFetch(`/api/admin/divisions/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
}

export async function deleteAdminDivision(id: number) {
  return apiFetch(`/api/admin/divisions/${id}`, { method: "DELETE" });
}

export async function fetchAdminEmployeeStatuses(): Promise<AdminEmployeeStatus[]> {
  const data = await apiFetch<{ employees: AdminEmployeeStatus[] }>("/api/admin/employee-status");
  return data.employees;
}

export async function changeAdminEmployeeStatus(payload: {
  userId: number;
  employmentStatus: EmploymentStatus;
  note?: string;
}) {
  return apiFetch("/api/admin/employee-status", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchStatusHistory(userId: number): Promise<StatusHistoryItem[]> {
  const data = await apiFetch<{ history: StatusHistoryItem[] }>(
    `/api/admin/employee-status?userId=${userId}`
  );
  return data.history;
}

export async function fetchAdminContracts(): Promise<AdminContract[]> {
  const data = await apiFetch<{ contracts: AdminContract[] }>("/api/admin/contracts");
  return data.contracts;
}

export async function createAdminContract(payload: {
  userId: number;
  title: string;
  contractType: string;
  startDate: string;
  endDate: string;
  fileName?: string;
  fileData?: string;
  mimeType?: string;
}) {
  const data = await apiFetch<{ contract: AdminContract }>("/api/admin/contracts", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.contract;
}

export async function deleteAdminContract(id: number) {
  return apiFetch(`/api/admin/contracts/${id}`, { method: "DELETE" });
}

export async function fetchAdminContractFile(contractId: number) {
  const data = await apiFetch<{
    contract: { fileName: string | null; fileData: string; mimeType: string };
  }>(`/api/admin/contracts/${contractId}`);
  return data.contract;
}

export async function fetchAdminDocuments(status = "all"): Promise<AdminDocument[]> {
  const data = await apiFetch<{ documents: AdminDocument[] }>(
    `/api/admin/documents?status=${status}`
  );
  return data.documents;
}

export async function verifyAdminDocument(
  id: number,
  status: "verified" | "rejected",
  notes?: string
) {
  const data = await apiFetch<{ document: AdminDocument }>(`/api/admin/documents/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status, notes }),
  });
  return data.document;
}

export async function fetchAdminDocumentFile(documentId: number) {
  const data = await apiFetch<{
    document: { fileName: string; fileData: string; mimeType: string };
  }>(`/api/admin/documents/${documentId}`);
  return data.document;
}
