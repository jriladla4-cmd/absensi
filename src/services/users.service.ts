import type { EmployeeRecord, DepartmentOption } from "@/types/user";
import { apiFetch } from "@/services/api-client";

export async function fetchEmployees(): Promise<EmployeeRecord[]> {
  const data = await apiFetch<{ users: EmployeeRecord[] }>("/api/admin/users");
  return data.users;
}

export async function fetchDepartments(): Promise<DepartmentOption[]> {
  const data = await apiFetch<{ departments: DepartmentOption[] }>("/api/admin/departments");
  return data.departments;
}

export async function createEmployee(payload: {
  employeeId: string;
  fullname: string;
  email: string;
  password: string;
  phone?: string;
  nik?: string;
  address?: string;
  departmentId?: number;
  positionId?: number;
  divisionId?: number;
  role?: "admin" | "employee";
}) {
  const data = await apiFetch<{ user: { id: number } }>("/api/admin/users", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.user;
}

export async function updateEmployee(
  id: number,
  payload: Partial<{
    fullname: string;
    phone: string;
    nik: string;
    address: string;
    departmentId: number;
    positionId: number;
    divisionId: number | null;
    status: "active" | "inactive";
    role: "admin" | "employee";
  }>
) {
  await apiFetch(`/api/admin/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteEmployee(id: number) {
  await apiFetch(`/api/admin/users/${id}`, { method: "DELETE" });
}
