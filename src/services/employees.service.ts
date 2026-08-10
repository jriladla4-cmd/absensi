import type { DepartmentOption } from "@/types/user";
import { apiFetch } from "@/services/api-client";
import type { PublicUser } from "@/types/user";

export type DirectoryEmployee = {
  fullname: string;
  employeeId: string;
  email: string;
  phone: string | null;
  department: string | null;
  position: string | null;
};

export type EmployeeContract = {
  id: number;
  title: string;
  contractType: string;
  startDate: string;
  endDate: string;
  fileName: string | null;
  status: "active" | "expiring" | "expired";
  daysRemaining: number | null;
  createdAt: string;
};

export type EmployeeDocument = {
  id: number;
  docType: "ktp" | "ijazah" | "npwp" | "other";
  fileName: string;
  status: "pending" | "verified" | "rejected";
  notes: string | null;
  createdAt: string;
};

export async function fetchEmployeeDirectory(): Promise<DirectoryEmployee[]> {
  const data = await apiFetch<{ employees: DirectoryEmployee[] }>("/api/employees/directory");
  return data.employees;
}

export async function fetchEmployeeOrg(): Promise<DepartmentOption[]> {
  const data = await apiFetch<{ departments: DepartmentOption[] }>("/api/employees/org");
  return data.departments;
}

export async function updateMyProfile(payload: {
  fullname?: string;
  phone?: string;
  profilePhoto?: string | null;
}): Promise<PublicUser> {
  const data = await apiFetch<{ user: PublicUser }>("/api/profile", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return data.user;
}

export async function fetchMyContracts(): Promise<EmployeeContract[]> {
  const data = await apiFetch<{ contracts: EmployeeContract[] }>("/api/employees/contracts");
  return data.contracts;
}

export async function fetchContractFile(contractId: number): Promise<{
  fileName: string | null;
  fileData: string;
  mimeType: string;
}> {
  const data = await apiFetch<{
    contract: { fileName: string | null; fileData: string; mimeType: string };
  }>(`/api/employees/contracts/${contractId}`);
  return {
    fileName: data.contract.fileName,
    fileData: data.contract.fileData,
    mimeType: data.contract.mimeType,
  };
}

export async function fetchMyDocuments(): Promise<EmployeeDocument[]> {
  const data = await apiFetch<{ documents: EmployeeDocument[] }>("/api/employees/documents");
  return data.documents;
}

export async function uploadMyDocument(payload: {
  docType: "ktp" | "ijazah" | "npwp" | "other";
  fileName: string;
  fileData: string;
  mimeType: string;
}): Promise<EmployeeDocument> {
  const data = await apiFetch<{ document: EmployeeDocument }>("/api/employees/documents", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.document;
}

export async function fetchDocumentFile(documentId: number): Promise<{
  fileName: string;
  fileData: string;
  mimeType: string;
}> {
  const data = await apiFetch<{
    document: { fileName: string; fileData: string; mimeType: string };
  }>(`/api/employees/documents/${documentId}`);
  return {
    fileName: data.document.fileName,
    fileData: data.document.fileData,
    mimeType: data.document.mimeType,
  };
}

export function downloadDataFile(fileData: string, fileName: string, mimeType: string) {
  const link = document.createElement("a");
  link.href = fileData.startsWith("data:") ? fileData : `data:${mimeType};base64,${fileData}`;
  link.download = fileName;
  link.click();
}
